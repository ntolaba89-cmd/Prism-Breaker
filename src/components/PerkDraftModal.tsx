import { useEffect } from 'react';
import { PERKS } from '../game/catalog';
import { PERK_I18N } from '../game/i18n';
import { useI18n } from '../game/i18nContext';
import type { PerkId, RunMode } from '../game/types';

interface PerkDraftModalProps {
  choices: PerkId[];
  activePerks: Partial<Record<PerkId, number>>;
  stage: number;
  runMode: RunMode;
  onSelectPerk: (perkId: PerkId) => void;
}

export function PerkDraftModal({
  choices,
  activePerks,
  stage,
  runMode,
  onSelectPerk,
}: PerkDraftModalProps) {
  const { locale, t } = useI18n();
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Digit1' && choices[0]) {
        e.preventDefault();
        onSelectPerk(choices[0]);
      } else if (e.code === 'Digit2' && choices[1]) {
        e.preventDefault();
        onSelectPerk(choices[1]);
      } else if (e.code === 'Digit3' && choices[2]) {
        e.preventDefault();
        onSelectPerk(choices[2]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [choices, onSelectPerk]);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#060A14]/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.chooseUpgrade}
    >
      <div className="w-full max-w-2xl rounded-xl border border-[#22D3EE]/40 bg-[#0B1221] p-6 sm:p-7 shadow-2xl">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#FBBF24]">
            {t.bossBounty} ·{' '}
            {runMode === 'bossRush'
              ? t.wave
              : runMode === 'daily'
                ? t.dailyStage
                : t.stage}{' '}
            {stage}
          </p>
          <h2 className="mt-1 font-display text-4xl sm:text-5xl font-extrabold tracking-wide text-slate-50">
            {t.chooseUpgrade}
          </h2>
          <p className="mt-1.5 text-sm text-slate-400">
            {t.pickOnePerk}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {choices.map((perkId, idx) => {
            const perk = PERKS[perkId];
            const perkText = PERK_I18N[locale][perkId];
            const stack = activePerks[perkId] ?? 0;
            return (
              <button
                key={perkId}
                type="button"
                onClick={() => onSelectPerk(perkId)}
                className="group flex flex-col items-start rounded-xl border border-[#243963] bg-[#080F1E] p-4 text-left transition-transform duration-150 hover:-translate-y-0.5 hover:border-[#22D3EE] active:translate-y-0 cursor-pointer"
                style={{
                  borderTopColor: perk.accent,
                  borderTopWidth: '3px',
                }}
              >
                <div className="flex w-full items-center justify-between text-[11px] font-mono-nums text-slate-400">
                  <span>{t.key} {idx + 1}</span>
                  {stack > 0 && (
                    <span
                      className="font-semibold"
                      style={{ color: perk.accent }}
                    >
                      {t.rankLabel} {stack} → {stack + 1}
                    </span>
                  )}
                </div>

                <h3
                  className="mt-2 font-display text-2xl font-bold leading-tight tracking-wide"
                  style={{ color: perk.accent }}
                >
                  {perkText.name}
                </h3>

                <p className="mt-2 flex-1 text-xs sm:text-sm leading-relaxed text-slate-300">
                  {perkText.description}
                </p>

                <span className="mt-4 text-xs font-semibold text-slate-100 underline decoration-[#22D3EE]/50 underline-offset-4 group-hover:text-[#8CF0FF]">
                  {t.equipUpgrade}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
