import { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { getTodayDateKey } from '../game/daily';
import { useI18n } from '../game/i18nContext';
import { filterLeaderboardByMode } from '../game/storage';
import type { LeaderboardEntry, RunMode } from '../game/types';
import { TrophyIcon } from './GameIcons';

interface LeaderboardModalProps {
  entries: LeaderboardEntry[];
  initialTab?: RunMode;
  highlightId?: string | null;
  onClose: () => void;
  onClear: () => void;
}

function formatDateShort(iso: string, locale: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
}

export function LeaderboardModal({
  entries,
  initialTab = 'endless',
  highlightId,
  onClose,
  onClear,
}: LeaderboardModalProps) {
  const { locale, t } = useI18n();
  const [tab, setTab] = useState<RunMode>(initialTab);
  const [dailyScope, setDailyScope] = useState<'today' | 'all'>('today');
  const [confirmClear, setConfirmClear] = useState(false);

  const todayKey = getTodayDateKey();
  const visibleEntries = filterLeaderboardByMode(
    entries,
    tab,
    tab === 'daily' && dailyScope === 'today' ? todayKey : undefined,
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060A14]/88 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-heading"
    >
      <div className="w-full max-w-xl rounded-xl border border-[#1E3156] bg-[#0B1221] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#182745] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <TrophyIcon />
            <h2
              id="leaderboard-heading"
              className="font-display text-2xl font-bold tracking-wide text-slate-50"
            >
              {t.localHighScores}
            </h2>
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

        {/* Mode Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#182745] px-6 py-2.5">
          <div className="inline-flex rounded-lg bg-[#060A14] p-1 border border-[#182745]">
            <button
              type="button"
              onClick={() => setTab('endless')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'endless'
                  ? 'bg-[#13203A] text-[#22D3EE]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.endless}
            </button>
            <button
              type="button"
              onClick={() => setTab('daily')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'daily'
                  ? 'bg-[#0F2922] text-[#34D399]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.dailyRun}
            </button>
            <button
              type="button"
              onClick={() => setTab('bossRush')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'bossRush'
                  ? 'bg-[#28121E] text-[#FF94A8]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.bossRush}
            </button>
          </div>

          {tab === 'daily' && (
            <div className="inline-flex rounded-lg bg-[#060A14] p-0.5 border border-[#182745] text-[11px]">
              <button
                type="button"
                onClick={() => setDailyScope('today')}
                className={`rounded-md px-2.5 py-1 font-semibold transition-colors cursor-pointer ${
                  dailyScope === 'today'
                    ? 'bg-[#13203A] text-[#34D399]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.today}
              </button>
              <button
                type="button"
                onClick={() => setDailyScope('all')}
                className={`rounded-md px-2.5 py-1 font-semibold transition-colors cursor-pointer ${
                  dailyScope === 'all'
                    ? 'bg-[#13203A] text-[#FDE68A]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.allDays}
              </button>
            </div>
          )}
        </div>

        {/* Table body */}
        <div className="max-h-[55vh] overflow-y-auto px-6 py-4">
          {visibleEntries.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-base font-medium text-slate-300">
                {t.noScoresYet}
              </p>
              <p className="mt-1.5 text-sm text-slate-500">
                {t.claimTopSpot}
              </p>
            </div>
          ) : (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#182745] text-xs font-medium text-slate-400">
                  <th className="py-2 pr-3 font-medium w-12">{t.rank}</th>
                  <th className="py-2 pr-3 font-medium">{t.player}</th>
                  <th className="py-2 pr-3 font-medium text-right">{t.score}</th>
                  <th className="py-2 pr-3 font-medium text-right">
                    {tab === 'bossRush' ? t.wave : t.stage}
                  </th>
                  <th className="py-2 pr-3 font-medium text-right hidden sm:table-cell">
                    {t.combo}
                  </th>
                  <th className="py-2 font-medium text-right hidden sm:table-cell">
                    {t.date}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#13203A] text-sm">
                {visibleEntries.map((entry, idx) => {
                  const isHighlighted = entry.id === highlightId;
                  const rankColor =
                    idx === 0
                      ? 'text-[#FBBF24]'
                      : idx === 1
                        ? 'text-[#22D3EE]'
                        : idx === 2
                          ? 'text-[#FF94A8]'
                          : 'text-slate-400';

                  return (
                    <tr
                      key={entry.id}
                      className={
                        isHighlighted
                          ? 'bg-[#22D3EE]/10 text-slate-50'
                          : 'text-slate-200'
                      }
                    >
                      <td className={`py-3 pr-3 font-mono-nums font-bold ${rankColor}`}>
                        {idx + 1}
                      </td>
                      <td className="py-3 pr-3 font-medium tracking-wide max-w-[140px] truncate">
                        {entry.name}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono-nums font-bold text-[#FDE68A]">
                        {entry.score.toLocaleString()}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono-nums text-slate-300">
                        {entry.stage}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono-nums text-[#22D3EE] hidden sm:table-cell">
                        x{Math.min(8, 1 + Math.floor(entry.maxCombo / 4))}
                      </td>
                      <td className="py-3 text-right text-xs text-slate-500 hidden sm:table-cell">
                        {formatDateShort(entry.achievedAt, locale)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between gap-4 border-t border-[#182745] px-6 py-3.5">
          {entries.length > 0 ? (
            confirmClear ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#FF94A8]">{t.clearAllPrompt}</span>
                <button
                  type="button"
                  onClick={() => {
                    onClear();
                    setConfirmClear(false);
                  }}
                  className="rounded-md bg-[#FF4D6D] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#ff365b] cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t.confirm}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t.cancel}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:bg-slate-800/70 hover:text-[#FF94A8] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t.clearScores}
              </button>
            )
          ) : (
            <span className="text-xs text-slate-500">{t.top10PerMode}</span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg border border-[#243963] bg-[#13203A] px-5 py-2 text-sm font-semibold text-slate-100 transition-colors hover:border-[#22D3EE]/60 hover:bg-[#192b4f] cursor-pointer whitespace-nowrap shrink-0"
          >
            {t.done}
          </button>
        </div>
      </div>
    </div>
  );
}
