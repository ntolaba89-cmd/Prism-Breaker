import {
  PALETTE,
  type DailyChallenge,
  type DailyModifierDef,
  type DailyModifierId,
} from './types';

export const DAILY_BOSS_INTERVAL = 3;
export const DAILY_BOSS_BONUS_POINTS = 2500;

export const DAILY_MODIFIERS: Record<DailyModifierId, DailyModifierDef> = {
  velocityRush: {
    id: 'velocityRush',
    name: 'Velocity Rush',
    description: 'Balls move 22% faster with higher impact pace.',
    accent: PALETTE.coral,
    scoreBonusPct: 15,
    kind: 'challenge',
  },
  narrowEdge: {
    id: 'narrowEdge',
    name: 'Precision Edge',
    description: 'Paddle width is 22% narrower for tight rebounds.',
    accent: '#FB7185',
    scoreBonusPct: 20,
    kind: 'challenge',
  },
  glassCannon: {
    id: 'glassCannon',
    name: 'Glass Cannon',
    description: 'Start with 2 lives, but hits deal +1 bonus damage.',
    accent: '#FB923C',
    scoreBonusPct: 25,
    kind: 'challenge',
  },
  ironWall: {
    id: 'ironWall',
    name: 'Ironclad Grid',
    description: 'Armored and gold bricks gain +1 HP; bosses have +20% HP.',
    accent: '#94A3B8',
    scoreBonusPct: 25,
    kind: 'challenge',
  },
  prismStorm: {
    id: 'prismStorm',
    name: 'Prism Storm',
    description: 'Extra Prism Splitter bricks and higher capsule drops.',
    accent: PALETTE.prismBright,
    scoreBonusPct: 10,
    kind: 'boon',
  },
  solarFever: {
    id: 'solarFever',
    name: 'Solar Surge',
    description: 'Fever meter charges 50% faster during combos.',
    accent: PALETTE.goldBright,
    scoreBonusPct: 10,
    kind: 'boon',
  },
  twinStart: {
    id: 'twinStart',
    name: 'Twin Volley',
    description: 'Begin every stage with two balls ready on the paddle.',
    accent: PALETTE.cyanBright,
    scoreBonusPct: 10,
    kind: 'boon',
  },
  magnetField: {
    id: 'magnetField',
    name: 'Gravity Pull',
    description: 'Falling power-up capsules drift toward your paddle.',
    accent: '#A5B4FC',
    scoreBonusPct: 10,
    kind: 'boon',
  },
  overclocked: {
    id: 'overclocked',
    name: 'Overclocked Start',
    description: 'Begin the run with 1 rank of Overclocked Core.',
    accent: PALETTE.gold,
    scoreBonusPct: 5,
    kind: 'boon',
  },
  arcSurge: {
    id: 'arcSurge',
    name: 'Arc Surge',
    description: 'Begin the run with 1 rank of Arc Capacitor lightning.',
    accent: '#34D399',
    scoreBonusPct: 10,
    kind: 'boon',
  },
};

export const DAILY_MODIFIER_LIST: DailyModifierDef[] = Object.values(DAILY_MODIFIERS);

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() - 1);
  return getTodayDateKey(dt);
}

export function formatDailyLabel(dateKey: string, locale = 'es'): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  if (Number.isNaN(dt.getTime())) return dateKey;
  return dt.toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getTimeUntilNextDaily(now = new Date()): string {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0,
  );
  const diffMs = Math.max(0, nextMidnight.getTime() - now.getTime());
  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${String(minutes).padStart(2, '0')}m`;
}

export function getDailyChallenge(dateKey = getTodayDateKey()): DailyChallenge {
  const seed = hashDateKey(`prism-daily-${dateKey}`);
  const rng = mulberry32(seed);

  const challenges = DAILY_MODIFIER_LIST.filter((m) => m.kind === 'challenge');
  const boons = DAILY_MODIFIER_LIST.filter((m) => m.kind === 'boon');

  const pickOne = <T,>(arr: T[]): T => {
    const idx = Math.floor(rng() * arr.length);
    return arr.splice(idx, 1)[0];
  };

  // Always pick 2 distinct challenge modifiers + 1 distinct boon modifier
  // (or 1 challenge + 2 boons ~35% of days for variety)
  const challengeCount = rng() < 0.35 ? 1 : 2;
  const modifiers: DailyModifierId[] = [];
  for (let i = 0; i < challengeCount; i++) {
    modifiers.push(pickOne(challenges).id);
  }
  while (modifiers.length < 3) {
    modifiers.push(pickOne(boons).id);
  }

  const totalPct = modifiers.reduce(
    (sum, id) => sum + DAILY_MODIFIERS[id].scoreBonusPct,
    0,
  );
  const scoreMultiplier = Number((1 + totalPct / 100).toFixed(2));

  // Deterministic pattern shuffle for today's 10 stage layouts
  const patternOrder = Array.from({ length: 10 }, (_, i) => i);
  for (let i = patternOrder.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [patternOrder[i], patternOrder[j]] = [patternOrder[j], patternOrder[i]];
  }

  return {
    dateKey,
    label: formatDailyLabel(dateKey),
    seed,
    modifiers,
    scoreMultiplier,
    bossEvery: DAILY_BOSS_INTERVAL,
    patternOrder,
  };
}

export function isDailyBossStage(stage: number): boolean {
  return stage > 0 && stage % DAILY_BOSS_INTERVAL === 0;
}
