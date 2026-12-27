import { Lock, X } from 'lucide-react';
import { isBossStage } from '../game/stages';
import { useI18n } from '../game/i18nContext';
import type { ProgressionData } from '../game/types';
import { BossEmblemIcon } from './GameIcons';

interface StageSelectModalProps {
  progression: ProgressionData;
  onSelectStage: (stage: number) => void;
  onStartBossRush: () => void;
  onClose: () => void;
}

export function StageSelectModal({
  progression,
  onSelectStage,
  onStartBossRush,
  onClose,
}: StageSelectModalProps) {
  const { t } = useI18n();
  const displayCount = Math.max(
    15,
    Math.ceil(progression.unlockedMaxStage / 5) * 5,
  );
  const stages = Array.from({ length: displayCount }, (_, i) => i + 1);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060A14]/88 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stage-select-heading"
    >
      <div className="w-full max-w-xl rounded-xl border border-[#1E3156] bg-[#0B1221] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-[#182745] px-6 py-4">
          <div>
            <h2
              id="stage-select-heading"
              className="font-display text-2xl font-bold tracking-wide text-slate-50"
            >
              {t.stageSelect}
            </h2>
            <p className="text-xs text-slate-400">
              {t.stageSelectDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800/80 hover:text-slate-100 cursor-pointer"
            aria-label={t.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto px-6 py-5 space-y-5">
          {/* Boss Rush card */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg border border-[#2A1D33] bg-[#140E1C] px-4 py-3.5">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <BossEmblemIcon />
                <span className="font-display text-xl font-bold tracking-wide text-slate-50">
                  {t.bossRush}
                </span>
              </div>
              {progression.bossRushUnlocked ? (
                <p className="text-xs text-slate-400">
                  {t.escalatingBosses}
                  {progression.bossRushBestScore > 0 ? (
                    <>
                      {` · ${t.best} `}
                      <span className="font-mono-nums text-[#FDE68A]">
                        {progression.bossRushBestScore.toLocaleString()}
                      </span>
                      {` · ${t.wave} `}
                      <span className="font-mono-nums text-[#22D3EE]">
                        {progression.bossRushBestWave}
                      </span>
                    </>
                  ) : null}
                </p>
              ) : (
                <p className="text-xs text-slate-400">
                  {t.reachStage5Desc}
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={!progression.bossRushUnlocked}
              onClick={onStartBossRush}
              className={`min-h-[42px] rounded-lg px-4 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 ${
                progression.bossRushUnlocked
                  ? 'bg-[#FF4D6D] text-white hover:bg-[#ff365b] cursor-pointer'
                  : 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
              }`}
            >
              {progression.bossRushUnlocked ? (
                <span>{t.playBossRush}</span>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  <span>{t.locked}</span>
                </>
              )}
            </button>
          </div>

          {/* Endless Stage grid */}
          <div className="grid grid-cols-5 gap-2.5">
            {stages.map((num) => {
              const unlocked = num <= progression.unlockedMaxStage;
              const boss = isBossStage(num);
              return (
                <button
                  key={num}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => onSelectStage(num)}
                  className={`relative flex min-h-[54px] flex-col items-center justify-center rounded-lg border text-sm font-mono-nums font-bold transition-colors ${
                    unlocked
                      ? boss
                        ? 'border-[#FF4D6D]/55 bg-[#22101A] text-[#FF94A8] hover:border-[#FF4D6D] hover:bg-[#2e1522] cursor-pointer'
                        : 'border-[#243963] bg-[#0F1B33] text-slate-100 hover:border-[#22D3EE] hover:bg-[#162747] cursor-pointer'
                      : 'border-[#13203A] bg-[#070D1A] text-slate-600 cursor-not-allowed'
                  }`}
                  aria-label={
                    unlocked
                      ? boss
                        ? `${t.stage} ${num} ${t.boss}`
                        : `${t.stage} ${num}`
                      : `${t.stage} ${num} ${t.locked}`
                  }
                >
                  {unlocked ? (
                    <>
                      <span>{num}</span>
                      {boss && (
                        <span className="text-[10px] font-sans font-semibold text-[#FF4D6D]">
                          {t.boss}
                        </span>
                      )}
                    </>
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[#182745] px-6 py-3.5">
          <span className="text-xs text-slate-400">
            {t.unlockedUpTo}{' '}
            <span className="font-mono-nums font-semibold text-[#22D3EE]">
              {progression.unlockedMaxStage}
            </span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg border border-[#243963] bg-[#13203A] px-5 py-2 text-sm font-semibold text-slate-100 transition-colors hover:border-[#22D3EE]/60 cursor-pointer"
          >
            {t.done}
          </button>
        </div>
      </div>
    </div>
  );
}
