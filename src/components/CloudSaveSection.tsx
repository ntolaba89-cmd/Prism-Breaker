import {
  Cloud,
  LogOut,
  Receipt,
  RefreshCw,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { CloudReceiptRecord } from '../game/cloudSync';
import { formatCurrencyAmount } from '../game/monetization';
import { useI18n } from '../game/i18nContext';

interface CloudSaveSectionProps {
  user: User | null;
  authReady: boolean;
  syncing: boolean;
  cloudError: string | null;
  lastSyncedAt: number | null;
  receipts: CloudReceiptRecord[];
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncNow: () => void;
}

export function CloudSaveSection({
  user,
  authReady,
  syncing,
  cloudError,
  lastSyncedAt,
  receipts,
  onSignIn,
  onSignOut,
  onSyncNow,
}: CloudSaveSectionProps) {
  const { locale, t } = useI18n();

  const formatDate = (ms: number) => {
    if (!ms) return '';
    try {
      return new Intl.DateTimeFormat(locale === 'es' ? 'es-AR' : locale, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(new Date(ms));
    } catch {
      return '';
    }
  };

  return (
    <section className="space-y-3">
      <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
        <Cloud className="h-3.5 w-3.5 text-[#22D3EE]" />
        <span>{t.cloudSaveTitle}</span>
      </h3>

      {!user ? (
        <div className="space-y-2.5">
          <p className="text-xs leading-relaxed text-slate-400">
            {t.cloudSaveDesc}
          </p>
          <button
            type="button"
            disabled={!authReady || syncing}
            onClick={onSignIn}
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-[#22D3EE]/55 bg-[#0D2136] px-4 py-2 text-xs font-bold text-[#8CF0FF] transition-colors hover:border-[#22D3EE] hover:text-white disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <Cloud className="h-3.5 w-3.5 shrink-0" />
            <span>{t.cloudSignInGoogle}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[#1E3156] bg-[#080F1E] px-3 py-2.5">
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-slate-100">
                {user.displayName || t.cloudAccount}
              </div>
              {user.email && (
                <div className="truncate text-[11px] text-slate-400">
                  {user.email}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#1E3156] text-slate-400 transition-colors hover:border-[#FF4D6D]/50 hover:text-[#FF94A8] cursor-pointer"
              aria-label={t.cloudSignOut}
              title={t.cloudSignOut}
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={syncing}
              onClick={onSyncNow}
              className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#22D3EE]/50 bg-[#0D2136] px-3 py-1.5 text-xs font-semibold text-[#8CF0FF] transition-colors hover:border-[#22D3EE] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 shrink-0 ${syncing ? 'animate-spin' : ''}`}
              />
              <span>{syncing ? t.cloudSyncing : t.cloudSyncNow}</span>
            </button>
            {lastSyncedAt && (
              <span className="text-[11px] text-slate-400 whitespace-nowrap">
                {t.cloudSynced}
              </span>
            )}
          </div>

          {receipts.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <Receipt className="h-3 w-3 text-[#34D399]" />
                <span>{t.cloudReceiptsTitle}</span>
              </div>
              <div className="max-h-36 space-y-1.5 overflow-y-auto pr-0.5">
                {receipts.map((r) => (
                  <div
                    key={r.orderId}
                    className="flex items-center justify-between gap-2 rounded-md border border-[#182745] bg-[#080F1E] px-2.5 py-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-slate-100">
                        {r.kind === 'pack'
                          ? `+${r.coins} ${t.coins.toLowerCase()}`
                          : t.cloudReceiptTip}
                      </div>
                      <div className="truncate text-[10px] text-slate-500">
                        {formatDate(r.createdAtMs)}
                      </div>
                    </div>
                    <span className="font-mono-nums font-bold text-[#34D399] whitespace-nowrap">
                      {formatCurrencyAmount(r.amount, r.currency, locale)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {cloudError && (
        <p className="text-[11px] leading-snug text-[#FF94A8]" role="alert">
          {cloudError}
        </p>
      )}
    </section>
  );
}
