import { useEffect, useState } from 'react';
import { CheckCircle2, PlayCircle, X } from 'lucide-react';
import {
  DEMO_AD_DURATION_MS,
  type RewardedAdPlacement,
} from '../game/monetization';
import { useI18n } from '../game/i18nContext';

interface RewardedAdModalProps {
  placement: RewardedAdPlacement;
  rewardLabel: string;
  onComplete: () => void;
  onCancel: () => void;
}

export function RewardedAdModal({
  placement,
  rewardLabel,
  onComplete,
  onCancel,
}: RewardedAdModalProps) {
  const { t } = useI18n();
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const id = window.setInterval(() => {
      const next = Math.min(DEMO_AD_DURATION_MS, performance.now() - start);
      setElapsedMs(next);
      if (next >= DEMO_AD_DURATION_MS) {
        window.clearInterval(id);
      }
    }, 50);
    return () => window.clearInterval(id);
  }, []);

  const progress = Math.min(1, elapsedMs / DEMO_AD_DURATION_MS);
  const completed = elapsedMs >= DEMO_AD_DURATION_MS;
  const remainingSec = Math.max(
    0,
    Math.ceil((DEMO_AD_DURATION_MS - elapsedMs) / 1000),
  );

  const placementTitle =
    placement === 'revive'
      ? t.adTitleRevive
      : placement === 'doubleCoins'
        ? t.adTitleDoubleCoins
        : t.adTitleDailyCoins;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060A14]/92 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={placementTitle}
    >
      <div className="w-full max-w-md rounded-xl border border-[#34D399]/45 bg-[#0B1221] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#34D399]">
              {t.adPreviewKicker}
            </p>
            <h2 className="mt-1 font-display text-3xl font-bold tracking-wide text-slate-50">
              {placementTitle}
            </h2>
          </div>
          {!completed && (
            <button
              type="button"
              onClick={onCancel}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#1E3156] text-slate-400 transition-colors hover:border-[#FF4D6D]/60 hover:text-slate-100 cursor-pointer"
              aria-label={t.cancel}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-[#1E3156] bg-[#060A14] px-5 py-8 text-center">
          {completed ? (
            <CheckCircle2 className="h-12 w-12 text-[#34D399]" />
          ) : (
            <PlayCircle className="h-12 w-12 text-[#22D3EE]" />
          )}

          <p className="mt-3 text-sm font-semibold text-slate-100">
            {completed ? t.adRewardReady : t.adPlayingPreview}
          </p>
          <p className="mt-1 text-xs text-slate-400">{rewardLabel}</p>

          <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-[#19233A]">
            <div
              className="h-full origin-left bg-[#34D399] transition-transform duration-75"
              style={{ transform: `scaleX(${progress})` }}
            />
          </div>
          <p className="mt-2 font-mono-nums text-xs text-slate-400">
            {completed ? t.adCompleted : `${remainingSec}s`}
          </p>
        </div>

        <p className="mt-4 text-center text-xs leading-relaxed text-slate-400">
          {t.adPreviewNote}
        </p>

        <div className="mt-5 flex items-center gap-2.5">
          {completed ? (
            <button
              type="button"
              onClick={onComplete}
              className="min-h-[44px] w-full rounded-lg bg-[#34D399] px-5 py-2.5 text-sm font-bold text-[#060A14] transition-colors hover:bg-[#6EE7B7] cursor-pointer whitespace-nowrap"
            >
              {t.claimReward}
            </button>
          ) : (
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[44px] w-full rounded-lg border border-[#243963] bg-[#13203A] px-5 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:border-[#FF4D6D]/60 hover:text-[#FF94A8] cursor-pointer whitespace-nowrap"
            >
              {t.cancelNoReward}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
