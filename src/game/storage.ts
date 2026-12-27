import { MAX_EQUIPPED_POWERS } from './catalog';
import { getYesterdayDateKey } from './daily';
import type {
  AchievementId,
  ActivePowerId,
  LeaderboardEntry,
  MedalId,
  PaddleDecalId,
  ProgressionData,
  RunMode,
  SettingsData,
  SkinId,
} from './types';

const LEADERBOARD_KEY = 'prism_breaker_leaderboard_v1';
const SETTINGS_KEY = 'prism_breaker_settings_v1';
const MUTE_KEY = 'prism_breaker_muted_v1';
const MUSIC_MUTE_KEY = 'prism_breaker_music_muted_v1';
const SCANLINES_KEY = 'prism_breaker_scanlines_v1';
const PROGRESSION_KEY = 'prism_breaker_progression_v1';
export const MAX_LEADERBOARD_ENTRIES = 10;

function isValidEntry(value: unknown): value is LeaderboardEntry {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    typeof v.name === 'string' &&
    typeof v.score === 'number' &&
    Number.isFinite(v.score) &&
    typeof v.stage === 'number' &&
    Number.isFinite(v.stage) &&
    typeof v.maxCombo === 'number' &&
    Number.isFinite(v.maxCombo) &&
    typeof v.achievedAt === 'string'
  );
}

function normalizeRunMode(mode: unknown): RunMode {
  if (mode === 'bossRush') return 'bossRush';
  if (mode === 'daily') return 'daily';
  return 'endless';
}

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = window.localStorage.getItem(LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidEntry)
      .map((entry) => ({
        ...entry,
        mode: normalizeRunMode(entry.mode),
        dateKey: typeof entry.dateKey === 'string' ? entry.dateKey : undefined,
      }))
      .sort((a, b) => b.score - a.score || b.stage - a.stage);
  } catch {
    return [];
  }
}

export function filterLeaderboardByMode(
  entries: LeaderboardEntry[],
  mode: RunMode,
  dateKey?: string,
): LeaderboardEntry[] {
  return entries
    .filter((e) => {
      if ((e.mode ?? 'endless') !== mode) return false;
      if (mode === 'daily' && dateKey) {
        return e.dateKey === dateKey;
      }
      return true;
    })
    .sort((a, b) => b.score - a.score || b.stage - a.stage)
    .slice(0, MAX_LEADERBOARD_ENTRIES);
}

export function saveLeaderboard(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  const endless = filterLeaderboardByMode(entries, 'endless');
  const bossRush = filterLeaderboardByMode(entries, 'bossRush');
  const daily = filterLeaderboardByMode(entries, 'daily');
  const merged = [...endless, ...bossRush, ...daily].sort(
    (a, b) => b.score - a.score || b.stage - a.stage,
  );
  try {
    window.localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage errors
  }
  return merged;
}

export function qualifiesForLeaderboard(
  score: number,
  entries: LeaderboardEntry[],
  mode: RunMode = 'endless',
  dateKey?: string,
): boolean {
  if (score <= 0) return false;
  const scoped = filterLeaderboardByMode(entries, mode, dateKey);
  if (scoped.length < MAX_LEADERBOARD_ENTRIES) return true;
  const lowest = scoped[scoped.length - 1];
  return score > lowest.score;
}

export function addLeaderboardEntry(
  name: string,
  score: number,
  stage: number,
  maxCombo: number,
  mode: RunMode = 'endless',
  dateKey?: string,
): { entries: LeaderboardEntry[]; newEntry: LeaderboardEntry } {
  const cleanName = name.trim().replace(/\s+/g, ' ').slice(0, 12) || 'ACE';
  const newEntry: LeaderboardEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: cleanName.toUpperCase(),
    score: Math.floor(score),
    stage: Math.max(1, Math.floor(stage)),
    maxCombo: Math.max(1, Math.floor(maxCombo)),
    achievedAt: new Date().toISOString(),
    mode,
    ...(dateKey ? { dateKey } : {}),
  };
  const current = loadLeaderboard();
  const entries = saveLeaderboard([...current, newEntry]);
  return { entries, newEntry };
}

export function clearLeaderboard(): void {
  try {
    window.localStorage.removeItem(LEADERBOARD_KEY);
  } catch {
    // Ignore storage errors
  }
}

export const DEFAULT_SETTINGS: SettingsData = {
  sfxVolume: 0.85,
  musicVolume: 0.72,
  shakeIntensity: 0.85,
  colorblindMode: false,
  scanlines: false,
  muted: false,
  musicMuted: false,
};

function clamp01(v: unknown, fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(0, Math.min(1, v));
}

export function loadSettings(): SettingsData {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SettingsData>;
      return {
        sfxVolume: clamp01(parsed.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
        musicVolume: clamp01(parsed.musicVolume, DEFAULT_SETTINGS.musicVolume),
        shakeIntensity: clamp01(
          parsed.shakeIntensity,
          DEFAULT_SETTINGS.shakeIntensity,
        ),
        colorblindMode: Boolean(parsed.colorblindMode),
        scanlines: Boolean(parsed.scanlines),
        muted: Boolean(parsed.muted),
        musicMuted: Boolean(parsed.musicMuted),
      };
    }
    // Migrate legacy individual flags if present
    return {
      ...DEFAULT_SETTINGS,
      muted: window.localStorage.getItem(MUTE_KEY) === '1',
      musicMuted: window.localStorage.getItem(MUSIC_MUTE_KEY) === '1',
      scanlines: window.localStorage.getItem(SCANLINES_KEY) === '1',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: SettingsData): SettingsData {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
  return settings;
}

const VALID_SKINS = new Set<SkinId>([
  'prismCyan',
  'solarFlare',
  'crimsonPulse',
  'ultraviolet',
  'glacierVector',
  'neonDusk',
]);

const VALID_POWERS = new Set<ActivePowerId>([
  'cometVolley',
  'aegisDome',
  'prismBolt',
  'chronoFreeze',
  'singularity',
  'solarBarrage',
]);

const VALID_DECALS = new Set<PaddleDecalId>([
  'none',
  'chevrons',
  'twinFangs',
  'solarCrest',
  'prismCore',
  'pulseWave',
  'starlightWing',
]);

const VALID_ACHIEVEMENTS = new Set<AchievementId>([
  'brickBreaker10k',
  'bossSurvivor10',
  'comboX16',
  'prismArchitect',
  'feverAddict',
  'coinHoarder',
]);

const DEFAULT_PROGRESSION: ProgressionData = {
  unlockedMaxStage: 1,
  bossRushUnlocked: false,
  bossRushBestScore: 0,
  bossRushBestWave: 0,
  unlockedMedals: [],
  equippedSkin: 'prismCyan',
  totalBossesDefeated: 0,
  bestScoreEver: 0,
  dailyStreak: 0,
  dailyBestScore: 0,
  dailyCompletedCount: 0,
  lastDailyDate: null,
  dailyBonusClaimedDate: null,
  coins: 0,
  unlockedSkins: ['prismCyan'],
  unlockedPowers: [],
  equippedPowers: [],
  totalBricksBroken: 0,
  totalPrismSplits: 0,
  totalFeverTriggers: 0,
  totalCoinsEarned: 0,
  maxMultiplierEver: 1,
  claimedAchievements: [],
  unlockedDecals: ['none'],
  equippedDecal: 'none',
  dailyAdCoinDate: null,
  dailyAdCoinsClaimed: 0,
};

export function loadProgression(): ProgressionData {
  try {
    const raw = window.localStorage.getItem(PROGRESSION_KEY);
    if (!raw) return { ...DEFAULT_PROGRESSION };
    const parsed = JSON.parse(raw) as Partial<ProgressionData>;
    const medals = Array.isArray(parsed.unlockedMedals)
      ? (parsed.unlockedMedals.filter((m) => typeof m === 'string') as MedalId[])
      : [];
    const unlockedSkinsRaw = Array.isArray(parsed.unlockedSkins)
      ? parsed.unlockedSkins.filter(
          (s): s is SkinId =>
            typeof s === 'string' && VALID_SKINS.has(s as SkinId),
        )
      : [];
    const unlockedSkins: SkinId[] = Array.from(
      new Set<SkinId>(['prismCyan', ...unlockedSkinsRaw]),
    );
    const skinCandidate =
      typeof parsed.equippedSkin === 'string' &&
      VALID_SKINS.has(parsed.equippedSkin as SkinId)
        ? (parsed.equippedSkin as SkinId)
        : 'prismCyan';
    const skin: SkinId = unlockedSkins.includes(skinCandidate)
      ? skinCandidate
      : 'prismCyan';
    const unlockedPowers = Array.isArray(parsed.unlockedPowers)
      ? Array.from(
          new Set(
            parsed.unlockedPowers.filter(
              (p): p is ActivePowerId =>
                typeof p === 'string' && VALID_POWERS.has(p as ActivePowerId),
            ),
          ),
        )
      : [];
    const unlockedSet = new Set(unlockedPowers);
    const equippedPowers = Array.isArray(parsed.equippedPowers)
      ? Array.from(
          new Set(
            parsed.equippedPowers.filter(
              (p): p is ActivePowerId =>
                typeof p === 'string' && unlockedSet.has(p as ActivePowerId),
            ),
          ),
        ).slice(0, MAX_EQUIPPED_POWERS)
      : [];
    return {
      unlockedMaxStage: Math.max(
        1,
        typeof parsed.unlockedMaxStage === 'number' &&
          Number.isFinite(parsed.unlockedMaxStage)
          ? Math.floor(parsed.unlockedMaxStage)
          : 1,
      ),
      bossRushUnlocked: Boolean(parsed.bossRushUnlocked),
      bossRushBestScore:
        typeof parsed.bossRushBestScore === 'number' &&
        Number.isFinite(parsed.bossRushBestScore)
          ? Math.floor(parsed.bossRushBestScore)
          : 0,
      bossRushBestWave:
        typeof parsed.bossRushBestWave === 'number' &&
        Number.isFinite(parsed.bossRushBestWave)
          ? Math.floor(parsed.bossRushBestWave)
          : 0,
      unlockedMedals: Array.from(new Set(medals)),
      equippedSkin: skin,
      totalBossesDefeated:
        typeof parsed.totalBossesDefeated === 'number' &&
        Number.isFinite(parsed.totalBossesDefeated)
          ? Math.floor(parsed.totalBossesDefeated)
          : 0,
      bestScoreEver:
        typeof parsed.bestScoreEver === 'number' &&
        Number.isFinite(parsed.bestScoreEver)
          ? Math.floor(parsed.bestScoreEver)
          : 0,
      dailyStreak:
        typeof parsed.dailyStreak === 'number' &&
        Number.isFinite(parsed.dailyStreak)
          ? Math.max(0, Math.floor(parsed.dailyStreak))
          : 0,
      dailyBestScore:
        typeof parsed.dailyBestScore === 'number' &&
        Number.isFinite(parsed.dailyBestScore)
          ? Math.max(0, Math.floor(parsed.dailyBestScore))
          : 0,
      dailyCompletedCount:
        typeof parsed.dailyCompletedCount === 'number' &&
        Number.isFinite(parsed.dailyCompletedCount)
          ? Math.max(0, Math.floor(parsed.dailyCompletedCount))
          : 0,
      lastDailyDate:
        typeof parsed.lastDailyDate === 'string' ? parsed.lastDailyDate : null,
      dailyBonusClaimedDate:
        typeof parsed.dailyBonusClaimedDate === 'string'
          ? parsed.dailyBonusClaimedDate
          : null,
      coins:
        typeof parsed.coins === 'number' && Number.isFinite(parsed.coins)
          ? Math.max(0, Math.floor(parsed.coins))
          : 0,
      unlockedSkins,
      unlockedPowers,
      equippedPowers,
      totalBricksBroken:
        typeof parsed.totalBricksBroken === 'number' &&
        Number.isFinite(parsed.totalBricksBroken)
          ? Math.max(0, Math.floor(parsed.totalBricksBroken))
          : 0,
      totalPrismSplits:
        typeof parsed.totalPrismSplits === 'number' &&
        Number.isFinite(parsed.totalPrismSplits)
          ? Math.max(0, Math.floor(parsed.totalPrismSplits))
          : 0,
      totalFeverTriggers:
        typeof parsed.totalFeverTriggers === 'number' &&
        Number.isFinite(parsed.totalFeverTriggers)
          ? Math.max(0, Math.floor(parsed.totalFeverTriggers))
          : 0,
      totalCoinsEarned:
        typeof parsed.totalCoinsEarned === 'number' &&
        Number.isFinite(parsed.totalCoinsEarned)
          ? Math.max(0, Math.floor(parsed.totalCoinsEarned))
          : Math.max(0, Math.floor(parsed.coins ?? 0)),
      maxMultiplierEver:
        typeof parsed.maxMultiplierEver === 'number' &&
        Number.isFinite(parsed.maxMultiplierEver)
          ? Math.max(1, Math.floor(parsed.maxMultiplierEver))
          : 1,
      claimedAchievements: Array.isArray(parsed.claimedAchievements)
        ? Array.from(
            new Set(
              parsed.claimedAchievements.filter(
                (a): a is AchievementId =>
                  typeof a === 'string' &&
                  VALID_ACHIEVEMENTS.has(a as AchievementId),
              ),
            ),
          )
        : [],
      unlockedDecals: Array.from(
        new Set<PaddleDecalId>([
          'none',
          ...(Array.isArray(parsed.unlockedDecals)
            ? parsed.unlockedDecals.filter(
                (d): d is PaddleDecalId =>
                  typeof d === 'string' && VALID_DECALS.has(d as PaddleDecalId),
              )
            : []),
        ]),
      ),
      equippedDecal: (() => {
        const decRaw =
          typeof parsed.equippedDecal === 'string' &&
          VALID_DECALS.has(parsed.equippedDecal as PaddleDecalId)
            ? (parsed.equippedDecal as PaddleDecalId)
            : 'none';
        const allowed = Array.isArray(parsed.unlockedDecals)
          ? parsed.unlockedDecals
          : [];
        return decRaw === 'none' || allowed.includes(decRaw) ? decRaw : 'none';
      })(),
      dailyAdCoinDate:
        typeof parsed.dailyAdCoinDate === 'string'
          ? parsed.dailyAdCoinDate
          : null,
      dailyAdCoinsClaimed:
        typeof parsed.dailyAdCoinsClaimed === 'number' &&
        Number.isFinite(parsed.dailyAdCoinsClaimed)
          ? Math.max(0, Math.floor(parsed.dailyAdCoinsClaimed))
          : 0,
    };
  } catch {
    return { ...DEFAULT_PROGRESSION };
  }
}

export function saveProgression(data: ProgressionData): ProgressionData {
  try {
    window.localStorage.setItem(PROGRESSION_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
  return data;
}

export function recordStageReached(stage: number): {
  data: ProgressionData;
  newlyUnlockedBossRush: boolean;
} {
  const cur = loadProgression();
  const prevUnlocked = cur.bossRushUnlocked;
  const nextMax = Math.max(cur.unlockedMaxStage, Math.floor(stage));
  const nextBossRush = cur.bossRushUnlocked || nextMax >= 5;
  const data = saveProgression({
    ...cur,
    unlockedMaxStage: nextMax,
    bossRushUnlocked: nextBossRush,
  });
  return { data, newlyUnlockedBossRush: !prevUnlocked && nextBossRush };
}

export function recordBossDefeated(stage: number): {
  data: ProgressionData;
  newlyUnlockedBossRush: boolean;
} {
  const cur = loadProgression();
  const prevUnlocked = cur.bossRushUnlocked;
  const data = saveProgression({
    ...cur,
    unlockedMaxStage: Math.max(cur.unlockedMaxStage, Math.floor(stage) + 1),
    bossRushUnlocked: true,
    totalBossesDefeated: cur.totalBossesDefeated + 1,
  });
  return { data, newlyUnlockedBossRush: !prevUnlocked };
}

export function recordBossRushResult(
  score: number,
  wave: number,
): ProgressionData {
  const cur = loadProgression();
  return saveProgression({
    ...cur,
    bossRushUnlocked: true,
    bossRushBestScore: Math.max(cur.bossRushBestScore, Math.floor(score)),
    bossRushBestWave: Math.max(cur.bossRushBestWave, Math.floor(wave)),
    bestScoreEver: Math.max(cur.bestScoreEver, Math.floor(score)),
  });
}

export function unlockMedal(medalId: MedalId): {
  data: ProgressionData;
  newlyUnlocked: boolean;
} {
  const cur = loadProgression();
  if (cur.unlockedMedals.includes(medalId)) {
    return { data: cur, newlyUnlocked: false };
  }
  const data = saveProgression({
    ...cur,
    unlockedMedals: [...cur.unlockedMedals, medalId],
  });
  return { data, newlyUnlocked: true };
}

export function setEquippedSkin(skinId: SkinId): ProgressionData {
  const cur = loadProgression();
  if (!cur.unlockedSkins.includes(skinId)) {
    return cur;
  }
  return saveProgression({ ...cur, equippedSkin: skinId });
}

export function purchaseSkin(
  skinId: SkinId,
  cost: number,
  requiredMedal?: MedalId,
): { data: ProgressionData; purchased: boolean } {
  const cur = loadProgression();
  if (cur.unlockedSkins.includes(skinId)) {
    return { data: cur, purchased: false };
  }
  if (requiredMedal && !cur.unlockedMedals.includes(requiredMedal)) {
    return { data: cur, purchased: false };
  }
  if (cur.coins < cost) {
    return { data: cur, purchased: false };
  }
  const data = saveProgression({
    ...cur,
    coins: cur.coins - cost,
    unlockedSkins: [...cur.unlockedSkins, skinId],
    equippedSkin: skinId,
  });
  return { data, purchased: true };
}

export function recordBestScoreEver(score: number): ProgressionData {
  const cur = loadProgression();
  if (score <= cur.bestScoreEver) return cur;
  return saveProgression({ ...cur, bestScoreEver: Math.floor(score) });
}

export function recordDailyRunResult(params: {
  dateKey: string;
  score: number;
  clearedDailyBoss?: boolean;
  countBossDefeat?: boolean;
}): {
  data: ProgressionData;
  newlyClaimedBonus: boolean;
  unlockedBonusStage: boolean;
  streakHitThree: boolean;
} {
  const cur = loadProgression();
  const { dateKey, score, clearedDailyBoss = false, countBossDefeat = false } = params;

  const isNewDayRun = cur.lastDailyDate !== dateKey;
  const yesterday = getYesterdayDateKey(dateKey);
  const nextStreak = isNewDayRun
    ? cur.lastDailyDate === yesterday
      ? cur.dailyStreak + 1
      : 1
    : Math.max(1, cur.dailyStreak);

  const newlyClaimedBonus =
    clearedDailyBoss && cur.dailyBonusClaimedDate !== dateKey;
  const unlockedBonusStage = newlyClaimedBonus;
  const nextUnlockedMaxStage = unlockedBonusStage
    ? cur.unlockedMaxStage + 1
    : cur.unlockedMaxStage;

  const data = saveProgression({
    ...cur,
    unlockedMaxStage: nextUnlockedMaxStage,
    bossRushUnlocked: cur.bossRushUnlocked || clearedDailyBoss,
    totalBossesDefeated: countBossDefeat
      ? cur.totalBossesDefeated + 1
      : cur.totalBossesDefeated,
    bestScoreEver: Math.max(cur.bestScoreEver, Math.floor(score)),
    dailyBestScore: Math.max(cur.dailyBestScore, Math.floor(score)),
    dailyCompletedCount: isNewDayRun
      ? cur.dailyCompletedCount + 1
      : cur.dailyCompletedCount,
    dailyStreak: nextStreak,
    lastDailyDate: dateKey,
    dailyBonusClaimedDate: newlyClaimedBonus
      ? dateKey
      : cur.dailyBonusClaimedDate,
    coins: newlyClaimedBonus ? cur.coins + 3 : cur.coins,
  });

  return {
    data,
    newlyClaimedBonus,
    unlockedBonusStage,
    streakHitThree: nextStreak >= 7 && cur.dailyStreak < 7,
  };
}

export function addCoins(amount: number): ProgressionData {
  const delta = Math.max(0, Math.floor(amount));
  const cur = loadProgression();
  if (delta === 0) return cur;
  return saveProgression({
    ...cur,
    coins: cur.coins + delta,
    totalCoinsEarned: cur.totalCoinsEarned + delta,
  });
}

export function getAchievementProgress(
  progression: ProgressionData,
  id: AchievementId,
): number {
  switch (id) {
    case 'brickBreaker10k':
      return progression.totalBricksBroken;
    case 'bossSurvivor10':
      return progression.totalBossesDefeated;
    case 'comboX16':
      return progression.maxMultiplierEver;
    case 'prismArchitect':
      return progression.totalPrismSplits;
    case 'feverAddict':
      return progression.totalFeverTriggers;
    case 'coinHoarder':
      return progression.totalCoinsEarned;
  }
}

export function recordLifetimeStats(delta: {
  bricks?: number;
  prismSplits?: number;
  fevers?: number;
  peakMultiplier?: number;
}): ProgressionData {
  const cur = loadProgression();
  const bricks = Math.max(0, Math.floor(delta.bricks ?? 0));
  const prisms = Math.max(0, Math.floor(delta.prismSplits ?? 0));
  const fevers = Math.max(0, Math.floor(delta.fevers ?? 0));
  const peak = Math.max(1, Math.floor(delta.peakMultiplier ?? 1));
  if (
    bricks === 0 &&
    prisms === 0 &&
    fevers === 0 &&
    peak <= cur.maxMultiplierEver
  ) {
    return cur;
  }
  return saveProgression({
    ...cur,
    totalBricksBroken: cur.totalBricksBroken + bricks,
    totalPrismSplits: cur.totalPrismSplits + prisms,
    totalFeverTriggers: cur.totalFeverTriggers + fevers,
    maxMultiplierEver: Math.max(cur.maxMultiplierEver, peak),
  });
}

export function claimAchievementReward(
  id: AchievementId,
  target: number,
  coinReward: number,
  decalReward: PaddleDecalId,
): { data: ProgressionData; claimed: boolean } {
  const cur = loadProgression();
  if (cur.claimedAchievements.includes(id)) {
    return { data: cur, claimed: false };
  }
  if (getAchievementProgress(cur, id) < target) {
    return { data: cur, claimed: false };
  }
  const unlockedDecals = Array.from(
    new Set<PaddleDecalId>([...cur.unlockedDecals, decalReward]),
  );
  const data = saveProgression({
    ...cur,
    coins: cur.coins + Math.max(0, Math.floor(coinReward)),
    claimedAchievements: [...cur.claimedAchievements, id],
    unlockedDecals,
    equippedDecal: decalReward,
  });
  return { data, claimed: true };
}

export function setEquippedDecal(decalId: PaddleDecalId): ProgressionData {
  const cur = loadProgression();
  if (decalId !== 'none' && !cur.unlockedDecals.includes(decalId)) {
    return cur;
  }
  return saveProgression({ ...cur, equippedDecal: decalId });
}

export function purchasePower(
  powerId: ActivePowerId,
  cost: number,
): { data: ProgressionData; purchased: boolean } {
  const cur = loadProgression();
  if (cur.unlockedPowers.includes(powerId) || cur.coins < cost) {
    return { data: cur, purchased: false };
  }
  const unlockedPowers = [...cur.unlockedPowers, powerId];
  const equippedPowers =
    cur.equippedPowers.length < MAX_EQUIPPED_POWERS
      ? [...cur.equippedPowers, powerId]
      : cur.equippedPowers;
  const data = saveProgression({
    ...cur,
    coins: cur.coins - cost,
    unlockedPowers,
    equippedPowers,
  });
  return { data, purchased: true };
}

export function toggleEquipPower(powerId: ActivePowerId): {
  data: ProgressionData;
  status: 'equipped' | 'unequipped' | 'full' | 'locked';
} {
  const cur = loadProgression();
  if (!cur.unlockedPowers.includes(powerId)) {
    return { data: cur, status: 'locked' };
  }
  if (cur.equippedPowers.includes(powerId)) {
    const data = saveProgression({
      ...cur,
      equippedPowers: cur.equippedPowers.filter((p) => p !== powerId),
    });
    return { data, status: 'unequipped' };
  }
  if (cur.equippedPowers.length >= MAX_EQUIPPED_POWERS) {
    return { data: cur, status: 'full' };
  }
  const data = saveProgression({
    ...cur,
    equippedPowers: [...cur.equippedPowers, powerId],
  });
  return { data, status: 'equipped' };
}

export function getDailyAdClaimsRemaining(
  progression: ProgressionData,
  dateKey: string,
  maxPerDay: number,
): number {
  const used =
    progression.dailyAdCoinDate === dateKey
      ? progression.dailyAdCoinsClaimed
      : 0;
  return Math.max(0, maxPerDay - used);
}

export function recordDailyAdCoinReward(
  dateKey: string,
  rewardCoins: number,
  maxPerDay: number,
): { data: ProgressionData; granted: boolean } {
  const cur = loadProgression();
  const used = cur.dailyAdCoinDate === dateKey ? cur.dailyAdCoinsClaimed : 0;
  if (used >= maxPerDay) {
    return { data: cur, granted: false };
  }
  const delta = Math.max(0, Math.floor(rewardCoins));
  const data = saveProgression({
    ...cur,
    coins: cur.coins + delta,
    totalCoinsEarned: cur.totalCoinsEarned + delta,
    dailyAdCoinDate: dateKey,
    dailyAdCoinsClaimed: used + 1,
  });
  return { data, granted: true };
}

export function grantBundleReward(
  coins: number,
  unlockPowerId?: ActivePowerId,
): ProgressionData {
  const cur = loadProgression();
  const delta = Math.max(0, Math.floor(coins));
  const unlockedPowers =
    unlockPowerId && !cur.unlockedPowers.includes(unlockPowerId)
      ? [...cur.unlockedPowers, unlockPowerId]
      : cur.unlockedPowers;
  const equippedPowers =
    unlockPowerId &&
    !cur.equippedPowers.includes(unlockPowerId) &&
    cur.equippedPowers.length < MAX_EQUIPPED_POWERS
      ? [...cur.equippedPowers, unlockPowerId]
      : cur.equippedPowers;
  return saveProgression({
    ...cur,
    coins: cur.coins + delta,
    totalCoinsEarned: cur.totalCoinsEarned + delta,
    unlockedPowers,
    equippedPowers,
  });
}
