import type {
  WeeklyChallengeInfo,
  WeeklyMutatorDef,
  WeeklyMutatorId,
} from './types';

export const WEEKLY_MUTATORS: Record<WeeklyMutatorId, WeeklyMutatorDef> = {
  glassBalls: {
    id: 'glassBalls',
    name: 'Glass Balls',
    description: 'Start with 2 lives instead of 3, but balls deal +1 bonus damage.',
    accent: '#FF94A8',
    coinBonusPct: 35,
  },
  doubleHazards: {
    id: 'doubleHazards',
    name: 'Double Hazard Drop Rate',
    description: 'Negative hazard capsules drop twice as often from bricks.',
    accent: '#FF4D6D',
    coinBonusPct: 40,
  },
  zeroGravity: {
    id: 'zeroGravity',
    name: 'Zero Gravity',
    description: 'Capsules and coins drift slowly; balls carry a floaty curve.',
    accent: '#A78BFA',
    coinBonusPct: 30,
  },
  armoredSurge: {
    id: 'armoredSurge',
    name: 'Armored Surge',
    description: 'Standard bricks take +1 extra hit on Endless stages.',
    accent: '#38BDF8',
    coinBonusPct: 35,
  },
};

const ALL_MUTATOR_IDS: WeeklyMutatorId[] = [
  'glassBalls',
  'doubleHazards',
  'zeroGravity',
  'armoredSurge',
];

function getIsoWeekData(now = new Date()): { year: number; week: number } {
  const utc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return { year: utc.getUTCFullYear(), week };
}

export function getCurrentWeekKey(now = new Date()): string {
  const { year, week } = getIsoWeekData(now);
  return `${year}-W${String(week).padStart(2, '0')}`;
}

export function getTimeUntilWeeklyReset(now = new Date()): string {
  const utc = new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      now.getUTCHours(),
      now.getUTCMinutes(),
      now.getUTCSeconds(),
    ),
  );
  const dayOfWeek = utc.getUTCDay() || 7; // Mon=1 .. Sun=7
  const daysToNextMonday = 8 - dayOfWeek;
  const nextMonday = new Date(
    Date.UTC(
      utc.getUTCFullYear(),
      utc.getUTCMonth(),
      utc.getUTCDate() + daysToNextMonday,
      0,
      0,
      0,
    ),
  );
  const diffMs = Math.max(0, nextMonday.getTime() - now.getTime());
  const days = Math.floor(diffMs / 86400000);
  const hours = Math.floor((diffMs % 86400000) / 3600000);
  const minutes = Math.floor((diffMs % 3600000) / 60000);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function getWeeklyMutatorMultiplier(ids: WeeklyMutatorId[]): number {
  const unique = Array.from(new Set(ids));
  const bonusPct = unique.reduce(
    (sum, id) => sum + (WEEKLY_MUTATORS[id]?.coinBonusPct ?? 0),
    0,
  );
  return Number((1 + bonusPct / 100).toFixed(2));
}

export function getActiveWeeklyMutators(now = new Date()): WeeklyChallengeInfo {
  const { year, week } = getIsoWeekData(now);
  const weekKey = getCurrentWeekKey(now);
  const shift = (year * 53 + week) % ALL_MUTATOR_IDS.length;
  const rotated = ALL_MUTATOR_IDS.map(
    (_, idx) => ALL_MUTATOR_IDS[(idx + shift) % ALL_MUTATOR_IDS.length],
  );
  return {
    weekKey,
    label: `Week ${String(week).padStart(2, '0')} · ${year}`,
    mutators: rotated,
  };
}
