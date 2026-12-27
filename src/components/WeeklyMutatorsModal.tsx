import {
  Check,
  Coins,
  Flame,
  Orbit,
  Shield,
  Sparkles,
  TriangleAlert,
  X,
} from 'lucide-react';
import { WEEKLY_MUTATOR_I18N } from '../game/i18n';
import { useI18n } from '../game/i18nContext';
import {
  WEEKLY_MUTATORS,
  getActiveWeeklyMutators,
  getTimeUntilWeeklyReset,
  getWeeklyMutatorMultiplier,
} from '../game/weekly';
import type { WeeklyMutatorId } from '../game/types';

interface WeeklyMutatorsModalProps {
  selectedMutators: WeeklyMutatorId[];
  onToggleMutator: (id: WeeklyMutatorId) => void;
  onClearMutators: () => void;
  onStartEndless: () => void;
  onClose: () => void;
}

function MutatorIcon({ id, color }: { id: WeeklyMutatorId; color: string }) {
  if (id === 'glassBalls') {
    return <Sparkles className="h-4 w-4 shrink-0" style={{ color }} />;
  }
  if (id === 'doubleHazards') {
    return <TriangleAlert className="h-4 w-4 shrink-0" style={{ color }} />;
  }
  if (id === 'zeroGravity') {
    return <Orbit className="h-4 w-4 shrink-0" style={{ color }} />;
  }
  return <Shield className="h-4 w-4 shrink-0" style={{ color }} />;
}

export function WeeklyMutatorsModal({
  selectedMutators,
  onToggleMutator,
  onClearMutators,
  onStartEndless,
  onClose,
}: WeeklyMutatorsModalProps) {
  const { locale, t } = useI18n();
  const challenge = getActiveWeeklyMutators();
  const resetsIn = getTimeUntilWeeklyReset();
  const multiplier = getWeeklyMutatorMultiplier(selectedMutators);
  const bonusPct = Math.round((multiplier - 1) * 100);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060A14]/88 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="weekly-mutators-heading"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-[#A78BFA]/45 bg-[#0B1221] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#182745] px-6 py-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#C4B5FD]">
              <Flame className="h-3.5 w-3.5 text-[#FBBF24]" />
              <span>{challenge.label}</span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="font-normal text-slate-400">
                {t.rotatesIn} {resetsIn}
              </span>
            </div>
            <h2
              id="weekly-mutators-heading"
              className="mt-1 font-display text-3xl sm:text-4xl font-extrabold tracking-wide text-slate-50"
            >
              {t.weeklyMutators}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">{t.weeklyDesc}</p>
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

        {/* Mutator toggles */}
        <div className="px-6 py-5 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {challenge.mutators.map((id) => {
              const def = WEEKLY_MUTATORS[id];
              const copy = WEEKLY_MUTATOR_I18N[locale][id];
              const active = selectedMutators.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onToggleMutator(id)}
                  aria-pressed={active}
                  className="flex min-h-[112px] flex-col rounded-xl border p-4 text-left transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? 'rgba(19, 32, 58, 0.96)' : '#080F1E',
                    borderRightColor: active ? def.accent : '#1E3156',
                    borderBottomColor: active ? def.accent : '#1E3156',
                    borderLeftColor: active ? def.accent : '#1E3156',
                    borderTopWidth: '3px',
                    borderTopColor: def.accent,
                  }}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MutatorIcon id={id} color={def.accent} />
                      <span
                        className="font-display text-lg font-bold tracking-wide"
                        style={{ color: def.accent }}
                      >
                        {copy.name}
                      </span>
                    </div>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        active
                          ? 'border-[#FBBF24] bg-[#FBBF24] text-[#060A14]'
                          : 'border-[#2E497D] bg-[#0B1221] text-transparent'
                      }`}
                      aria-hidden="true"
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                  </div>

                  <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-300">
                    {copy.description}
                  </p>

                  <div className="mt-3 flex items-center justify-between text-[11px] font-semibold">
                    <span className={active ? 'text-[#FDE68A]' : 'text-slate-500'}>
                      {active ? t.activeForEndless : t.tapToEnable}
                    </span>
                    <span className="font-mono-nums text-[#FDE68A]">
                      +{def.coinBonusPct}% {t.coins}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Summary bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#182745] bg-[#070D1A] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <Coins className="h-5 w-5 text-[#FBBF24]" />
              <div>
                <div className="text-[11px] text-slate-400">
                  {t.endlessCoinBonus}
                </div>
                <div className="font-mono-nums text-base font-bold text-[#FDE68A]">
                  {multiplier.toFixed(2)}× {t.coins}
                  {bonusPct > 0 && (
                    <span className="ml-2 text-xs font-medium text-[#34D399]">
                      (+{bonusPct}%)
                    </span>
                  )}
                </div>
              </div>
            </div>

            {selectedMutators.length > 0 && (
              <button
                type="button"
                onClick={onClearMutators}
                className="min-h-[36px] rounded-lg border border-[#243963] px-3 text-xs font-semibold text-slate-300 transition-colors hover:border-slate-400 hover:text-white cursor-pointer"
              >
                {t.clearAll} ({selectedMutators.length})
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-[#182745] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg border border-[#243963] bg-[#13203A] px-5 py-2 text-sm font-semibold text-slate-100 transition-colors hover:border-[#A78BFA]/60 cursor-pointer whitespace-nowrap"
          >
            {t.saveAndClose}
          </button>
          <button
            type="button"
            onClick={onStartEndless}
            className="min-h-[44px] flex-1 sm:flex-none rounded-lg bg-[#A78BFA] px-8 py-2.5 text-sm font-bold text-[#060A14] shadow-[0_0_24px_rgba(167,139,250,0.3)] transition-colors hover:bg-[#C4B5FD] cursor-pointer whitespace-nowrap"
          >
            {bonusPct > 0
              ? `${t.startEndless} (${multiplier.toFixed(2)}×)`
              : t.startEndless}
          </button>
        </div>
      </div>
    </div>
  );
}
