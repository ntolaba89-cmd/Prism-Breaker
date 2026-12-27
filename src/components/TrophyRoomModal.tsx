import { useState } from 'react';
import { Award, Check, Coins, Lock, Sparkles, Trophy, X } from 'lucide-react';
import {
  ACHIEVEMENT_LIST,
  PADDLE_DECAL_LIST,
  SKINS,
} from '../game/catalog';
import { ACHIEVEMENT_I18N, DECAL_I18N } from '../game/i18n';
import { useI18n } from '../game/i18nContext';
import { getAchievementProgress } from '../game/storage';
import type {
  AchievementId,
  PaddleDecalId,
  ProgressionData,
} from '../game/types';

interface TrophyRoomModalProps {
  progression: ProgressionData;
  onClaimAchievement: (id: AchievementId) => void;
  onSelectDecal: (id: PaddleDecalId) => void;
  onClose: () => void;
}

function PaddleDecalPreview({
  decalId,
  stroke,
  core,
  cap,
}: {
  decalId: PaddleDecalId;
  stroke: string;
  core: string;
  cap: string;
}) {
  return (
    <svg
      viewBox="0 0 128 24"
      className="h-6 w-32 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <rect
        x="2"
        y="4"
        width="124"
        height="16"
        rx="8"
        fill="#0F1E38"
        stroke={stroke}
        strokeWidth="2.2"
      />
      <rect x="31" y="9.5" width="66" height="5" rx="2.5" fill={core} />
      <rect x="7" y="8.5" width="10" height="7" rx="2" fill={cap} />
      <rect x="111" y="8.5" width="10" height="7" rx="2" fill={cap} />

      {decalId === 'chevrons' && (
        <g stroke="#FBBF24" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M29 6 L35 12 L29 18" />
          <path d="M18 6 L24 12 L18 18" />
          <path d="M99 6 L93 12 L99 18" />
          <path d="M110 6 L104 12 L110 18" />
        </g>
      )}
      {decalId === 'twinFangs' && (
        <g fill="#FF4D6D">
          <polygon points="28,6 46,6 37,18" />
          <polygon points="100,6 82,6 91,18" />
        </g>
      )}
      {decalId === 'solarCrest' && (
        <g>
          <polygon points="64,4 73,12 64,20 55,12" fill="#FDE68A" stroke="#FB923C" strokeWidth="1.6" />
          <line x1="28" y1="12" x2="49" y2="12" stroke="#FB923C" strokeWidth="1.8" />
          <line x1="79" y1="12" x2="100" y2="12" stroke="#FB923C" strokeWidth="1.8" />
        </g>
      )}
      {decalId === 'prismCore' && (
        <g stroke="#DDD6FE" strokeWidth="1.4">
          <polygon points="46,6.5 52,12 46,17.5 40,12" fill="#22D3EE" />
          <polygon points="64,6.5 70,12 64,17.5 58,12" fill="#C4B5FD" />
          <polygon points="82,6.5 88,12 82,17.5 76,12" fill="#22D3EE" />
        </g>
      )}
      {decalId === 'pulseWave' && (
        <path
          d="M22 12 Q32 6 42 12 T62 12 T82 12 T106 12"
          fill="none"
          stroke="#22D3EE"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      )}
      {decalId === 'starlightWing' && (
        <g stroke="#6EE7B7" strokeWidth="1.8" fill="none" strokeLinecap="round">
          <line x1="52" y1="12" x2="22" y2="7" />
          <line x1="48" y1="14.5" x2="27" y2="18" />
          <line x1="76" y1="12" x2="106" y2="7" />
          <line x1="80" y1="14.5" x2="101" y2="18" />
          <circle cx="64" cy="12" r="3" fill={core} stroke="none" />
        </g>
      )}
    </svg>
  );
}

export function TrophyRoomModal({
  progression,
  onClaimAchievement,
  onSelectDecal,
  onClose,
}: TrophyRoomModalProps) {
  const { locale, t } = useI18n();
  const [tab, setTab] = useState<'trophies' | 'decals'>('trophies');
  const activeSkin = SKINS[progression.equippedSkin] ?? SKINS.prismCyan;

  const claimedCount = progression.claimedAchievements.length;
  const readyCount = ACHIEVEMENT_LIST.filter(
    (ach) =>
      !progression.claimedAchievements.includes(ach.id) &&
      getAchievementProgress(progression, ach.id) >= ach.target,
  ).length;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060A14]/88 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trophy-room-heading"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-3xl flex-col rounded-xl border border-[#FBBF24]/40 bg-[#0B1221] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#182745] px-6 py-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#FDE68A]">
              <Trophy className="h-3.5 w-3.5 text-[#FBBF24]" />
              <span className="font-mono-nums">
                {claimedCount}/{ACHIEVEMENT_LIST.length} {t.trophiesClaimed}
              </span>
              {readyCount > 0 && (
                <>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span className="text-[#34D399]">
                    {readyCount} {t.readyToClaim}
                  </span>
                </>
              )}
            </div>
            <h2
              id="trophy-room-heading"
              className="mt-1 font-display text-3xl sm:text-4xl font-extrabold tracking-wide text-slate-50"
            >
              {t.trophyRoom}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">{t.trophyDesc}</p>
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

        {/* Tab strip */}
        <div className="flex items-center justify-between gap-4 border-b border-[#182745] bg-[#080F1E] px-6">
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => setTab('trophies')}
              className={`flex min-h-[44px] items-center gap-2 border-b-2 px-4 text-sm font-semibold transition-colors cursor-pointer ${
                tab === 'trophies'
                  ? 'border-[#FBBF24] text-[#FDE68A]'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Award className="h-4 w-4" />
              <span>{t.achievements}</span>
              {readyCount > 0 && (
                <span className="font-mono-nums text-xs text-[#34D399]">
                  ({readyCount})
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab('decals')}
              className={`flex min-h-[44px] items-center gap-2 border-b-2 px-4 text-sm font-semibold transition-colors cursor-pointer ${
                tab === 'decals'
                  ? 'border-[#22D3EE] text-[#8CF0FF]'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              <span>
                {t.paddleDecals} ({progression.unlockedDecals.length}/
                {PADDLE_DECAL_LIST.length})
              </span>
            </button>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-[#FDE68A]">
            <Coins className="h-3.5 w-3.5 text-[#FBBF24]" />
            <span className="font-mono-nums">{progression.coins}</span>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {tab === 'trophies' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ACHIEVEMENT_LIST.map((ach) => {
                const copy = ACHIEVEMENT_I18N[locale][ach.id];
                const decalCopy = DECAL_I18N[locale][ach.decalReward];
                const current = getAchievementProgress(progression, ach.id);
                const clamped = Math.min(ach.target, current);
                const pct = Math.min(100, (clamped / ach.target) * 100);
                const claimed = progression.claimedAchievements.includes(ach.id);
                const unlocked = current >= ach.target;

                return (
                  <div
                    key={ach.id}
                    className="flex flex-col rounded-xl border bg-[#080F1E] p-4"
                    style={{
                      borderTopWidth: '3px',
                      borderTopColor: ach.accent,
                      borderRightColor: claimed
                        ? 'rgba(52, 211, 153, 0.35)'
                        : unlocked
                          ? '#FBBF24'
                          : '#1E3156',
                      borderBottomColor: claimed
                        ? 'rgba(52, 211, 153, 0.35)'
                        : unlocked
                          ? '#FBBF24'
                          : '#1E3156',
                      borderLeftColor: claimed
                        ? 'rgba(52, 211, 153, 0.35)'
                        : unlocked
                          ? '#FBBF24'
                          : '#1E3156',
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3
                          className="font-display text-xl font-bold tracking-wide"
                          style={{ color: ach.accent }}
                        >
                          {copy.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-300">
                          {copy.description}
                        </p>
                      </div>
                      {claimed ? (
                        <Check className="h-5 w-5 shrink-0 text-[#34D399]" />
                      ) : unlocked ? (
                        <Trophy className="h-5 w-5 shrink-0 text-[#FBBF24]" />
                      ) : (
                        <Lock className="h-4 w-4 shrink-0 text-slate-500" />
                      )}
                    </div>

                    {/* Progress bar */}
                    <div className="mt-3 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono-nums">
                        <span className="text-slate-400">
                          {clamped.toLocaleString()} / {ach.target.toLocaleString()}{' '}
                          {copy.unitLabel}
                        </span>
                        <span className="font-semibold text-slate-200">
                          {Math.floor(pct)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#182745]">
                        <div
                          className="h-full transition-[width] duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: claimed ? '#34D399' : ach.accent,
                          }}
                        />
                      </div>
                    </div>

                    {/* Rewards preview */}
                    <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-[#070D1A] px-3 py-2">
                      <div className="flex items-center gap-2 text-xs text-slate-300">
                        <Coins className="h-3.5 w-3.5 text-[#FBBF24]" />
                        <span className="font-mono-nums font-bold text-[#FDE68A]">
                          +{ach.coinReward}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span style={{ color: ach.accent }}>
                          {decalCopy.name}
                        </span>
                      </div>
                      {claimed ? (
                        <span className="text-xs font-semibold text-[#34D399]">
                          {t.claimed}
                        </span>
                      ) : unlocked ? (
                        <button
                          type="button"
                          onClick={() => onClaimAchievement(ach.id)}
                          className="min-h-[34px] rounded-md bg-[#FBBF24] px-3 text-xs font-bold text-[#060A14] transition-colors hover:bg-[#FDE68A] cursor-pointer whitespace-nowrap"
                        >
                          {t.claim}
                        </button>
                      ) : (
                        <span className="text-[11px] font-medium text-slate-500">
                          {t.inProgress}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {PADDLE_DECAL_LIST.map((decal) => {
                const copy = DECAL_I18N[locale][decal.id];
                const unlocked =
                  decal.id === 'none' ||
                  progression.unlockedDecals.includes(decal.id);
                const equipped = progression.equippedDecal === decal.id;
                return (
                  <button
                    key={decal.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onSelectDecal(decal.id)}
                    className={`flex flex-col items-start gap-3 rounded-xl border bg-[#080F1E] p-4 text-left transition-colors ${
                      unlocked
                        ? 'cursor-pointer hover:bg-[#0D172B]'
                        : 'cursor-not-allowed opacity-60'
                    }`}
                    style={{
                      borderTopWidth: '3px',
                      borderTopColor: decal.accent,
                      borderRightColor: equipped ? '#22D3EE' : '#1E3156',
                      borderBottomColor: equipped ? '#22D3EE' : '#1E3156',
                      borderLeftColor: equipped ? '#22D3EE' : '#1E3156',
                    }}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className="font-display text-lg font-bold tracking-wide"
                        style={{ color: decal.accent }}
                      >
                        {copy.name}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          equipped
                            ? 'text-[#22D3EE]'
                            : unlocked
                              ? 'text-slate-400'
                              : 'text-slate-500'
                        }`}
                      >
                        {equipped ? t.equipped : unlocked ? t.equip : t.locked}
                      </span>
                    </div>

                    <div className="flex w-full items-center justify-center rounded-lg bg-[#060A14] py-3">
                      <PaddleDecalPreview
                        decalId={decal.id}
                        stroke={activeSkin.paddleStroke}
                        core={activeSkin.paddleCore}
                        cap={activeSkin.paddleCap}
                      />
                    </div>

                    <span className="text-[11px] text-slate-400">
                      {unlocked ? t.readyToEquip : copy.unlockHint}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#182745] px-6 py-4">
          <div className="text-xs text-slate-400 font-mono-nums">
            {t.lifetime}: {progression.totalBricksBroken.toLocaleString()}{' '}
            {t.bricks.toLowerCase()} · {progression.totalBossesDefeated}{' '}
            {t.bosses.toLowerCase()} · x{progression.maxMultiplierEver} {t.peak}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-lg bg-[#22D3EE] px-6 py-2 text-sm font-bold text-[#060A14] transition-colors hover:bg-[#67e8f9] cursor-pointer whitespace-nowrap"
          >
            {t.done}
          </button>
        </div>
      </div>
    </div>
  );
}
