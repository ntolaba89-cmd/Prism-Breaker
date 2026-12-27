import { CalendarDays, Flame, Gift, Trophy, X } from 'lucide-react';
import {
  DAILY_BOSS_BONUS_POINTS,
  DAILY_MODIFIERS,
  formatDailyLabel,
  getDailyChallenge,
  getTimeUntilNextDaily,
} from '../game/daily';
import { DAILY_MOD_I18N } from '../game/i18n';
import { useI18n } from '../game/i18nContext';
import type { ProgressionData } from '../game/types';

interface DailyRunModalProps {
  progression: ProgressionData;
  todayBest: number;
  onStartDaily: () => void;
  onOpenLeaderboard: () => void;
  onClose: () => void;
}

export function DailyRunModal({
  progression,
  todayBest,
  onStartDaily,
  onOpenLeaderboard,
  onClose,
}: DailyRunModalProps) {
  const { locale, t } = useI18n();
  const challenge = getDailyChallenge();
  const resetsIn = getTimeUntilNextDaily();
  const bonusClaimed = progression.dailyBonusClaimedDate === challenge.dateKey;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060A14]/88 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-run-heading"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-[#34D399]/40 bg-[#0B1221] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#182745] px-6 py-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#34D399]">
              <CalendarDays className="h-3.5 w-3.5" />
              <span>{formatDailyLabel(challenge.dateKey, locale)}</span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="font-normal text-slate-400">
                {t.dailyResetsIn} {resetsIn}
              </span>
            </div>
            <h2
              id="daily-run-heading"
              className="mt-1 font-display text-3xl sm:text-4xl font-extrabold tracking-wide text-slate-50"
            >
              {t.dailyModifierRun}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {t.dailyDesc} {challenge.bossEvery}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800/80 hover:text-slate-100 cursor-pointer"
            aria-label={t.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modifiers */}
        <div className="px-6 py-5 space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {challenge.modifiers.map((modId) => {
              const mod = DAILY_MODIFIERS[modId];
              const modText = DAILY_MOD_I18N[locale][modId];
              return (
                <div
                  key={mod.id}
                  className="flex flex-col rounded-xl border border-[#1E3156] bg-[#080F1E] p-4"
                  style={{
                    borderTopColor: mod.accent,
                    borderTopWidth: '3px',
                  }}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
                    <span
                      className={
                        mod.kind === 'challenge'
                          ? 'text-[#FF94A8]'
                          : 'text-[#34D399]'
                      }
                    >
                      {mod.kind === 'challenge' ? t.hazard : t.boost}
                    </span>
                    <span className="font-mono-nums font-semibold text-[#FDE68A]">
                      +{mod.scoreBonusPct}%
                    </span>
                  </div>
                  <h3
                    className="mt-1.5 font-display text-xl font-bold tracking-wide"
                    style={{ color: mod.accent }}
                  >
                    {modText?.name ?? mod.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {modText?.description ?? mod.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Bonus Progression Rewards & Stats */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#182745] bg-[#070D1A] p-4 sm:grid-cols-3">
            <div className="flex items-center gap-3">
              <Gift
                className={`h-5 w-5 shrink-0 ${
                  bonusClaimed ? 'text-slate-500' : 'text-[#FBBF24]'
                }`}
              />
              <div>
                <div className="text-[11px] text-slate-400">
                  {t.stage3Bounty}
                </div>
                <div
                  className={`text-sm font-bold ${
                    bonusClaimed ? 'text-slate-400' : 'text-[#FDE68A]'
                  }`}
                >
                  {bonusClaimed
                    ? t.claimedToday
                    : `+${DAILY_BOSS_BONUS_POINTS.toLocaleString()} & ${t.stageUnlockedPlus1}`}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Flame className="h-5 w-5 shrink-0 text-[#FF94A8]" />
              <div>
                <div className="text-[11px] text-slate-400">{t.dailyStreakLabel}</div>
                <div className="font-mono-nums text-sm font-bold text-slate-100">
                  {progression.dailyStreak}{' '}
                  {progression.dailyStreak === 1 ? t.day : t.days}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Trophy className="h-5 w-5 shrink-0 text-[#34D399]" />
              <div>
                <div className="text-[11px] text-slate-400">
                  {t.scoreMultiplier}
                </div>
                <div className="font-mono-nums text-sm font-bold text-[#34D399]">
                  {challenge.scoreMultiplier.toFixed(2)}×
                  {todayBest > 0 && (
                    <span className="ml-2 text-xs font-normal text-slate-400">
                      {t.best} {todayBest.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-400 text-center">
            {t.dailyFootNote}
          </p>
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-[#182745] px-6 py-4">
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="min-h-[44px] rounded-lg border border-[#243963] bg-[#13203A] px-5 py-2 text-sm font-semibold text-slate-100 transition-colors hover:border-[#FBBF24]/60 hover:text-[#FDE68A] cursor-pointer whitespace-nowrap"
          >
            {t.dailyRankings}
          </button>
          <button
            type="button"
            onClick={onStartDaily}
            className="min-h-[44px] flex-1 sm:flex-none rounded-lg bg-[#34D399] px-8 py-2.5 text-sm font-bold text-[#060A14] shadow-[0_0_24px_rgba(52,211,153,0.3)] transition-colors hover:bg-[#6ee7b7] cursor-pointer whitespace-nowrap"
          >
            {t.startDailyRun} ({challenge.scoreMultiplier.toFixed(2)}×)
          </button>
        </div>
      </div>
    </div>
  );
}
