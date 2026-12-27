export type GameMode =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'PERK_DRAFT'
  | 'STAGE_CLEAR'
  | 'GAME_OVER';

export type RunMode = 'endless' | 'bossRush' | 'daily';

export type PowerUpType =
  | 'multiBall'
  | 'laser'
  | 'wide'
  | 'slow'
  | 'shield'
  | 'fireball'
  | 'shrink'
  | 'freeze'
  | 'invert'
  | 'turbo';

export type BrickKind =
  | 'standard'
  | 'armored'
  | 'gold'
  | 'explosive'
  | 'prism'
  | 'bumper';

export type BossArchetype =
  | 'vanguard'
  | 'aegis'
  | 'overlord'
  | 'twins'
  | 'kronos';

export type PerkId =
  | 'overclock'
  | 'triBeam'
  | 'arcCapacitor'
  | 'aegisGen'
  | 'thermalCharge'
  | 'magneticRim'
  | 'kineticFrame'
  | 'prismResonance';

export type SkinId =
  | 'prismCyan'
  | 'solarFlare'
  | 'crimsonPulse'
  | 'ultraviolet'
  | 'glacierVector'
  | 'neonDusk';

export type MedalId =
  | 'firstBreak'
  | 'prismMaster'
  | 'comboSurge'
  | 'feverBreaker'
  | 'bossSlayer'
  | 'stormChaser'
  | 'stageFive'
  | 'legendTier'
  | 'dailyChallenger'
  | 'dailyStreak';

export type PaddleDecalId =
  | 'none'
  | 'chevrons'
  | 'twinFangs'
  | 'solarCrest'
  | 'prismCore'
  | 'pulseWave'
  | 'starlightWing';

export type AchievementId =
  | 'brickBreaker10k'
  | 'bossSurvivor10'
  | 'comboX16'
  | 'prismArchitect'
  | 'feverAddict'
  | 'coinHoarder';

export interface PaddleDecalDef {
  id: PaddleDecalId;
  name: string;
  accent: string;
  unlockHint: string;
}

export interface AchievementDef {
  id: AchievementId;
  name: string;
  description: string;
  target: number;
  coinReward: number;
  decalReward: PaddleDecalId;
  accent: string;
  unitLabel: string;
}

export type DailyModifierId =
  | 'velocityRush'
  | 'narrowEdge'
  | 'glassCannon'
  | 'prismStorm'
  | 'solarFever'
  | 'ironWall'
  | 'twinStart'
  | 'magnetField'
  | 'overclocked'
  | 'arcSurge';

export interface DailyModifierDef {
  id: DailyModifierId;
  name: string;
  description: string;
  accent: string;
  scoreBonusPct: number;
  kind: 'challenge' | 'boon';
}

export interface DailyChallenge {
  dateKey: string;
  label: string;
  seed: number;
  modifiers: DailyModifierId[];
  scoreMultiplier: number;
  bossEvery: number;
  patternOrder: number[];
}

export type WeeklyMutatorId =
  | 'glassBalls'
  | 'doubleHazards'
  | 'zeroGravity'
  | 'armoredSurge';

export interface WeeklyMutatorDef {
  id: WeeklyMutatorId;
  name: string;
  description: string;
  accent: string;
  coinBonusPct: number;
}

export interface WeeklyChallengeInfo {
  weekKey: string;
  label: string;
  mutators: WeeklyMutatorId[];
}

export type ActivePowerId =
  | 'cometVolley'
  | 'aegisDome'
  | 'prismBolt'
  | 'chronoFreeze'
  | 'singularity'
  | 'solarBarrage';

export interface ActivePowerDef {
  id: ActivePowerId;
  name: string;
  description: string;
  cost: number;
  cooldown: number;
  accent: string;
}

export interface CoinDrop {
  id: number;
  x: number;
  y: number;
  vy: number;
  value: number;
  phase: number;
}

export interface CometProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  trail: { x: number; y: number }[];
  hitIds: Set<number>;
  bossHitCooldown: number;
}

export interface PowerBeamFX {
  x: number;
  width: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface SingularityFX {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  tickTimer: number;
}

export interface EquippedPowerHUD {
  id: ActivePowerId;
  slot: number;
  name: string;
  accent: string;
  remaining: number;
  cooldown: number;
  ready: boolean;
}

export const ARENA_WIDTH = 960;
export const ARENA_HEIGHT = 640;
export const WALL_PAD = 18;
export const TOP_WALL = 54;
export const PADDLE_Y = 588;
export const BASE_PADDLE_WIDTH = 128;
export const WIDE_PADDLE_WIDTH = 188;
export const PADDLE_HEIGHT = 16;
export const BALL_RADIUS = 7.5;
export const MAX_BALLS = 14;
export const STARTING_LIVES = 3;
export const MAX_LIVES = 5;
export const FEVER_DURATION = 8.5;
export const DASH_COOLDOWN = 1.35;
export const DASH_DURATION = 0.14;

export const PALETTE = {
  bg: '#060A14',
  court: '#080F1E',
  grid: '#0E1C36',
  rail: '#1B2D50',
  railHighlight: '#2E497D',
  cyan: '#22D3EE',
  cyanBright: '#8CF0FF',
  cyanDim: 'rgba(34, 211, 238, 0.2)',
  coral: '#FF4D6D',
  coralBright: '#FF94A8',
  coralDim: 'rgba(255, 77, 109, 0.2)',
  gold: '#FBBF24',
  goldBright: '#FDE68A',
  goldDim: 'rgba(251, 191, 36, 0.2)',
  prism: '#A78BFA',
  prismBright: '#DDD6FE',
  white: '#F8FAFC',
  muted: '#94A3B8',
} as const;

export const POWERUP_META: Record<
  PowerUpType,
  { label: string; short: string; color: string; duration: number; isHazard?: boolean }
> = {
  multiBall: {
    label: 'Multi-Ball',
    short: 'x3',
    color: PALETTE.gold,
    duration: 0,
  },
  laser: {
    label: 'Twin Lasers',
    short: 'LSR',
    color: PALETTE.coral,
    duration: 11,
  },
  wide: {
    label: 'Wide Paddle',
    short: 'WIDE',
    color: PALETTE.cyan,
    duration: 12,
  },
  slow: {
    label: 'Slow Ball',
    short: 'SLOW',
    color: '#A5B4FC',
    duration: 9,
  },
  shield: {
    label: 'Energy Shield',
    short: 'SHLD',
    color: PALETTE.cyanBright,
    duration: 0,
  },
  fireball: {
    label: 'Fireball',
    short: 'FIRE',
    color: '#FB923C',
    duration: 8,
  },
  shrink: {
    label: 'Shrink Paddle',
    short: 'MINI',
    color: '#FF4D6D',
    duration: 7,
    isHazard: true,
  },
  freeze: {
    label: 'Paddle Lock',
    short: 'LOCK',
    color: '#FB7185',
    duration: 1.8,
    isHazard: true,
  },
  invert: {
    label: 'Reversed',
    short: 'FLIP',
    color: '#C084FC',
    duration: 6,
    isHazard: true,
  },
  turbo: {
    label: 'Speed Surge',
    short: 'FAST',
    color: '#F97316',
    duration: 7,
    isHazard: true,
  },
};

export interface SettingsData {
  sfxVolume: number; // 0..1
  musicVolume: number; // 0..1
  shakeIntensity: number; // 0..1
  colorblindMode: boolean;
  scanlines: boolean;
  muted: boolean;
  musicMuted: boolean;
}

export interface PerkDef {
  id: PerkId;
  name: string;
  description: string;
  accent: string;
}

export interface SkinDef {
  id: SkinId;
  name: string;
  unlockHint: string;
  cost: number;
  requiredMedal?: MedalId;
  paddleStroke: string;
  paddleCore: string;
  paddleCap: string;
  ballFill: string;
  ballTrail: string;
  railAccent: string;
}

export interface MedalDef {
  id: MedalId;
  name: string;
  description: string;
  accent: string;
}

export interface PaddleGhost {
  x: number;
  y: number;
  width: number;
  life: number;
  maxLife: number;
}

export interface Paddle {
  x: number;
  y: number;
  width: number;
  targetWidth: number;
  height: number;
  vx: number;
  squash: number;
  flash: number;
  invulnTimer: number;
  laserCooldown: number;
  lastPointerX: number | null;
  dashTimer: number;
  dashCooldown: number;
  dashDir: number;
  ghosts: PaddleGhost[];
}

export interface BallTrailPoint {
  x: number;
  y: number;
}

export interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number; // -1..1 Magnus curve spin
  radius: number;
  baseSpeed: number;
  stuck: boolean;
  stuckOffset: number;
  flash: number;
  trail: BallTrailPoint[];
}

export interface Brick {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  kind: BrickKind;
  color: string;
  accent: string;
  scoreValue: number;
  flash: number;
  spawnScale: number;
  dropHint?: PowerUpType;
}

export interface PowerUpCapsule {
  id: number;
  type: PowerUpType;
  x: number;
  y: number;
  vy: number;
  w: number;
  h: number;
  phase: number;
}

export interface Projectile {
  id: number;
  owner: 'player' | 'boss';
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  damage: number;
}

export interface BossBeam {
  x: number;
  width: number;
  charge: number;
  active: number;
  maxCharge: number;
  maxActive: number;
}

export interface BossShieldPlate {
  angle: number;
  radius: number;
  arcWidth: number;
  thickness: number;
  flash: number;
}

export interface BossTwinHull {
  x: number;
  y: number;
  w: number;
  h: number;
  flash: number;
}

export interface BossSweepWave {
  y: number;
  vy: number;
  gapX: number;
  gapWidth: number;
  height: number;
  color: string;
}

export interface Boss {
  archetype: BossArchetype;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2;
  flash: number;
  attackTimer: number;
  telegraphTimer: number;
  telegraphMax: number;
  pendingAttack: 'bolts' | 'spread' | 'beams' | 'twinsVolley' | 'wave' | 'teleport' | null;
  summonTimer: number;
  pulsePhase: number;
  hitInvuln: number;
  shields: BossShieldPlate[];
  beams: BossBeam[];
  twins: BossTwinHull[];
  waves: BossSweepWave[];
  teleportTimer: number;
  cycle: number;
}

export interface LightningArc {
  points: { x: number; y: number }[];
  color: string;
  life: number;
  maxLife: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'square' | 'shard' | 'spark';
  rot: number;
  vRot: number;
  gravity: number;
}

export interface Shockwave {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

export interface FloatingText {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface ActivePowerUpHUD {
  type: PowerUpType;
  label: string;
  color: string;
  remaining: number;
  duration: number;
  charges?: number;
  isHazard?: boolean;
}

export interface StageClearSummary {
  stage: number;
  runMode: RunMode;
  isBoss: boolean;
  stageBonus: number;
  comboPeak: number;
  bossBonus: number;
  extraLifeAwarded: boolean;
  newlyUnlockedBossRush?: boolean;
  dailyRewardBonus?: number;
  dailyRewardClaimed?: boolean;
  dailyUnlockedBonusStage?: boolean;
}

export interface HudSnapshot {
  mode: GameMode;
  runMode: RunMode;
  score: number;
  highScore: number;
  stage: number;
  lives: number;
  combo: number;
  maxCombo: number;
  bricksRemaining: number;
  ballsInPlay: number;
  ballStuck: boolean;
  isBossStage: boolean;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: 1 | 2;
  feverMeter: number;
  feverActive: boolean;
  feverRemaining: number;
  feverDuration: number;
  dashReady: boolean;
  dashCooldownRatio: number;
  killCamActive: boolean;
  activePerks: Partial<Record<PerkId, number>>;
  pendingPerkChoices: PerkId[];
  recentMedal: { id: number; medalId: MedalId; name: string; accent: string } | null;
  recentHazardDrop: {
    id: number;
    type: PowerUpType;
    label: string;
    color: string;
  } | null;
  activePowerUps: ActivePowerUpHUD[];
  announcement: { id: number; text: string; color: string } | null;
  muted: boolean;
  musicMuted: boolean;
  dailyModifiers: DailyModifierId[];
  dailyDateKey: string | null;
  dailyScoreMultiplier: number;
  dailyRewardClaimed: boolean;
  dailyBonusPoints: number;
  activeMutators: WeeklyMutatorId[];
  coinBonusMultiplier: number;
  coins: number;
  runCoinsEarned: number;
  chronoActive: boolean;
  equippedPowers: EquippedPowerHUD[];
  stageClear: StageClearSummary | null;
  stageClearCountdown: number;
  runStats: {
    bricksBroken: number;
    bossesDefeated: number;
    powerUpsCollected: number;
    prismSplitCount: number;
    feverTriggers: number;
    maxCombo: number;
  };
  reviveAvailable: boolean;
  hasRevivedThisRun: boolean;
  doubleCoinsClaimed: boolean;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  stage: number;
  maxCombo: number;
  achievedAt: string;
  mode?: RunMode;
  dateKey?: string;
}

export interface ProgressionData {
  unlockedMaxStage: number;
  bossRushUnlocked: boolean;
  bossRushBestScore: number;
  bossRushBestWave: number;
  unlockedMedals: MedalId[];
  equippedSkin: SkinId;
  totalBossesDefeated: number;
  bestScoreEver: number;
  dailyStreak: number;
  dailyBestScore: number;
  dailyCompletedCount: number;
  lastDailyDate: string | null;
  dailyBonusClaimedDate: string | null;
  coins: number;
  unlockedSkins: SkinId[];
  unlockedPowers: ActivePowerId[];
  equippedPowers: ActivePowerId[];
  totalBricksBroken: number;
  totalPrismSplits: number;
  totalFeverTriggers: number;
  totalCoinsEarned: number;
  maxMultiplierEver: number;
  claimedAchievements: AchievementId[];
  unlockedDecals: PaddleDecalId[];
  equippedDecal: PaddleDecalId;
  dailyAdCoinDate: string | null;
  dailyAdCoinsClaimed: number;
}
