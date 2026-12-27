import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';
import {
  InvalidWebhookSignatureError,
  MercadoPagoConfig,
  Payment,
  Preference,
  WebhookSignatureValidator,
} from 'mercadopago';

type CoinPackId = 'starterCoins' | 'prismChest' | 'blazeBundle';
type OrderKind = 'pack' | 'tip';
type OrderStatus = 'pending' | 'approved' | 'rejected' | 'claimed';

interface PackCatalogItem {
  id: CoinPackId;
  title: string;
  description: string;
  coins: number;
  bonusPowerId?: 'cometVolley';
  unitPrice: number;
}

interface OrderRecord {
  orderId: string;
  kind: OrderKind;
  packId?: CoinPackId;
  title: string;
  coins: number;
  bonusPowerId?: 'cometVolley';
  amount: number;
  currency: string;
  status: OrderStatus;
  initPoint?: string;
  mpPaymentId?: string;
  isSimulated?: boolean;
  createdAt: number;
  lastCheckedAt: number;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_CURRENCIES = new Set([
  'ARS',
  'BRL',
  'MXN',
  'CLP',
  'COP',
  'UYU',
  'PEN',
  'USD',
]);
const RAW_CURRENCY = (process.env.MP_CURRENCY || 'ARS').trim().toUpperCase();
const MP_CURRENCY = ALLOWED_CURRENCIES.has(RAW_CURRENCY) ? RAW_CURRENCY : 'ARS';

const MP_ACCESS_TOKEN = (process.env.MP_ACCESS_TOKEN || '').trim();
const MP_WEBHOOK_SECRET = (process.env.MP_WEBHOOK_SECRET || '').trim();

// Server-authoritative catalog: prices and rewards are NEVER accepted from the client.
const DEFAULT_PACK_PRICES: Record<string, Record<CoinPackId, number>> = {
  ARS: { starterCoins: 1000, prismChest: 2500, blazeBundle: 3500 },
  USD: { starterCoins: 1, prismChest: 3, blazeBundle: 4 },
  BRL: { starterCoins: 5, prismChest: 15, blazeBundle: 20 },
  MXN: { starterCoins: 20, prismChest: 55, blazeBundle: 75 },
  CLP: { starterCoins: 1000, prismChest: 2500, blazeBundle: 3500 },
  COP: { starterCoins: 4000, prismChest: 12000, blazeBundle: 16000 },
  UYU: { starterCoins: 40, prismChest: 110, blazeBundle: 150 },
  PEN: { starterCoins: 4, prismChest: 11, blazeBundle: 15 },
};

const DEFAULT_TIP_AMOUNTS: Record<string, number[]> = {
  ARS: [1000, 2500, 5000],
  USD: [1, 3, 5],
  BRL: [5, 15, 25],
  MXN: [20, 50, 100],
  CLP: [1000, 3000, 5000],
  COP: [5000, 10000, 20000],
  UYU: [50, 100, 200],
  PEN: [5, 10, 20],
};

const packPrices = DEFAULT_PACK_PRICES[MP_CURRENCY] ?? DEFAULT_PACK_PRICES.ARS;
const tipAmounts = DEFAULT_TIP_AMOUNTS[MP_CURRENCY] ?? DEFAULT_TIP_AMOUNTS.ARS;

const PACK_CATALOG: Record<CoinPackId, PackCatalogItem> = {
  starterCoins: {
    id: 'starterCoins',
    title: 'Prism Breaker — Puñado de Monedas (+150)',
    description: '150 monedas para desbloquear poderes y aspectos.',
    coins: 150,
    unitPrice: packPrices.starterCoins,
  },
  prismChest: {
    id: 'prismChest',
    title: 'Prism Breaker — Cofre Prisma (+500)',
    description: '500 monedas para equipar hasta 3 poderes activos y aspectos.',
    coins: 500,
    unitPrice: packPrices.prismChest,
  },
  blazeBundle: {
    id: 'blazeBundle',
    title: 'Prism Breaker — Paquete Iniciación (+350 y Triple Cometa)',
    description: '350 monedas más el poder Triple Cometa desbloqueado.',
    coins: 350,
    bonusPowerId: 'cometVolley',
    unitPrice: packPrices.blazeBundle,
  },
};

const mpClient = MP_ACCESS_TOKEN
  ? new MercadoPagoConfig({ accessToken: MP_ACCESS_TOKEN })
  : null;

const MAX_ORDERS_IN_MEMORY = 1000;
const orders = new Map<string, OrderRecord>();
const processedPaymentIds = new Set<string>();
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function storeOrder(order: OrderRecord): void {
  if (orders.size >= MAX_ORDERS_IN_MEMORY) {
    const oldestKey = orders.keys().next().value;
    if (typeof oldestKey === 'string') {
      orders.delete(oldestKey);
    }
  }
  orders.set(order.orderId, order);
}

function sanitizeSafeUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function getPublicBaseUrl(req: Request): string {
  const configured = sanitizeSafeUrl(process.env.APP_URL);
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto =
    typeof protoHeader === 'string' && protoHeader.split(',')[0].trim() === 'https'
      ? 'https'
      : req.protocol === 'https'
        ? 'https'
        : 'http';
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
  const host =
    typeof hostHeader === 'string' && /^[a-zA-Z0-9.:-]+$/.test(hostHeader.split(',')[0].trim())
      ? hostHeader.split(',')[0].trim()
      : `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function applyApprovedPayment(
  order: OrderRecord,
  payment: {
    id?: number | string;
    status?: string;
    currency_id?: string;
    transaction_amount?: number;
  },
): void {
  const paymentId = payment.id !== undefined ? String(payment.id) : '';
  if (!paymentId) return;

  if (order.status === 'claimed' || order.status === 'approved') {
    return;
  }

  const status = String(payment.status || '').toLowerCase();
  if (status === 'approved') {
    if (processedPaymentIds.has(paymentId)) {
      return;
    }
    const currencyMatches =
      !payment.currency_id ||
      payment.currency_id.toUpperCase() === order.currency.toUpperCase();
    const amountPaid = Number(payment.transaction_amount ?? 0);
    const amountValid = Number.isFinite(amountPaid) && amountPaid + 0.01 >= order.amount;

    if (currencyMatches && amountValid) {
      processedPaymentIds.add(paymentId);
      order.mpPaymentId = paymentId;
      order.status = 'approved';
    }
    return;
  }

  if (status === 'rejected' || status === 'cancelled' || status === 'refunded') {
    order.mpPaymentId = paymentId;
    order.status = 'rejected';
  }
}

async function syncOrderWithMercadoPago(order: OrderRecord): Promise<void> {
  if (!mpClient || order.isSimulated || order.status !== 'pending') return;
  const now = Date.now();
  // Throttle external status polls to at most once every 3 seconds per order.
  if (now - order.lastCheckedAt < 3000) return;
  order.lastCheckedAt = now;

  try {
    const paymentApi = new Payment(mpClient);
    const searchRes = await paymentApi.search({
      options: {
        external_reference: order.orderId,
        sort: 'date_created',
        criteria: 'desc',
        limit: 5,
      },
    });
    const results = Array.isArray(searchRes.results) ? searchRes.results : [];
    for (const item of results) {
      applyApprovedPayment(order, item);
      if (order.status !== 'pending') break;
    }
  } catch (err) {
    console.warn('No se pudo consultar el estado del pago en Mercado Pago:', err instanceof Error ? err.message : 'error');
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/payments/config', (_req: Request, res: Response) => {
    res.json({
      enabled: Boolean(mpClient),
      simulationMode: !mpClient,
      webhookConfigured: Boolean(MP_WEBHOOK_SECRET),
      currency: MP_CURRENCY,
      packs: {
        starterCoins: {
          amount: PACK_CATALOG.starterCoins.unitPrice,
          coins: PACK_CATALOG.starterCoins.coins,
        },
        prismChest: {
          amount: PACK_CATALOG.prismChest.unitPrice,
          coins: PACK_CATALOG.prismChest.coins,
        },
        blazeBundle: {
          amount: PACK_CATALOG.blazeBundle.unitPrice,
          coins: PACK_CATALOG.blazeBundle.coins,
          bonusPowerId: PACK_CATALOG.blazeBundle.bonusPowerId,
        },
      },
      tipAmounts,
    });
  });

  app.post('/api/payments/create', async (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object'
      ? req.body
      : {}) as Record<string, unknown>;
    const kind = body.kind;

    let orderData: {
      kind: OrderKind;
      packId?: CoinPackId;
      title: string;
      description: string;
      coins: number;
      bonusPowerId?: 'cometVolley';
      amount: number;
    };

    if (kind === 'pack') {
      const packId = body.packId;
      if (
        packId !== 'starterCoins' &&
        packId !== 'prismChest' &&
        packId !== 'blazeBundle'
      ) {
        res.status(400).json({ error: 'Paquete inválido.' });
        return;
      }
      const item = PACK_CATALOG[packId];
      orderData = {
        kind: 'pack',
        packId: item.id,
        title: item.title,
        description: item.description,
        coins: item.coins,
        bonusPowerId: item.bonusPowerId,
        amount: item.unitPrice,
      };
    } else if (kind === 'tip') {
      const rawAmount = Number(body.amount);
      if (!Number.isFinite(rawAmount) || !tipAmounts.includes(rawAmount)) {
        res.status(400).json({ error: 'Monto de propina no permitido.' });
        return;
      }
      orderData = {
        kind: 'tip',
        title: 'Prism Breaker — Propina de apoyo',
        description: '¡Gracias por apoyar el desarrollo de Prism Breaker!',
        coins: 0,
        amount: rawAmount,
      };
    } else {
      res.status(400).json({ error: 'Tipo de pago inválido.' });
      return;
    }

    const orderId = crypto.randomUUID();
    const baseUrl = getPublicBaseUrl(req);
    const isHttps = baseUrl.startsWith('https://');
    const order: OrderRecord = {
      orderId,
      kind: orderData.kind,
      packId: orderData.packId,
      title: orderData.title,
      coins: orderData.coins,
      bonusPowerId: orderData.bonusPowerId,
      amount: orderData.amount,
      currency: MP_CURRENCY,
      status: 'pending',
      isSimulated: !mpClient,
      createdAt: Date.now(),
      lastCheckedAt: 0,
    };

    // Simulation mode: active ONLY while real MP_ACCESS_TOKEN is absent.
    if (!mpClient) {
      storeOrder(order);
      res.status(201).json({
        orderId: order.orderId,
        simulated: true,
        kind: order.kind,
        packId: order.packId,
        coins: order.coins,
        bonusPowerId: order.bonusPowerId,
        amount: order.amount,
        currency: order.currency,
        status: order.status,
      });
      return;
    }

    try {
      const preferenceApi = new Preference(mpClient);
      const returnBase = `${baseUrl}/?mp_order=${encodeURIComponent(orderId)}`;
      const created = await preferenceApi.create({
        body: {
          items: [
            {
              id: orderData.packId ?? 'tip',
              title: orderData.title,
              description: orderData.description,
              quantity: 1,
              unit_price: orderData.amount,
              currency_id: MP_CURRENCY,
            },
          ],
          external_reference: orderId,
          back_urls: {
            success: `${returnBase}&mp_status=success`,
            failure: `${returnBase}&mp_status=failure`,
            pending: `${returnBase}&mp_status=pending`,
          },
          ...(isHttps ? { auto_return: 'approved' } : {}),
          ...(isHttps && MP_WEBHOOK_SECRET
            ? { notification_url: `${baseUrl}/api/webhooks/mercadopago` }
            : {}),
        },
      });

      const initPoint = sanitizeSafeUrl(
        MP_ACCESS_TOKEN.startsWith('TEST-')
          ? created.sandbox_init_point || created.init_point
          : created.init_point,
      );
      if (!initPoint) {
        res.status(502).json({
          error: 'Mercado Pago no devolvió un enlace válido de pago.',
        });
        return;
      }

      order.initPoint = initPoint;
      storeOrder(order);

      res.status(201).json({
        orderId: order.orderId,
        initPoint,
        amount: order.amount,
        currency: order.currency,
        status: order.status,
      });
    } catch (err) {
      console.error(
        'Error al crear la preferencia de Mercado Pago:',
        err instanceof Error ? err.message : 'error',
      );
      res.status(502).json({
        error: 'No se pudo iniciar el pago con Mercado Pago. Revisa tus claves e intenta de nuevo.',
      });
    }
  });

  app.post('/api/webhooks/mercadopago', async (req: Request, res: Response) => {
    if (!mpClient || !MP_WEBHOOK_SECRET) {
      res.status(503).send('Webhook not configured');
      return;
    }

    const xSignatureHeader = req.headers['x-signature'];
    const xRequestIdHeader = req.headers['x-request-id'];
    const queryDataId = req.query['data.id'];
    const bodyDataId = req.body?.data?.id;
    const rawDataId =
      typeof queryDataId === 'string'
        ? queryDataId
        : bodyDataId !== undefined
          ? String(bodyDataId)
          : '';

    try {
      WebhookSignatureValidator.validate({
        xSignature:
          typeof xSignatureHeader === 'string' ? xSignatureHeader : undefined,
        xRequestId:
          typeof xRequestIdHeader === 'string' ? xRequestIdHeader : undefined,
        dataId: rawDataId || undefined,
        secret: MP_WEBHOOK_SECRET,
      });
    } catch (err) {
      if (err instanceof InvalidWebhookSignatureError) {
        res.status(401).send('Invalid signature');
        return;
      }
      res.status(400).send('Bad webhook request');
      return;
    }

    // Acknowledge immediately so Mercado Pago does not retry on slow processing.
    res.status(200).send('OK');

    const topic = String(req.query.type || req.body?.type || '').toLowerCase();
    if (topic !== 'payment' || !/^\d+$/.test(rawDataId)) {
      return;
    }

    try {
      const paymentApi = new Payment(mpClient);
      const payment = await paymentApi.get({ id: rawDataId });
      const ref = String(payment.external_reference || '');
      if (!UUID_REGEX.test(ref)) return;
      const order = orders.get(ref);
      if (!order) return;
      applyApprovedPayment(order, payment);
    } catch (err) {
      console.warn(
        'Error procesando webhook de Mercado Pago:',
        err instanceof Error ? err.message : 'error',
      );
    }
  });

  app.get('/api/payments/:orderId', async (req: Request, res: Response) => {
    const orderId = String(req.params.orderId || '');
    if (!UUID_REGEX.test(orderId)) {
      res.status(400).json({ error: 'Identificador de pedido inválido.' });
      return;
    }
    const order = orders.get(orderId);
    if (!order) {
      res.status(404).json({ error: 'Pedido no encontrado o expirado.' });
      return;
    }

    await syncOrderWithMercadoPago(order);

    res.json({
      orderId: order.orderId,
      kind: order.kind,
      packId: order.packId,
      coins: order.coins,
      bonusPowerId: order.bonusPowerId,
      amount: order.amount,
      currency: order.currency,
      status: order.status,
      simulated: Boolean(order.isSimulated),
      initPoint: order.status === 'pending' ? order.initPoint : undefined,
    });
  });

  app.post('/api/payments/:orderId/simulate', (req: Request, res: Response) => {
    // Hard lock: never allow simulation when real Mercado Pago credentials are configured.
    if (mpClient) {
      res.status(403).json({
        error: 'El simulador está deshabilitado porque Mercado Pago real está activo.',
      });
      return;
    }

    const orderId = String(req.params.orderId || '');
    if (!UUID_REGEX.test(orderId)) {
      res.status(400).json({ error: 'Identificador de pedido inválido.' });
      return;
    }

    const body = (req.body && typeof req.body === 'object'
      ? req.body
      : {}) as Record<string, unknown>;
    const action = body.action;
    if (action !== 'approve' && action !== 'reject') {
      res.status(400).json({ error: 'Acción de simulación inválida.' });
      return;
    }

    const order = orders.get(orderId);
    if (!order || !order.isSimulated) {
      res.status(404).json({ error: 'Pedido simulado no encontrado.' });
      return;
    }

    if (order.status !== 'pending') {
      res.status(409).json({
        error: 'Este pedido ya fue procesado.',
        status: order.status,
      });
      return;
    }

    if (action === 'approve') {
      applyApprovedPayment(order, {
        id: `SIM-${order.orderId.slice(0, 8)}`,
        status: 'approved',
        currency_id: order.currency,
        transaction_amount: order.amount,
      });
    } else {
      applyApprovedPayment(order, {
        id: `SIM-${order.orderId.slice(0, 8)}`,
        status: 'rejected',
      });
    }

    res.json({
      orderId: order.orderId,
      kind: order.kind,
      packId: order.packId,
      coins: order.coins,
      bonusPowerId: order.bonusPowerId,
      amount: order.amount,
      currency: order.currency,
      status: order.status,
      simulated: true,
    });
  });

  app.post('/api/payments/:orderId/claim', async (req: Request, res: Response) => {
    const orderId = String(req.params.orderId || '');
    if (!UUID_REGEX.test(orderId)) {
      res.status(400).json({ error: 'Identificador de pedido inválido.' });
      return;
    }
    const order = orders.get(orderId);
    if (!order) {
      res.status(404).json({ error: 'Pedido no encontrado o expirado.' });
      return;
    }

    await syncOrderWithMercadoPago(order);

    if (order.status === 'claimed') {
      res.status(409).json({ error: 'Esta recompensa ya fue acreditada.' });
      return;
    }
    if (order.status !== 'approved') {
      res.status(402).json({
        error: 'El pago todavía no fue aprobado por Mercado Pago.',
        status: order.status,
      });
      return;
    }

    order.status = 'claimed';
    res.json({
      claimed: true,
      orderId: order.orderId,
      kind: order.kind,
      packId: order.packId,
      coins: order.coins,
      bonusPowerId: order.bonusPowerId,
      amount: order.amount,
      currency: order.currency,
    });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Prism Breaker server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
