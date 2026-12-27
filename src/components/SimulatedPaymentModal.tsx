import { CheckCircle2, Clock, Coins, CreditCard, Flame, Heart, X, XCircle } from 'lucide-react';
import { COIN_PACK_I18N, POWER_I18N } from '../game/i18n';
import { useI18n } from '../game/i18nContext';
import {
  formatCurrencyAmount,
  type PaymentOrderSummary,
} from '../game/monetization';

interface SimulatedPaymentModalProps {
  order: PaymentOrderSummary;
  resolving: 'approve' | 'reject' | null;
  onApprove: () => void;
  onReject: () => void;
  onLeavePending: () => void;
}

export function SimulatedPaymentModal({
  order,
  resolving,
  onApprove,
  onReject,
  onLeavePending,
}: SimulatedPaymentModalProps) {
  const { locale, t } = useI18n();
  const isPack = order.kind === 'pack' && order.packId;
  const packCopy = order.packId ? COIN_PACK_I18N[locale][order.packId] : null;
  const shortId = order.orderId.slice(0, 8).toUpperCase();
  const busy = resolving !== null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060A14]/88 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.simTitle}
      onClick={() => {
        if (!busy) onLeavePending();
      }}
    >
      <div
        className="w-full max-w-md rounded-xl border border-[#1E3156] bg-[#0B1221] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#182745] bg-[#08192A] px-6 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#009EE3] text-white">
              <CreditCard className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7DD3FC]">
                {t.simKicker}
              </p>
              <h2 className="font-display text-2xl font-bold tracking-wide text-slate-50 truncate">
                {t.simTitle}
              </h2>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onLeavePending}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#1E3156] text-slate-300 transition-colors hover:border-[#38BDF8]/60 hover:text-slate-50 cursor-pointer disabled:opacity-50"
            aria-label={t.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Summary */}
        <div className="px-6 py-5 space-y-4">
          <p className="text-xs leading-relaxed text-slate-300">
            {t.simDesc}
          </p>

          <div className="space-y-3 border-y border-[#182745] py-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-50">
                  {isPack && packCopy ? packCopy.name : t.supportGame}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="font-mono-nums">#{shortId}</span>
                  <span aria-hidden="true">·</span>
                  <span className="flex items-center gap-1 text-[#7DD3FC]">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    {t.simStatusPending}
                  </span>
                </div>
              </div>
              <div className="font-mono-nums text-xl font-bold text-slate-50 shrink-0">
                {formatCurrencyAmount(order.amount, order.currency, locale)}
              </div>
            </div>

            {isPack ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold">
                <span className="flex items-center gap-1 font-mono-nums text-[#FDE68A]">
                  <Coins className="h-3.5 w-3.5 text-[#FBBF24] shrink-0" />
                  +{order.coins} {t.coins.toLowerCase()}
                </span>
                {order.bonusPowerId && (
                  <span className="flex items-center gap-1 text-[#FDBA74]">
                    <Flame className="h-3.5 w-3.5 shrink-0" />
                    {POWER_I18N[locale][order.bonusPowerId].name}
                  </span>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#FF94A8]">
                <Heart className="h-3.5 w-3.5 shrink-0" />
                <span>{t.simTipSummary}</span>
              </div>
            )}
          </div>

          <p className="text-[11px] leading-relaxed text-slate-400">
            {t.simNoRealCharge}
          </p>

          {/* Actions */}
          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={onApprove}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#34D399] px-5 py-2.5 text-sm font-bold text-[#060A14] transition-colors hover:bg-[#6EE7B7] cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                {resolving === 'approve' ? t.simProcessing : t.simApproveBtn}
              </span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={onReject}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#FF4D6D]/55 bg-[#25131E] px-5 py-2 text-sm font-semibold text-[#FF94A8] transition-colors hover:border-[#FF4D6D] hover:text-white cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <XCircle className="h-4 w-4 shrink-0" />
              <span>
                {resolving === 'reject' ? t.simProcessing : t.simRejectBtn}
              </span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={onLeavePending}
              className="min-h-[42px] w-full rounded-lg border border-[#243963] bg-transparent px-5 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-[#38BDF8]/50 hover:text-slate-100 cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              {t.simLeavePendingBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
