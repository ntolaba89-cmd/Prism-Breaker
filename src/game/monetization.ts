import type { ActivePowerId } from './types';

export type MonetizationChannel = 'demo' | 'poki' | 'crazygames' | 'web' | 'mobile';

export type RewardedAdPlacement = 'revive' | 'doubleCoins' | 'dailyCoins';

export type CoinPackId = 'starterCoins' | 'prismChest' | 'blazeBundle';

export interface CoinPackDef {
  id: CoinPackId;
  coins: number;
  bonusPowerId?: ActivePowerId;
  priceUsd: string;
  accent: string;
  highlighted?: boolean;
  envUrlKey: 'starter' | 'chest' | 'blaze';
}

export const DAILY_AD_COIN_REWARD = 40;
export const DAILY_AD_MAX_PER_DAY = 3;
export const DEMO_AD_DURATION_MS = 3000;

export const COIN_PACK_LIST: CoinPackDef[] = [
  {
    id: 'starterCoins',
    coins: 150,
    priceUsd: '$0.99',
    accent: '#22D3EE',
    envUrlKey: 'starter',
  },
  {
    id: 'prismChest',
    coins: 500,
    priceUsd: '$2.99',
    accent: '#FBBF24',
    highlighted: true,
    envUrlKey: 'chest',
  },
  {
    id: 'blazeBundle',
    coins: 350,
    bonusPowerId: 'cometVolley',
    priceUsd: '$3.99',
    accent: '#FB923C',
    envUrlKey: 'blaze',
  },
];

export interface MonetizationCapabilities {
  channel: MonetizationChannel;
  isDemoAds: boolean;
  allowExternalLinks: boolean;
  hasRealCheckout: boolean;
  supportUrl: string | null;
}

interface PortalWindow extends Window {
  PokiSDK?: {
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happyTime?: (value?: number) => void;
    rewardedBreak?: (cb?: () => void) => Promise<boolean>;
  };
  CrazyGames?: {
    SDK?: {
      game?: {
        gameplayStart?: () => void;
        gameplayStop?: () => void;
        happytime?: () => void;
      };
      ad?: {
        requestAd?: (
          type: 'rewarded' | 'midgame',
          callbacks: {
            adStarted?: () => void;
            adFinished?: () => void;
            adError?: () => void;
          },
        ) => void;
      };
    };
  };
  Capacitor?: {
    isNativePlatform?: () => boolean;
  };
}

function readEnv(key: string): string {
  const env = import.meta.env as Record<string, string | undefined>;
  const val = env[key];
  return typeof val === 'string' ? val.trim() : '';
}

function sanitizeHttpsUrl(raw: string): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function detectMonetizationChannel(): MonetizationChannel {
  const override = readEnv('VITE_MONETIZATION_CHANNEL').toLowerCase();
  if (
    override === 'demo' ||
    override === 'poki' ||
    override === 'crazygames' ||
    override === 'web' ||
    override === 'mobile'
  ) {
    return override;
  }

  if (typeof window !== 'undefined') {
    const win = window as PortalWindow;
    if (win.PokiSDK) return 'poki';
    if (win.CrazyGames?.SDK) return 'crazygames';
    if (win.Capacitor?.isNativePlatform?.()) return 'mobile';
  }

  const hasWebUrls = Boolean(
    sanitizeHttpsUrl(readEnv('VITE_SUPPORT_URL')) ||
      sanitizeHttpsUrl(readEnv('VITE_PACK_STARTER_URL')) ||
      sanitizeHttpsUrl(readEnv('VITE_PACK_CHEST_URL')) ||
      sanitizeHttpsUrl(readEnv('VITE_PACK_BLAZE_URL')),
  );
  return hasWebUrls ? 'web' : 'demo';
}

export function getPackCheckoutUrl(packId: CoinPackId): string | null {
  const def = COIN_PACK_LIST.find((p) => p.id === packId);
  if (!def) return null;
  const key =
    def.envUrlKey === 'starter'
      ? 'VITE_PACK_STARTER_URL'
      : def.envUrlKey === 'chest'
        ? 'VITE_PACK_CHEST_URL'
        : 'VITE_PACK_BLAZE_URL';
  return sanitizeHttpsUrl(readEnv(key));
}

export function getMonetizationCapabilities(): MonetizationCapabilities {
  const channel = detectMonetizationChannel();
  // Portals like Poki and CrazyGames forbid outbound external links
  const allowExternalLinks = channel !== 'poki' && channel !== 'crazygames';
  const supportUrl = allowExternalLinks
    ? sanitizeHttpsUrl(readEnv('VITE_SUPPORT_URL'))
    : null;
  const isDemoAds =
    channel === 'demo' || channel === 'web' || channel === 'mobile';
  const hasRealCheckout = COIN_PACK_LIST.some(
    (p) => Boolean(getPackCheckoutUrl(p.id)),
  );
  return {
    channel,
    isDemoAds,
    allowExternalLinks,
    hasRealCheckout,
    supportUrl,
  };
}

/**
 * Triggers a portal SDK rewarded ad when running inside Poki/CrazyGames.
 * Returns null if the app should display its built-in demo rewarded ad overlay.
 */
export async function tryNativeRewardedAd(): Promise<boolean | null> {
  if (typeof window === 'undefined') return null;
  const win = window as PortalWindow;
  const channel = detectMonetizationChannel();

  if (channel === 'poki' && typeof win.PokiSDK?.rewardedBreak === 'function') {
    try {
      const success = await win.PokiSDK.rewardedBreak();
      return Boolean(success);
    } catch {
      return false;
    }
  }

  if (
    channel === 'crazygames' &&
    typeof win.CrazyGames?.SDK?.ad?.requestAd === 'function'
  ) {
    return new Promise<boolean>((resolve) => {
      try {
        win.CrazyGames?.SDK?.ad?.requestAd?.('rewarded', {
          adFinished: () => resolve(true),
          adError: () => resolve(false),
        });
      } catch {
        resolve(false);
      }
    });
  }

  return null;
}

export function notifyGameplayStart(): void {
  if (typeof window === 'undefined') return;
  const win = window as PortalWindow;
  try {
    win.PokiSDK?.gameplayStart?.();
    win.CrazyGames?.SDK?.game?.gameplayStart?.();
  } catch {
    // ignore portal SDK errors
  }
}

export function notifyGameplayStop(): void {
  if (typeof window === 'undefined') return;
  const win = window as PortalWindow;
  try {
    win.PokiSDK?.gameplayStop?.();
    win.CrazyGames?.SDK?.game?.gameplayStop?.();
  } catch {
    // ignore portal SDK errors
  }
}

export function notifyHappyTime(intensity = 0.8): void {
  if (typeof window === 'undefined') return;
  const win = window as PortalWindow;
  try {
    win.PokiSDK?.happyTime?.(intensity);
    win.CrazyGames?.SDK?.game?.happytime?.();
  } catch {
    // ignore portal SDK errors
  }
}

export interface PaymentPackPricing {
  amount: number;
  coins: number;
  bonusPowerId?: ActivePowerId;
}

export interface PaymentConfig {
  enabled: boolean;
  simulationMode?: boolean;
  webhookConfigured: boolean;
  currency: string;
  packs: Record<CoinPackId, PaymentPackPricing>;
  tipAmounts: number[];
}

export type PaymentOrderStatus = 'pending' | 'approved' | 'rejected' | 'claimed';

export interface PaymentOrderSummary {
  orderId: string;
  kind: 'pack' | 'tip';
  packId?: CoinPackId;
  coins: number;
  bonusPowerId?: ActivePowerId;
  amount: number;
  currency: string;
  status: PaymentOrderStatus;
  simulated?: boolean;
  initPoint?: string;
}

export interface PaymentClaimResult {
  claimed: boolean;
  orderId: string;
  kind: 'pack' | 'tip';
  packId?: CoinPackId;
  coins: number;
  bonusPowerId?: ActivePowerId;
  amount: number;
  currency: string;
}

export const PENDING_MP_ORDER_KEY = 'prism_breaker_pending_mp_order_v1';

export function loadPendingMpOrderId(): string | null {
  try {
    const val = window.localStorage.getItem(PENDING_MP_ORDER_KEY);
    return val && val.trim() ? val.trim() : null;
  } catch {
    return null;
  }
}

export function savePendingMpOrderId(orderId: string | null): void {
  try {
    if (orderId) {
      window.localStorage.setItem(PENDING_MP_ORDER_KEY, orderId);
    } else {
      window.localStorage.removeItem(PENDING_MP_ORDER_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function sanitizeExternalUrl(raw: string | undefined | null): string | null {
  if (!raw) return null;
  return sanitizeHttpsUrl(raw.trim());
}

export function formatCurrencyAmount(
  amount: number,
  currency: string,
  locale = 'es',
): string {
  try {
    return new Intl.NumberFormat(locale === 'es' ? 'es-AR' : locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export async function fetchPaymentConfig(): Promise<PaymentConfig | null> {
  try {
    const res = await fetch('/api/payments/config', {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as PaymentConfig;
    if (typeof data?.enabled !== 'boolean') return null;
    return data;
  } catch {
    return null;
  }
}

export async function createMercadoPagoOrder(
  payload:
    | { kind: 'pack'; packId: CoinPackId }
    | { kind: 'tip'; amount: number },
): Promise<{
  ok: true;
  orderId: string;
  initPoint?: string;
  simulated: boolean;
  amount: number;
  currency: string;
} | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/payments/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      orderId?: string;
      initPoint?: string;
      simulated?: boolean;
      amount?: number;
      currency?: string;
      error?: string;
    };
    if (!res.ok || !data.orderId) {
      return {
        ok: false,
        error: data.error || 'No se pudo iniciar el pago con Mercado Pago.',
      };
    }
    if (data.simulated) {
      return {
        ok: true,
        orderId: data.orderId,
        simulated: true,
        amount: Number(data.amount ?? 0),
        currency: data.currency || 'ARS',
      };
    }
    if (!data.initPoint) {
      return {
        ok: false,
        error: data.error || 'No se pudo iniciar el pago con Mercado Pago.',
      };
    }
    const safeUrl = sanitizeHttpsUrl(data.initPoint);
    if (!safeUrl) {
      return { ok: false, error: 'Enlace de pago inválido.' };
    }
    return {
      ok: true,
      orderId: data.orderId,
      initPoint: safeUrl,
      simulated: false,
      amount: Number(data.amount ?? 0),
      currency: data.currency || 'ARS',
    };
  } catch {
    return { ok: false, error: 'Error de conexión con el servidor de pagos.' };
  }
}

export async function simulatePaymentDecision(
  orderId: string,
  action: 'approve' | 'reject',
): Promise<PaymentOrderSummary | null> {
  try {
    const res = await fetch(
      `/api/payments/${encodeURIComponent(orderId)}/simulate`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ action }),
      },
    );
    if (!res.ok) return null;
    return (await res.json()) as PaymentOrderSummary;
  } catch {
    return null;
  }
}

export async function getPaymentOrderStatus(
  orderId: string,
): Promise<PaymentOrderSummary | null> {
  try {
    const res = await fetch(`/api/payments/${encodeURIComponent(orderId)}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return (await res.json()) as PaymentOrderSummary;
  } catch {
    return null;
  }
}

export async function claimApprovedPayment(
  orderId: string,
): Promise<PaymentClaimResult | null> {
  try {
    const res = await fetch(
      `/api/payments/${encodeURIComponent(orderId)}/claim`,
      {
        method: 'POST',
        headers: { Accept: 'application/json' },
      },
    );
    if (!res.ok) return null;
    return (await res.json()) as PaymentClaimResult;
  } catch {
    return null;
  }
}

