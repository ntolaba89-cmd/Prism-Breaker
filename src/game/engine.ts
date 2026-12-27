import { ArcadeAudio } from './audio';
import {
  ACTIVE_POWERS,
  MAX_EQUIPPED_POWERS,
  MEDALS,
  rollPerkDraft,
  SKINS,
} from './catalog';
import {
  DAILY_BOSS_BONUS_POINTS,
  getDailyChallenge,
  isDailyBossStage,
} from './daily';
import {
  ENGINE_I18N,
  POWERUP_LABEL_I18N,
  POWER_I18N,
  loadInitialLocale,
  type Locale,
} from './i18n';
import {
  allocId,
  buildBossDroneBricks,
  buildStageBricks,
  createBoss,
  createBossRushBoss,
  createDailyBoss,
  isBossStage,
} from './stages';
import {
  addCoins,
  recordBestScoreEver,
  recordBossDefeated,
  recordBossRushResult,
  recordDailyRunResult,
  recordLifetimeStats,
  recordStageReached,
  unlockMedal,
} from './storage';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  BALL_RADIUS,
  BASE_PADDLE_WIDTH,
  DASH_COOLDOWN,
  DASH_DURATION,
  FEVER_DURATION,
  MAX_BALLS,
  MAX_LIVES,
  PADDLE_HEIGHT,
  PADDLE_Y,
  PALETTE,
  POWERUP_META,
  STARTING_LIVES,
  TOP_WALL,
  WALL_PAD,
  WIDE_PADDLE_WIDTH,
  type ActivePowerId,
  type ActivePowerUpHUD,
  type Ball,
  type Boss,
  type Brick,
  type CoinDrop,
  type CometProjectile,
  type DailyChallenge,
  type DailyModifierId,
  type EquippedPowerHUD,
  type FloatingText,
  type GameMode,
  type HudSnapshot,
  type LightningArc,
  type MedalId,
  type Paddle,
  type PaddleDecalId,
  type Particle,
  type PerkId,
  type PowerBeamFX,
  type PowerUpCapsule,
  type PowerUpType,
  type ProgressionData,
  type Projectile,
  type RunMode,
  type SettingsData,
  type Shockwave,
  type SingularityFX,
  type SkinId,
  type StageClearSummary,
  type WeeklyMutatorId,
} from './types';
import { getWeeklyMutatorMultiplier } from './weekly';
import {
  notifyGameplayStart,
  notifyGameplayStop,
  notifyHappyTime,
} from './monetization';

const MAX_PARTICLES = 280;
const MAX_SHOCKWAVES = 30;
const MAX_FLOATING_TEXTS = 44;
const BALL_TRAIL_LEN = 13;
const PADDLE_KEY_SPEED = 690;
const PADDLE_DASH_SPEED = 1320;
const POWERUP_DROP_SPEED = 148;
const STAGE_CLEAR_AUTO_DELAY = 3.2;
const KILL_CAM_DURATION = 0.95;

const POWERUP_POOL: { type: PowerUpType; weight: number }[] = [
  { type: 'multiBall', weight: 20 },
  { type: 'laser', weight: 20 },
  { type: 'wide', weight: 18 },
  { type: 'slow', weight: 14 },
  { type: 'shield', weight: 16 },
  { type: 'fireball', weight: 14 },
];

const HAZARD_POOL: { type: PowerUpType; weight: number }[] = [
  { type: 'shrink', weight: 34 },
  { type: 'freeze', weight: 22 },
  { type: 'invert', weight: 22 },
  { type: 'turbo', weight: 22 },
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeBallVelocity(ball: Ball, targetSpeed: number): void {
  const len = Math.hypot(ball.vx, ball.vy);
  if (len < 0.001) {
    ball.vx = targetSpeed * 0.4;
    ball.vy = -targetSpeed * 0.916;
    return;
  }
  let nx = ball.vx / len;
  let ny = ball.vy / len;

  const minVertical = 0.28;
  if (Math.abs(ny) < minVertical) {
    ny = ny < 0 ? -minVertical : minVertical;
    const rem = Math.sqrt(Math.max(0.01, 1 - ny * ny));
    nx = nx < 0 ? -rem : rem;
  }

  ball.vx = nx * targetSpeed;
  ball.vy = ny * targetSpeed;
}

export class BrickBreakerEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private audio: ArcadeAudio;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onGameOver: (
    score: number,
    stage: number,
    maxCombo: number,
    runMode: RunMode,
  ) => void;
  private onProgressionChange: (data: ProgressionData) => void;

  private rafId: number | null = null;
  private lastTime = 0;
  private hudEmitTimer = 0;
  private elapsed = 0;

  // Live settings & skin
  private shakeIntensity = 0.85;
  private colorblindMode = false;
  private skinId: SkinId = 'prismCyan';
  private decalId: PaddleDecalId = 'none';
  private pendingStatBricks = 0;
  private pendingStatPrisms = 0;
  private pendingStatFevers = 0;
  private peakMultiplierThisRun = 1;

  // Viewport scaling cache
  private dpr = 1;
  private scale = 1;
  private offsetX = 0;
  private offsetY = 0;

  // Game state
  private mode: GameMode = 'TITLE_MENU';
  private runMode: RunMode = 'endless';
  private dailyChallenge: DailyChallenge | null = null;
  private dailyRewardClaimed = false;
  private dailyBonusPoints = 0;
  private activeMutators: WeeklyMutatorId[] = [];
  private coinBonusRemainder = 0;
  private coins = 0;
  private runCoinsEarned = 0;
  private hasRevivedThisRun = false;
  private doubleCoinsClaimed = false;
  private equippedPowers: ActivePowerId[] = [];
  private powerCooldowns: number[] = [0, 0, 0];
  private powerBadgePop: number[] = [0, 0, 0];
  private chronoTimer = 0;
  private coinDrops: CoinDrop[] = [];
  private comets: CometProjectile[] = [];
  private powerBeams: PowerBeamFX[] = [];
  private singularities: SingularityFX[] = [];
  private score = 0;
  private highScore = 0;
  private stage = 1;
  private lives = STARTING_LIVES;
  private combo = 0;
  private maxCombo = 1;
  private stageComboPeak = 1;
  private comboDecayTimer = 0;
  private dropsSinceLast = 0;
  private bossHpMilestones = new Set<number>();

  // Perks & Kill Cam
  private activePerks: Partial<Record<PerkId, number>> = {};
  private pendingPerkChoices: PerkId[] = [];
  private pendingStageClearData: StageClearSummary | null = null;
  private killCamTimer = 0;
  private killCamOrigin = { x: ARENA_WIDTH / 2, y: 170 };
  private killCamBlastTimer = 0;
  private arcCounter = 0;

  // Fever Overdrive
  private feverMeter = 0;
  private feverTimer = 0;
  private feverGraceTimer = 0;

  // Medal toast
  private recentMedal: HudSnapshot['recentMedal'] = null;
  private recentMedalTimer = 0;

  // Hazard drop warning toast
  private recentHazardDrop: HudSnapshot['recentHazardDrop'] = null;
  private recentHazardDropTimer = 0;
  private locale: Locale = loadInitialLocale();

  private runStats = {
    bricksBroken: 0,
    bossesDefeated: 0,
    powerUpsCollected: 0,
    prismSplitCount: 0,
    feverTriggers: 0,
    maxCombo: 1,
  };

  // Entities
  private paddle: Paddle;
  private balls: Ball[] = [];
  private bricks: Brick[] = [];
  private capsules: PowerUpCapsule[] = [];
  private projectiles: Projectile[] = [];
  private lightningArcs: LightningArc[] = [];
  private boss: Boss | null = null;

  // Power-up timers / charges
  private laserTimer = 0;
  private wideTimer = 0;
  private slowTimer = 0;
  private fireballTimer = 0;
  private shrinkTimer = 0;
  private freezeTimer = 0;
  private invertTimer = 0;
  private turboTimer = 0;
  private shieldCharges = 0;
  private shieldFlash = 0;

  // Feel & juice
  private shakeTrauma = 0;
  private hitstopTimer = 0;
  private gridPulse = 0;
  private screenFlash = 0;
  private screenFlashColor: string = PALETTE.cyan;
  private edgeGlowAlpha = 0;
  private edgeGlowColor: string = PALETTE.cyan;
  private lastMultMilestone = 1;
  private lastComboMilestone = 28;
  private announcement: { id: number; text: string; color: string } | null = null;
  private announcementTimer = 0;
  private stageClearSummary: StageClearSummary | null = null;
  private stageClearTimer = 0;

  // Pooled FX arrays
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];
  private floatingTexts: FloatingText[] = [];

  // Input state
  private heldKeys = new Set<string>();
  private pointerActive = false;
  private pointerDown = false;
  private pointerLogicalX = ARENA_WIDTH / 2;
  private lastInputSource: 'keyboard' | 'pointer' = 'pointer';
  private pendingAction = false;
  private pendingDash = false;
  private lastFacingDir = 1;

  // Touch thumb-offset drag tracking
  private activeTouchId: number | null = null;
  private isTouchLayout = false;
  private lastTouchClientX = 0;
  private lastTapTime = 0;

  private resizeObserver: ResizeObserver | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    options: {
      initialHighScore: number;
      initialSettings: SettingsData;
      initialSkin: SkinId;
      initialDecal?: PaddleDecalId;
      initialCoins?: number;
      initialEquippedPowers?: ActivePowerId[];
      onHudUpdate: (snapshot: HudSnapshot) => void;
      onGameOver: (
        score: number,
        stage: number,
        maxCombo: number,
        runMode: RunMode,
      ) => void;
      onProgressionChange: (data: ProgressionData) => void;
    },
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.audio = new ArcadeAudio({
      muted: options.initialSettings.muted,
      musicMuted: options.initialSettings.musicMuted,
      sfxVolume: options.initialSettings.sfxVolume,
      musicVolume: options.initialSettings.musicVolume,
    });
    this.shakeIntensity = options.initialSettings.shakeIntensity;
    this.colorblindMode = options.initialSettings.colorblindMode;
    this.skinId = options.initialSkin;
    this.decalId = options.initialDecal ?? 'none';
    this.coins = options.initialCoins ?? 0;
    this.equippedPowers = (options.initialEquippedPowers ?? []).slice(
      0,
      MAX_EQUIPPED_POWERS,
    );
    this.highScore = options.initialHighScore;
    this.onHudUpdate = options.onHudUpdate;
    this.onGameOver = options.onGameOver;
    this.onProgressionChange = options.onProgressionChange;

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        life: 0,
        maxLife: 0.4,
        color: PALETTE.cyan,
        shape: 'square',
        rot: 0,
        vRot: 0,
        gravity: 0,
      });
    }
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      this.shockwaves.push({
        active: false,
        x: 0,
        y: 0,
        radius: 0,
        maxRadius: 60,
        life: 0,
        maxLife: 0.35,
        color: PALETTE.cyan,
        lineWidth: 2,
      });
    }
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      this.floatingTexts.push({
        active: false,
        x: 0,
        y: 0,
        vy: -42,
        text: '',
        color: PALETTE.white,
        life: 0,
        maxLife: 0.7,
        scale: 1,
      });
    }

    this.paddle = this.createPaddle();
    this.setupTitleDemo();
    this.handleResize();
    this.bindEvents();
    this.emitHud(true);

    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public applySettings(settings: SettingsData): void {
    this.shakeIntensity = settings.shakeIntensity;
    this.colorblindMode = settings.colorblindMode;
    this.audio.setMuted(settings.muted);
    this.audio.setMusicMuted(settings.musicMuted);
    this.audio.setVolumes(settings.sfxVolume, settings.musicVolume);
    this.emitHud(true);
  }

  public setSkin(skinId: SkinId): void {
    this.skinId = skinId;
  }

  public setDecal(decalId: PaddleDecalId): void {
    this.decalId = decalId;
  }

  public playSfxTest(): void {
    this.audio.sfxTest();
  }

  public setAdMute(muted: boolean): void {
    this.audio.setTempMuted(muted);
  }

  public setLocale(locale: Locale): void {
    this.locale = locale;
  }

  public reviveFromGameOver(): boolean {
    if (this.mode !== 'GAME_OVER' || this.hasRevivedThisRun) {
      return false;
    }
    this.hasRevivedThisRun = true;
    this.lives = 1;
    this.shieldCharges = Math.max(1, this.shieldCharges);
    this.paddle.invulnTimer = 2.2;
    this.shrinkTimer = 0;
    this.freezeTimer = 0;
    this.invertTimer = 0;
    this.turboTimer = 0;
    this.paddle.targetWidth = this.getBasePaddleWidth();
    this.projectiles = this.projectiles.filter((p) => p.owner !== 'boss');
    this.balls = this.spawnStartingBalls();
    this.mode = 'PLAYING';
    this.lastTime = performance.now();
    this.audio.unlock();
    this.audio.powerUp();
    this.spawnShockwave(this.paddle.x, this.paddle.y, '#34D399', 220, 4);
    this.spawnParticles(this.paddle.x, this.paddle.y, '#34D399', 24, 240, 'spark');
    this.triggerAnnouncement(ENGINE_I18N[this.locale].revived, '#34D399', 1.7);
    notifyGameplayStart();
    this.emitHud(true);
    return true;
  }

  public claimDoubleCoins(): number {
    if (this.doubleCoinsClaimed || this.runCoinsEarned <= 0) {
      return 0;
    }
    const bonus = this.runCoinsEarned;
    this.doubleCoinsClaimed = true;
    const updated = addCoins(bonus);
    this.coins = updated.coins;
    this.onProgressionChange(updated);
    this.audio.unlock();
    this.audio.sfxTest();
    notifyHappyTime(0.6);
    this.emitHud(true);
    return bonus;
  }

  private flushLifetimeStats(): void {
    if (
      this.pendingStatBricks === 0 &&
      this.pendingStatPrisms === 0 &&
      this.pendingStatFevers === 0 &&
      this.peakMultiplierThisRun <= 1
    ) {
      return;
    }
    const updated = recordLifetimeStats({
      bricks: this.pendingStatBricks,
      prismSplits: this.pendingStatPrisms,
      fevers: this.pendingStatFevers,
      peakMultiplier: this.peakMultiplierThisRun,
    });
    this.pendingStatBricks = 0;
    this.pendingStatPrisms = 0;
    this.pendingStatFevers = 0;
    this.onProgressionChange(updated);
  }

  public setCoins(coins: number): void {
    this.coins = Math.max(0, Math.floor(coins));
    this.emitHud(true);
  }

  public setEquippedPowers(powers: ActivePowerId[]): void {
    this.equippedPowers = powers.slice(0, MAX_EQUIPPED_POWERS);
    this.powerCooldowns = this.equippedPowers.map((id, i) => {
      const prev = this.powerCooldowns[i] ?? 0;
      return Math.min(prev, ACTIVE_POWERS[id].cooldown);
    });
    while (this.powerCooldowns.length < MAX_EQUIPPED_POWERS) {
      this.powerCooldowns.push(0);
    }
    this.emitHud(true);
  }

  public triggerPowerSlot(slotIndex: number): void {
    if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
    if (slotIndex < 0 || slotIndex >= this.equippedPowers.length) return;
    const powerId = this.equippedPowers[slotIndex];
    if (!powerId) return;
    if ((this.powerCooldowns[slotIndex] ?? 0) > 0) {
      this.haptic([6, 28, 6]);
      this.spawnFloatingText(
        this.paddle.x,
        this.paddle.y - 26,
        `${Math.ceil(this.powerCooldowns[slotIndex])}s`,
        PALETTE.muted,
        0.9,
      );
      return;
    }

    const def = ACTIVE_POWERS[powerId];
    this.powerCooldowns[slotIndex] = def.cooldown;
    this.powerBadgePop[slotIndex] = 1;
    this.audio.unlock();
    this.haptic(20);
    this.executeActivePower(powerId);
    this.emitHud(true);
  }

  private haptic(pattern: number | number[]): void {
    try {
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.vibrate === 'function'
      ) {
        navigator.vibrate(pattern);
      }
    } catch {
      // Ignore vibration errors on unsupported devices
    }
  }

  private getSkin() {
    return SKINS[this.skinId] ?? SKINS.prismCyan;
  }

  private hasDailyMod(mod: DailyModifierId): boolean {
    return (
      this.runMode === 'daily' &&
      Boolean(this.dailyChallenge?.modifiers.includes(mod))
    );
  }

  private hasMutator(id: WeeklyMutatorId): boolean {
    return this.runMode === 'endless' && this.activeMutators.includes(id);
  }

  private getCoinMultiplier(): number {
    if (this.runMode !== 'endless' || this.activeMutators.length === 0) return 1;
    return getWeeklyMutatorMultiplier(this.activeMutators);
  }

  private grantCoins(baseAmount: number): number {
    const mult = this.getCoinMultiplier();
    const raw = baseAmount * mult + this.coinBonusRemainder;
    const whole = Math.floor(raw + 1e-9);
    this.coinBonusRemainder = Math.max(0, raw - whole);
    if (whole > 0) {
      const updated = addCoins(whole);
      this.coins = updated.coins;
      this.runCoinsEarned += whole;
      this.onProgressionChange(updated);
    }
    return whole;
  }

  private triggerMilestoneCelebration(
    label: string,
    color: string,
    intensity: number,
    secondaryColor: string = PALETTE.coral,
  ): void {
    this.edgeGlowAlpha = Math.max(this.edgeGlowAlpha, Math.min(1, intensity));
    this.edgeGlowColor = color;
    this.screenFlash = Math.max(this.screenFlash, 0.24 * intensity);
    this.screenFlashColor = color;
    this.gridPulse = 1;
    this.addShake(Math.min(0.55, 0.22 + intensity * 0.25));

    const cx = ARENA_WIDTH / 2;
    const cy = ARENA_HEIGHT / 2;
    const burstCount = Math.round(16 + intensity * 14);
    const sideCount = Math.round(10 + intensity * 10);

    // Expanding shockwaves from center and paddle
    this.spawnShockwave(this.paddle.x, this.paddle.y, color, 170 + intensity * 70, 3.8);
    this.spawnShockwave(cx, cy, secondaryColor, 260 + intensity * 120, 3.5);

    // Celebratory radial burst at center and paddle
    this.spawnParticles(this.paddle.x, this.paddle.y, color, burstCount, 280 + intensity * 70, 'spark');
    this.spawnParticles(cx, cy, secondaryColor, Math.round(burstCount * 0.7), 260 + intensity * 60, 'shard');

    // Inward bursts from both glowing side walls
    for (let i = 0; i < sideCount; i++) {
      const yL = TOP_WALL + 40 + Math.random() * (ARENA_HEIGHT - TOP_WALL - 80);
      const yR = TOP_WALL + 40 + Math.random() * (ARENA_HEIGHT - TOP_WALL - 80);
      this.spawnParticles(WALL_PAD + 8, yL, i % 2 === 0 ? color : secondaryColor, 2, 220 + intensity * 80, 'spark');
      this.spawnParticles(ARENA_WIDTH - WALL_PAD - 8, yR, i % 2 === 0 ? color : secondaryColor, 2, 220 + intensity * 80, 'spark');
    }

    this.triggerAnnouncement(label, color, 1.55 + intensity * 0.45);
    if (intensity >= 0.85) {
      notifyHappyTime(intensity);
    }
  }

  private getBasePaddleWidth(): number {
    const kineticStacks = this.activePerks.kineticFrame ?? 0;
    const width = BASE_PADDLE_WIDTH + kineticStacks * 18;
    return this.hasDailyMod('narrowEdge') ? Math.round(width * 0.78) : width;
  }

  private getWidePaddleWidth(): number {
    const kineticStacks = this.activePerks.kineticFrame ?? 0;
    const width = WIDE_PADDLE_WIDTH + kineticStacks * 22;
    return this.hasDailyMod('narrowEdge') ? Math.round(width * 0.82) : width;
  }

  private getEffectivePaddleWidth(): number {
    if (this.shrinkTimer > 0) {
      return Math.max(58, Math.round(this.getBasePaddleWidth() * 0.62));
    }
    return this.wideTimer > 0
      ? this.getWidePaddleWidth()
      : this.getBasePaddleWidth();
  }

  private getDashCooldownDuration(): number {
    const kineticStacks = this.activePerks.kineticFrame ?? 0;
    return Math.max(0.55, DASH_COOLDOWN * Math.pow(0.7, kineticStacks));
  }

  private getFeverDuration(): number {
    const thermalStacks = this.activePerks.thermalCharge ?? 0;
    return FEVER_DURATION + thermalStacks * 3;
  }

  private createPaddle(): Paddle {
    const baseW = this.getBasePaddleWidth();
    return {
      x: ARENA_WIDTH / 2,
      y: PADDLE_Y,
      width: baseW,
      targetWidth: baseW,
      height: PADDLE_HEIGHT,
      vx: 0,
      squash: 0,
      flash: 0,
      invulnTimer: 0,
      laserCooldown: 0,
      lastPointerX: null,
      dashTimer: 0,
      dashCooldown: 0,
      dashDir: 1,
      ghosts: [],
    };
  }

  private isFireballActive(): boolean {
    return this.fireballTimer > 0 || this.feverTimer > 0;
  }

  private getBaseBallSpeed(): number {
    const effectiveStage = this.runMode === 'bossRush' ? this.stage * 3 : this.stage;
    const base = Math.min(625, 398 + (effectiveStage - 1) * 14);
    return this.hasDailyMod('velocityRush') ? Math.min(720, base * 1.22) : base;
  }

  private getCurrentBallTargetSpeed(ball: Ball): number {
    const slowMult = this.slowTimer > 0 ? 0.68 : 1;
    const chronoMult = this.chronoTimer > 0 ? 0.62 : 1;
    const turboMult = this.turboTimer > 0 ? 1.38 : 1;
    const feverBoost = this.feverTimer > 0 ? 1.12 : 1;
    return ball.baseSpeed * Math.min(slowMult, chronoMult) * turboMult * feverBoost;
  }

  private spawnStartingBalls(): Ball[] {
    if (this.hasDailyMod('twinStart')) {
      return [
        this.spawnBallOnPaddle(true, -18),
        this.spawnBallOnPaddle(true, 18),
      ];
    }
    return [this.spawnBallOnPaddle(true, 0)];
  }

  private getLaunchVector(): { vx: number; vy: number } {
    const english = clamp(this.paddle.vx / 620, -0.5, 0.5);
    const dirBias =
      this.paddle.vx < -40
        ? -0.25
        : this.paddle.vx > 40
          ? 0.25
          : 0.24 * this.lastFacingDir;
    const rawVx = dirBias + english * 0.45;
    const rawVy = -0.92;
    const len = Math.hypot(rawVx, rawVy);
    return { vx: rawVx / len, vy: rawVy / len };
  }

  private spawnBallOnPaddle(stuck = true, offsetX = 0): Ball {
    const speed = this.getBaseBallSpeed();
    const ball: Ball = {
      id: allocId(),
      x: this.paddle.x + offsetX,
      y: this.paddle.y - this.paddle.height / 2 - BALL_RADIUS - 1,
      vx: speed * 0.32 * this.lastFacingDir,
      vy: -speed * 0.94,
      spin: 0,
      radius: BALL_RADIUS,
      baseSpeed: speed,
      stuck,
      stuckOffset: offsetX,
      flash: 0,
      trail: [],
    };
    normalizeBallVelocity(ball, this.getCurrentBallTargetSpeed(ball));
    return ball;
  }

  private setupTitleDemo(): void {
    this.mode = 'TITLE_MENU';
    this.runMode = 'endless';
    this.dailyChallenge = null;
    this.dailyRewardClaimed = false;
    this.dailyBonusPoints = 0;
    this.stage = 1;
    this.boss = null;
    this.capsules = [];
    this.projectiles = [];
    this.lightningArcs = [];
    this.activePerks = {};
    this.pendingPerkChoices = [];
    this.pendingStageClearData = null;
    this.killCamTimer = 0;
    this.laserTimer = 0;
    this.wideTimer = 0;
    this.slowTimer = 0;
    this.fireballTimer = 0;
    this.shrinkTimer = 0;
    this.freezeTimer = 0;
    this.invertTimer = 0;
    this.turboTimer = 0;
    this.feverMeter = 0;
    this.feverTimer = 0;
    this.shieldCharges = 0;
    this.paddle = this.createPaddle();
    this.bricks = buildStageBricks(1).map((b) => ({ ...b, spawnScale: 1 }));
    this.balls = [
      {
        id: allocId(),
        x: ARENA_WIDTH / 2,
        y: 440,
        vx: 225,
        vy: -290,
        spin: 0.25,
        radius: BALL_RADIUS,
        baseSpeed: 370,
        stuck: false,
        stuckOffset: 0,
        flash: 0,
        trail: [],
      },
      {
        id: allocId(),
        x: ARENA_WIDTH * 0.35,
        y: 360,
        vx: -195,
        vy: -305,
        spin: -0.2,
        radius: BALL_RADIUS,
        baseSpeed: 360,
        stuck: false,
        stuckOffset: 0,
        flash: 0,
        trail: [],
      },
    ];
    this.clearFxPools();
  }

  private clearFxPools(): void {
    for (const p of this.particles) p.active = false;
    for (const s of this.shockwaves) s.active = false;
    for (const f of this.floatingTexts) f.active = false;
    this.lightningArcs = [];
    this.coinDrops = [];
    this.comets = [];
    this.powerBeams = [];
    this.singularities = [];
    this.recentHazardDrop = null;
    this.recentHazardDropTimer = 0;
  }

  private awardMedal(medalId: MedalId): void {
    const res = unlockMedal(medalId);
    if (res.newlyUnlocked) {
      const def = MEDALS[medalId];
      this.recentMedal = {
        id: allocId(),
        medalId,
        name: def.name,
        accent: def.accent,
      };
      this.recentMedalTimer = 3.2;
      this.audio.medalUnlock();
      this.onProgressionChange(res.data);
      this.emitHud(true);
    }
  }

  public startNewGame(options?: {
    runMode?: RunMode;
    startStage?: number;
    mutators?: WeeklyMutatorId[];
  }): void {
    this.audio.unlock();
    this.audio.uiClick();
    this.runMode = options?.runMode ?? 'endless';
    this.activeMutators =
      this.runMode === 'endless' ? [...(options?.mutators ?? [])] : [];
    this.coinBonusRemainder = 0;
    this.dailyChallenge =
      this.runMode === 'daily' ? getDailyChallenge() : null;
    this.dailyRewardClaimed = false;
    this.dailyBonusPoints = 0;
    const startStage =
      this.runMode === 'daily'
        ? 1
        : Math.max(1, Math.floor(options?.startStage ?? 1));

    this.pendingStatBricks = 0;
    this.pendingStatPrisms = 0;
    this.pendingStatFevers = 0;
    this.peakMultiplierThisRun = 1;
    this.score = 0;
    this.stage = startStage;
    this.lives =
      this.hasDailyMod('glassCannon') || this.hasMutator('glassBalls')
        ? 2
        : STARTING_LIVES;
    this.combo = 0;
    this.maxCombo = 1;
    this.stageComboPeak = 1;
    this.comboDecayTimer = 0;
    this.lastMultMilestone = 1;
    this.lastComboMilestone = 28;
    this.edgeGlowAlpha = 0;
    this.dropsSinceLast = 0;
    this.activePerks = {};
    if (this.hasDailyMod('overclocked')) {
      this.activePerks.overclock = 1;
    }
    if (this.hasDailyMod('arcSurge')) {
      this.activePerks.arcCapacitor = 1;
    }
    this.pendingPerkChoices = [];
    this.pendingStageClearData = null;
    this.killCamTimer = 0;
    this.arcCounter = 0;
    this.feverMeter = 0;
    this.feverTimer = 0;
    this.feverGraceTimer = 0;
    this.laserTimer = 0;
    this.wideTimer = 0;
    this.slowTimer = 0;
    this.fireballTimer = 0;
    this.shrinkTimer = 0;
    this.freezeTimer = 0;
    this.invertTimer = 0;
    this.turboTimer = 0;
    this.chronoTimer = 0;
    this.runCoinsEarned = 0;
    this.hasRevivedThisRun = false;
    this.doubleCoinsClaimed = false;
    this.powerCooldowns = [0, 0, 0];
    this.powerBadgePop = [0, 0, 0];
    notifyGameplayStart();
    this.shieldCharges = 0;
    this.shieldFlash = 0;
    this.shakeTrauma = 0;
    this.hitstopTimer = 0;
    this.stageClearSummary = null;
    this.stageClearTimer = 0;
    this.paddle = this.createPaddle();
    this.runStats = {
      bricksBroken: 0,
      bossesDefeated: 0,
      powerUpsCollected: 0,
      prismSplitCount: 0,
      feverTriggers: 0,
      maxCombo: 1,
    };
    this.clearFxPools();
    this.loadStage(startStage);
    this.mode = 'PLAYING';
    this.emitHud(true);
  }

  private loadStage(stageNum: number): void {
    this.stage = stageNum;
    this.combo = 0;
    this.stageComboPeak = 1;
    this.comboDecayTimer = 0;
    this.lastMultMilestone = 1;
    this.lastComboMilestone = 28;
    this.capsules = [];
    this.projectiles = [];
    this.lightningArcs = [];
    this.coinDrops = [];
    this.comets = [];
    this.powerBeams = [];
    this.singularities = [];
    this.bossHpMilestones.clear();
    this.paddle.x = ARENA_WIDTH / 2;
    this.paddle.vx = 0;
    this.paddle.squash = 0;
    this.paddle.laserCooldown = 0;
    this.paddle.dashTimer = 0;
    this.paddle.ghosts = [];
    this.paddle.targetWidth = this.getEffectivePaddleWidth();
    this.paddle.width = this.paddle.targetWidth;

    // Aegis Generator perk grants shield charges each stage
    const aegisStacks = this.activePerks.aegisGen ?? 0;
    if (aegisStacks > 0) {
      this.shieldCharges = Math.min(3, Math.max(this.shieldCharges, aegisStacks));
    }

    if (this.runMode === 'bossRush') {
      this.bricks = buildStageBricks(stageNum, true);
      this.boss = createBossRushBoss(stageNum);
      this.triggerAnnouncement(
        `${ENGINE_I18N[this.locale].wave} ${stageNum} · ${this.boss.name}`,
        PALETTE.coral,
        2.3,
      );
      this.audio.bossWarning();
      this.addShake(0.35);
      if (this.shieldCharges === 0) this.shieldCharges = 1;
    } else if (this.runMode === 'daily' && this.dailyChallenge) {
      const ch = this.dailyChallenge;
      const dailyBoss = isDailyBossStage(stageNum);
      const patternIdx =
        ch.patternOrder[(stageNum - 1) % ch.patternOrder.length];
      this.bricks = buildStageBricks(stageNum, {
        forceBossLayout: dailyBoss,
        patternIndexOverride: dailyBoss ? undefined : patternIdx,
        prismStorm: this.hasDailyMod('prismStorm'),
        ironWall: this.hasDailyMod('ironWall'),
        seed: ch.seed,
      });

      if (dailyBoss) {
        this.boss = createDailyBoss(
          stageNum,
          ch.seed,
          this.hasDailyMod('ironWall'),
        );
        this.triggerAnnouncement(
          `${ENGINE_I18N[this.locale].dailyBoss} · ${this.boss.name}`,
          PALETTE.goldBright,
          2.3,
        );
        this.audio.bossWarning();
        this.addShake(0.35);
        if (this.shieldCharges === 0) this.shieldCharges = 1;
      } else {
        this.boss = null;
        this.triggerAnnouncement(
          `${ENGINE_I18N[this.locale].dailyStage} ${stageNum} · ${ch.scoreMultiplier}x`,
          '#34D399',
          1.7,
        );
      }
    } else {
      const progress = recordStageReached(stageNum);
      this.onProgressionChange(progress.data);
      if (stageNum >= 10) this.awardMedal('stageFive');
      this.bricks = buildStageBricks(stageNum).map((b) => {
        if (this.hasMutator('armoredSurge') && b.kind === 'standard') {
          return {
            ...b,
            hp: b.hp + 1,
            maxHp: b.maxHp + 1,
            scoreValue: b.scoreValue + 25,
          };
        }
        return b;
      });

      if (isBossStage(stageNum)) {
        this.boss = createBoss(stageNum);
        this.triggerAnnouncement(
          `${ENGINE_I18N[this.locale].bossStage} · ${this.boss.name}`,
          PALETTE.coral,
          2.3,
        );
        this.audio.bossWarning();
        this.addShake(0.35);
        if (this.shieldCharges === 0) this.shieldCharges = 1;
      } else {
        this.boss = null;
        this.triggerAnnouncement(
          `${ENGINE_I18N[this.locale].stage} ${stageNum}`,
          PALETTE.cyan,
          1.5,
        );
      }
    }

    this.balls = this.spawnStartingBalls();
    this.emitHud(true);
  }

  public selectPerk(perkId: PerkId): void {
    if (this.mode !== 'PERK_DRAFT') return;
    this.audio.unlock();
    this.audio.perkPick();
    this.activePerks[perkId] = (this.activePerks[perkId] ?? 0) + 1;

    if (perkId === 'aegisGen') {
      this.shieldCharges = Math.min(3, this.shieldCharges + 1);
    } else if (perkId === 'kineticFrame') {
      this.paddle.targetWidth =
        this.wideTimer > 0 ? this.getWidePaddleWidth() : this.getBasePaddleWidth();
    }

    this.pendingPerkChoices = [];
    const summary = this.pendingStageClearData;
    this.pendingStageClearData = null;

    if (summary) {
      this.stageClearSummary = summary;
      this.stageClearTimer = STAGE_CLEAR_AUTO_DELAY;
      this.mode = 'STAGE_CLEAR';
    } else {
      this.loadStage(this.stage + 1);
      this.mode = 'PLAYING';
    }
    this.emitHud(true);
  }

  public advanceNextStage(): void {
    if (this.mode !== 'STAGE_CLEAR') return;
    this.audio.unlock();
    this.audio.uiClick();
    this.stageClearSummary = null;
    this.stageClearTimer = 0;
    this.loadStage(this.stage + 1);
    this.mode = 'PLAYING';
    this.emitHud(true);
  }

  public togglePause(): void {
    if (this.mode === 'PLAYING') {
      this.flushLifetimeStats();
      this.mode = 'PAUSED';
      this.heldKeys.clear();
      this.pointerDown = false;
      this.activeTouchId = null;
      this.audio.uiClick();
      notifyGameplayStop();
      this.emitHud(true);
    } else if (this.mode === 'PAUSED') {
      this.mode = 'PLAYING';
      this.lastTime = performance.now();
      this.audio.uiClick();
      notifyGameplayStart();
      this.emitHud(true);
    }
  }

  public returnToTitle(): void {
    this.flushLifetimeStats();
    this.audio.uiClick();
    this.heldKeys.clear();
    this.pointerDown = false;
    this.activeTouchId = null;
    notifyGameplayStop();
    this.setupTitleDemo();
    this.emitHud(true);
  }

  public setMuted(muted: boolean): void {
    this.audio.unlock();
    this.audio.setMuted(muted);
    if (!muted) this.audio.uiClick();
    this.emitHud(true);
  }

  public setMusicMuted(muted: boolean): void {
    this.audio.unlock();
    this.audio.setMusicMuted(muted);
    if (!muted) this.audio.uiClick();
    this.emitHud(true);
  }

  public setHighScore(score: number): void {
    this.highScore = Math.max(this.highScore, score);
    this.emitHud(true);
  }

  public triggerLaunchOrFire(): void {
    this.audio.unlock();
    if (this.mode === 'PLAYING') {
      this.pendingAction = true;
    }
  }

  public triggerDash(): void {
    this.audio.unlock();
    if (this.mode === 'PLAYING') {
      if (
        this.freezeTimer > 0 ||
        this.paddle.dashCooldown > 0 ||
        this.paddle.dashTimer > 0
      ) {
        this.haptic([6, 28, 6]);
        return;
      }
      this.pendingDash = true;
    }
  }

  private triggerAnnouncement(text: string, color: string, duration = 1.9): void {
    this.announcement = { id: allocId(), text, color };
    this.announcementTimer = duration;
  }

  private addShake(amount: number): void {
    this.shakeTrauma = Math.min(1, this.shakeTrauma + amount * this.shakeIntensity);
  }

  private addHitstop(seconds: number): void {
    this.hitstopTimer = Math.max(this.hitstopTimer, seconds);
  }

  private chargeFever(amount: number): void {
    if (this.feverTimer > 0) return;
    const thermalStacks = this.activePerks.thermalCharge ?? 0;
    const dailyMult = this.hasDailyMod('solarFever') ? 1.5 : 1;
    const boosted = amount * (1 + thermalStacks * 0.35) * dailyMult;
    this.feverGraceTimer = 3.5;
    this.feverMeter = Math.min(100, this.feverMeter + boosted);
    if (this.feverMeter >= 100) {
      this.activateFever();
    }
  }

  private activateFever(): void {
    this.feverMeter = 100;
    this.feverTimer = this.getFeverDuration();
    this.runStats.feverTriggers++;
    this.pendingStatFevers++;
    if (this.runStats.feverTriggers >= 4) this.awardMedal('feverBreaker');
    this.audio.feverStart();
    this.addHitstop(0.055);
    this.triggerMilestoneCelebration(
      ENGINE_I18N[this.locale].feverOverdrive,
      PALETTE.goldBright,
      1.0,
      PALETTE.coral,
    );
    this.emitHud(true);
  }

  private spawnLightning(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string = PALETTE.cyanBright,
  ): void {
    const segments = 5;
    const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }];
    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const jitter = 14;
      pts.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter * 2,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter * 2,
      });
    }
    pts.push({ x: x2, y: y2 });
    this.lightningArcs.push({
      points: pts,
      color,
      life: 0.24,
      maxLife: 0.24,
    });
  }

  private triggerChainLightning(
    originX: number,
    originY: number,
    maxTargets: number,
    damage: number,
    color: string = PALETTE.cyanBright,
  ): void {
    const candidates = this.bricks
      .filter((b) => b.kind !== 'bumper')
      .map((b) => ({
        b,
        dist: Math.hypot(b.x + b.w / 2 - originX, b.y + b.h / 2 - originY),
      }))
      .filter((item) => item.dist <= 200)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, maxTargets);

    if (candidates.length === 0) return;
    this.audio.lightning();

    let prevX = originX;
    let prevY = originY;
    for (const { b } of candidates) {
      const tx = b.x + b.w / 2;
      const ty = b.y + b.h / 2;
      this.spawnLightning(prevX, prevY, tx, ty, color);
      this.damageBrick(b, damage, tx, ty, true, false, undefined, true);
      prevX = tx;
      prevY = ty;
    }
  }

  private spawnParticles(
    x: number,
    y: number,
    color: string,
    count: number,
    speed = 210,
    shape: Particle['shape'] = 'shard',
  ): void {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.35 + Math.random() * 0.85) * speed;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 8;
      p.y = y + (Math.random() - 0.5) * 8;
      p.vx = Math.cos(angle) * mag;
      p.vy = Math.sin(angle) * mag - 25;
      p.size =
        shape === 'spark'
          ? 2.5 + Math.random() * 2.5
          : 3.5 + Math.random() * 4.5;
      p.maxLife = 0.28 + Math.random() * 0.34;
      p.life = p.maxLife;
      p.color = color;
      p.shape = shape;
      p.rot = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 14;
      p.gravity = shape === 'spark' ? 120 : 280;
      spawned++;
    }
  }

  private spawnShockwave(
    x: number,
    y: number,
    color: string,
    maxRadius = 68,
    lineWidth = 2.5,
  ): void {
    for (const s of this.shockwaves) {
      if (s.active) continue;
      s.active = true;
      s.x = x;
      s.y = y;
      s.radius = 6;
      s.maxRadius = maxRadius;
      s.maxLife = 0.34;
      s.life = s.maxLife;
      s.color = color;
      s.lineWidth = lineWidth;
      return;
    }
  }

  private spawnFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    scale = 1,
  ): void {
    for (const f of this.floatingTexts) {
      if (f.active) continue;
      f.active = true;
      f.x = x;
      f.y = y;
      f.vy = -52;
      f.text = text;
      f.color = color;
      f.maxLife = 0.72;
      f.life = f.maxLife;
      f.scale = scale;
      return;
    }
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerUp);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    if (this.canvas.parentElement) {
      this.resizeObserver.observe(this.canvas.parentElement);
    }
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerUp);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
  }

  private handleResize(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);

    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;

    const coarse =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(pointer: coarse)').matches ?? false);
    const touchPoints =
      typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
    const isTouch = coarse || (w < 900 && touchPoints);
    this.isTouchLayout = isTouch;
    const isPortrait = h > w;

    const padX = w < 640 ? 4 : isTouch ? 12 : 20;
    const topReserve = isTouch && isPortrait ? 64 : w < 640 ? 42 : 16;
    const bottomReserve = isTouch && isPortrait ? 132 : isTouch ? 16 : 16;
    const scaleX = (w - padX * 2) / ARENA_WIDTH;
    const scaleY = (h - topReserve - bottomReserve) / ARENA_HEIGHT;
    this.scale = Math.max(0.2, Math.min(scaleX, scaleY));
    this.offsetX = (w - ARENA_WIDTH * this.scale) / 2;
    const availH = h - topReserve - bottomReserve;
    this.offsetY =
      isTouch && isPortrait
        ? topReserve + Math.max(0, (availH - ARENA_HEIGHT * this.scale) * 0.35)
        : (h - ARENA_HEIGHT * this.scale) / 2;
  }

  private clientToArenaX(clientX: number): number {
    const rect = this.canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    return (localX - this.offsetX) / this.scale;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
    ) {
      return;
    }

    const code = e.code;
    if (
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ArrowUp' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }

    this.audio.unlock();

    if (code === 'KeyM' && !e.repeat) {
      this.setMuted(!this.audio.isMuted());
      return;
    }

    if (code === 'KeyN' && !e.repeat) {
      this.setMusicMuted(!this.audio.isMusicMuted());
      return;
    }

    if ((code === 'Escape' || code === 'KeyP') && !e.repeat) {
      if (this.mode === 'PLAYING' || this.mode === 'PAUSED') {
        this.togglePause();
      }
      return;
    }

    if (this.mode === 'STAGE_CLEAR' && !e.repeat) {
      if (code === 'Space' || code === 'Enter') {
        this.advanceNextStage();
      }
      return;
    }

    if (this.mode === 'PLAYING' && this.killCamTimer <= 0) {
      if (
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'KeyA' ||
        code === 'KeyD'
      ) {
        this.lastInputSource = 'keyboard';
        this.heldKeys.add(code);
        if (code === 'ArrowLeft' || code === 'KeyA') this.lastFacingDir = -1;
        else this.lastFacingDir = 1;
      } else if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        if (!e.repeat) this.pendingAction = true;
        this.heldKeys.add(code);
      } else if (
        (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyE') &&
        !e.repeat
      ) {
        this.pendingDash = true;
      } else if (code === 'Digit1' && !e.repeat) {
        this.triggerPowerSlot(0);
      } else if (code === 'Digit2' && !e.repeat) {
        this.triggerPowerSlot(1);
      } else if (code === 'Digit3' && !e.repeat) {
        this.triggerPowerSlot(2);
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private handleWindowBlur = (): void => {
    this.heldKeys.clear();
    this.pointerDown = false;
    this.pointerActive = false;
    this.activeTouchId = null;
    if (this.mode === 'PLAYING') {
      this.mode = 'PAUSED';
      this.emitHud(true);
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') {
      if (this.activeTouchId === e.pointerId) {
        const deltaClient = e.clientX - this.lastTouchClientX;
        this.lastTouchClientX = e.clientX;
        const rawDelta = deltaClient / Math.max(0.2, this.scale);
        const deltaArena = this.invertTimer > 0 ? -rawDelta : rawDelta;
        this.pointerLogicalX = clamp(
          this.pointerLogicalX + deltaArena * 1.15,
          WALL_PAD,
          ARENA_WIDTH - WALL_PAD,
        );
        if (Math.abs(deltaArena) > 1.2) {
          this.lastFacingDir = deltaArena < 0 ? -1 : 1;
        }
        this.pointerActive = true;
        this.lastInputSource = 'pointer';
      }
      return;
    }

    const rawNextX = this.clientToArenaX(e.clientX);
    const nextX =
      this.invertTimer > 0
        ? clamp(ARENA_WIDTH - rawNextX, WALL_PAD, ARENA_WIDTH - WALL_PAD)
        : rawNextX;
    const dx = nextX - this.pointerLogicalX;
    if (Math.abs(dx) > 1.2) {
      this.lastFacingDir = dx < 0 ? -1 : 1;
    }
    this.pointerLogicalX = nextX;
    this.pointerActive = true;
    this.lastInputSource = 'pointer';
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.audio.unlock();

    if (e.pointerType === 'touch') {
      this.activeTouchId = e.pointerId;
      this.lastTouchClientX = e.clientX;
      this.pointerLogicalX = this.paddle.x;
      this.pointerActive = true;
      this.pointerDown = true;
      this.lastInputSource = 'pointer';

      const now = performance.now();
      if (this.mode === 'PLAYING' && this.killCamTimer <= 0) {
        if (now - this.lastTapTime < 280 && !this.balls.some((b) => b.stuck)) {
          this.pendingDash = true;
        } else {
          this.pendingAction = true;
        }
      }
      this.lastTapTime = now;
      return;
    }

    this.pointerLogicalX = this.clientToArenaX(e.clientX);
    this.pointerActive = true;
    this.pointerDown = true;
    this.lastInputSource = 'pointer';

    if (this.mode === 'PLAYING' && this.killCamTimer <= 0) {
      this.pendingAction = true;
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.pointerType === 'touch' && e.pointerId === this.activeTouchId) {
      this.activeTouchId = null;
    }
    this.pointerDown = false;
  };

  private loop = (now: number): void => {
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), 0.05);
    this.elapsed += dt;

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    this.audio.updateMusic(dt, {
      playing: this.mode === 'PLAYING',
      combo: this.combo,
      fever: this.feverTimer > 0,
      boss: Boolean(this.boss),
      bossPhase2: this.boss?.phase === 2,
      killCam: this.killCamTimer > 0,
    });

    if (this.announcementTimer > 0) {
      this.announcementTimer = Math.max(0, this.announcementTimer - dt);
      if (this.announcementTimer === 0) this.announcement = null;
    }
    if (this.recentMedalTimer > 0) {
      this.recentMedalTimer = Math.max(0, this.recentMedalTimer - dt);
      if (this.recentMedalTimer === 0) this.recentMedal = null;
    }
    if (this.recentHazardDropTimer > 0) {
      this.recentHazardDropTimer = Math.max(0, this.recentHazardDropTimer - dt);
      if (this.recentHazardDropTimer === 0) this.recentHazardDrop = null;
    }

    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.15);
    this.gridPulse = Math.max(0, this.gridPulse - dt * 2.4);
    this.screenFlash = Math.max(0, this.screenFlash - dt * 4.2);
    this.edgeGlowAlpha = Math.max(0, this.edgeGlowAlpha - dt * 1.4);
    this.shieldFlash = Math.max(0, this.shieldFlash - dt * 3.8);

    // Slow-motion kill cam finale on boss defeat!
    if (this.mode === 'PLAYING' && this.killCamTimer > 0) {
      this.killCamTimer = Math.max(0, this.killCamTimer - dt);
      const progress = 1 - this.killCamTimer / KILL_CAM_DURATION;
      const slowDt = dt * (0.18 + progress * 0.45);
      this.updateFxPools(slowDt);

      this.killCamBlastTimer -= dt;
      if (this.killCamBlastTimer <= 0) {
        this.killCamBlastTimer = 0.19;
        const bx = this.killCamOrigin.x + (Math.random() - 0.5) * 140;
        const by = this.killCamOrigin.y + (Math.random() - 0.5) * 70;
        this.spawnShockwave(bx, by, progress > 0.5 ? PALETTE.goldBright : PALETTE.coral, 140, 4);
        this.spawnParticles(bx, by, PALETTE.goldBright, 16, 300, 'spark');
        this.spawnParticles(bx, by, PALETTE.coral, 12, 260, 'shard');
        this.spawnLightning(
          this.killCamOrigin.x,
          this.killCamOrigin.y,
          bx,
          by,
          PALETTE.goldBright,
        );
        this.addShake(0.32);
      }

      if (this.killCamTimer <= 0) {
        this.finishKillCam();
      } else {
        this.emitHudThrottled(dt);
      }
      return;
    }

    this.updateFxPools(dt);

    if (this.mode === 'TITLE_MENU') {
      this.updateTitleDemo(dt);
      return;
    }

    if (this.mode === 'STAGE_CLEAR') {
      this.stageClearTimer = Math.max(0, this.stageClearTimer - dt);
      if (this.stageClearTimer <= 0) {
        this.advanceNextStage();
      } else {
        this.emitHudThrottled(dt);
      }
      return;
    }

    if (this.mode !== 'PLAYING') {
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    if (this.laserTimer > 0) this.laserTimer = Math.max(0, this.laserTimer - dt);
    if (this.wideTimer > 0) {
      this.wideTimer = Math.max(0, this.wideTimer - dt);
      if (this.wideTimer === 0) {
        this.paddle.targetWidth = this.getEffectivePaddleWidth();
      }
    }
    if (this.shrinkTimer > 0) {
      this.shrinkTimer = Math.max(0, this.shrinkTimer - dt);
      if (this.shrinkTimer === 0) {
        this.paddle.targetWidth = this.getEffectivePaddleWidth();
      }
    }
    if (this.freezeTimer > 0) this.freezeTimer = Math.max(0, this.freezeTimer - dt);
    if (this.invertTimer > 0) this.invertTimer = Math.max(0, this.invertTimer - dt);
    if (this.turboTimer > 0) this.turboTimer = Math.max(0, this.turboTimer - dt);
    if (this.slowTimer > 0) this.slowTimer = Math.max(0, this.slowTimer - dt);
    if (this.fireballTimer > 0) this.fireballTimer = Math.max(0, this.fireballTimer - dt);
    if (this.chronoTimer > 0) this.chronoTimer = Math.max(0, this.chronoTimer - dt);

    for (let i = 0; i < this.equippedPowers.length; i++) {
      const prev = this.powerCooldowns[i] ?? 0;
      if (prev > 0) {
        const next = Math.max(0, prev - dt);
        this.powerCooldowns[i] = next;
        if (next === 0) {
          this.powerBadgePop[i] = 1;
        }
      }
      if ((this.powerBadgePop[i] ?? 0) > 0) {
        this.powerBadgePop[i] = Math.max(0, this.powerBadgePop[i] - dt * 2.8);
      }
    }

    if (this.feverTimer > 0) {
      this.feverTimer = Math.max(0, this.feverTimer - dt);
      this.feverMeter = (this.feverTimer / this.getFeverDuration()) * 100;
      if (this.feverTimer === 0) this.feverMeter = 0;
    } else if (this.feverGraceTimer > 0) {
      this.feverGraceTimer -= dt;
    } else if (this.feverMeter > 0) {
      this.feverMeter = Math.max(0, this.feverMeter - dt * 2.2);
    }

    if (this.comboDecayTimer > 0) {
      this.comboDecayTimer -= dt;
      if (this.comboDecayTimer <= 0) {
        this.combo = 0;
        this.lastMultMilestone = 1;
        this.lastComboMilestone = 28;
      }
    }

    this.updatePaddle(dt);
    this.updateBalls(dt);
    if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
    this.updateComets(dt);
    if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
    this.updatePowerEffects(dt);
    if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
    this.updateBricks(dt);
    this.updateBoss(dt);
    if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
    this.updateCapsules(dt);
    if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
    this.updateCoins(dt);
    if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
    this.updateProjectiles(dt);
    if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
    this.checkStageClear();

    this.emitHudThrottled(dt);
  }

  private finishKillCam(): void {
    this.pendingPerkChoices = rollPerkDraft(this.activePerks, 3);
    this.mode = 'PERK_DRAFT';
    this.emitHud(true);
  }

  private updateTitleDemo(dt: number): void {
    const targetBall = this.balls.reduce(
      (best, b) => (b.vy > 0 && b.y > best.y ? b : best),
      this.balls[0],
    );
    if (targetBall) {
      const targetX = clamp(
        targetBall.x,
        WALL_PAD + this.paddle.width / 2,
        ARENA_WIDTH - WALL_PAD - this.paddle.width / 2,
      );
      const prevX = this.paddle.x;
      this.paddle.x += (targetX - this.paddle.x) * Math.min(1, dt * 8);
      this.paddle.vx = (this.paddle.x - prevX) / Math.max(0.001, dt);
    }
    this.paddle.squash = Math.max(0, this.paddle.squash - dt * 5);

    for (const ball of this.balls) {
      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > BALL_TRAIL_LEN) ball.trail.shift();

      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      if (ball.x - ball.radius < WALL_PAD) {
        ball.x = WALL_PAD + ball.radius;
        ball.vx = Math.abs(ball.vx);
      } else if (ball.x + ball.radius > ARENA_WIDTH - WALL_PAD) {
        ball.x = ARENA_WIDTH - WALL_PAD - ball.radius;
        ball.vx = -Math.abs(ball.vx);
      }
      if (ball.y - ball.radius < TOP_WALL) {
        ball.y = TOP_WALL + ball.radius;
        ball.vy = Math.abs(ball.vy);
      }
      if (
        ball.vy > 0 &&
        ball.y + ball.radius >= this.paddle.y - this.paddle.height / 2 &&
        ball.y - ball.radius <= this.paddle.y + this.paddle.height / 2 &&
        ball.x >= this.paddle.x - this.paddle.width / 2 - 6 &&
        ball.x <= this.paddle.x + this.paddle.width / 2 + 6
      ) {
        ball.y = this.paddle.y - this.paddle.height / 2 - ball.radius;
        const offset = clamp(
          (ball.x - this.paddle.x) / (this.paddle.width / 2),
          -1,
          1,
        );
        const angle = offset * 0.95;
        ball.vx = Math.sin(angle) * ball.baseSpeed;
        ball.vy = -Math.cos(angle) * ball.baseSpeed;
        this.paddle.squash = 0.8;
        this.spawnParticles(ball.x, ball.y + 4, this.getSkin().ballTrail, 5, 110, 'spark');
      }
      if (ball.y > ARENA_HEIGHT + 20) {
        ball.y = this.paddle.y - 40;
        ball.x = this.paddle.x;
        ball.vy = -Math.abs(ball.vy);
      }

      for (const b of this.bricks) {
        const cx = clamp(ball.x, b.x, b.x + b.w);
        const cy = clamp(ball.y, b.y, b.y + b.h);
        const dx = ball.x - cx;
        const dy = ball.y - cy;
        if (dx * dx + dy * dy <= ball.radius * ball.radius) {
          if (Math.abs(dx) > Math.abs(dy)) ball.vx = -ball.vx;
          else ball.vy = -ball.vy;
          b.flash = 0.9;
          this.spawnParticles(cx, cy, b.color, 4, 100, 'spark');
          break;
        }
      }
    }

    for (const b of this.bricks) {
      b.flash = Math.max(0, b.flash - dt * 3.5);
    }
  }

  private updatePaddle(dt: number): void {
    const p = this.paddle;
    const prevX = p.x;

    p.width += (p.targetWidth - p.width) * Math.min(1, dt * 10);
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);

    for (let i = p.ghosts.length - 1; i >= 0; i--) {
      p.ghosts[i].life -= dt;
      if (p.ghosts[i].life <= 0) p.ghosts.splice(i, 1);
    }

    const minX = WALL_PAD + p.width / 2;
    const maxX = ARENA_WIDTH - WALL_PAD - p.width / 2;

    let moveDir = 0;
    if (this.heldKeys.has('ArrowLeft') || this.heldKeys.has('KeyA')) moveDir -= 1;
    if (this.heldKeys.has('ArrowRight') || this.heldKeys.has('KeyD')) moveDir += 1;
    if (this.invertTimer > 0) moveDir = -moveDir;

    if (this.freezeTimer > 0) {
      // Paddle is temporarily locked in place
      p.dashTimer = 0;
      this.pendingDash = false;
      this.pointerLogicalX = p.x;
    } else {
      if (this.pendingDash && p.dashCooldown <= 0 && p.dashTimer <= 0) {
        let dir = moveDir;
        if (dir === 0 && this.lastInputSource === 'pointer') {
          const diff = this.pointerLogicalX - p.x;
          if (Math.abs(diff) > 12) dir = diff < 0 ? -1 : 1;
        }
        if (dir === 0) dir = this.lastFacingDir || 1;
        p.dashDir = dir;
        p.dashTimer = DASH_DURATION;
        p.dashCooldown = this.getDashCooldownDuration();
        p.flash = 0.85;
        p.squash = 0.6;
        this.audio.dash();
        this.haptic(14);
        this.addShake(0.11);
        this.spawnParticles(p.x, p.y, this.getSkin().paddleCore, 12, 220, 'spark');
      }
      this.pendingDash = false;

      if (p.dashTimer > 0) {
        p.dashTimer = Math.max(0, p.dashTimer - dt);
        p.ghosts.push({
          x: p.x,
          y: p.y,
          width: p.width,
          life: 0.2,
          maxLife: 0.2,
        });
        p.x += p.dashDir * PADDLE_DASH_SPEED * dt;
        this.pointerLogicalX = p.x;
      } else if (moveDir !== 0) {
        this.lastInputSource = 'keyboard';
        p.x += moveDir * PADDLE_KEY_SPEED * dt;
      } else if (this.lastInputSource === 'pointer' && this.pointerActive) {
        const target = clamp(this.pointerLogicalX, minX, maxX);
        const lerpFactor = Math.min(1, dt * 28);
        p.x += (target - p.x) * lerpFactor;
      }
    }

    p.x = clamp(p.x, minX, maxX);
    p.vx = (p.x - prevX) / Math.max(0.001, dt);
    p.squash = Math.max(0, p.squash - dt * 5.2);
    p.flash = Math.max(0, p.flash - dt * 5.5);
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.laserCooldown = Math.max(0, p.laserCooldown - dt);

    const holdingFire =
      this.heldKeys.has('Space') ||
      this.heldKeys.has('ArrowUp') ||
      this.heldKeys.has('KeyW') ||
      this.pointerDown;

    let launchedAny = false;
    if (this.pendingAction) {
      for (const ball of this.balls) {
        if (ball.stuck) {
          ball.stuck = false;
          const base = this.getCurrentBallTargetSpeed(ball);
          const dir = this.getLaunchVector();
          ball.vx = dir.vx * base;
          ball.vy = dir.vy * base;
          ball.spin = clamp(p.vx / 620, -0.8, 0.8);
          normalizeBallVelocity(ball, base);
          ball.flash = 0.8;
          this.spawnParticles(ball.x, ball.y + 4, this.getSkin().ballFill, 8, 150, 'spark');
          launchedAny = true;
        }
      }
      if (launchedAny) {
        this.audio.launch();
        p.squash = 0.65;
      }
    }

    const triStacks = this.activePerks.triBeam ?? 0;
    const laserCd = Math.max(0.11, 0.2 * Math.pow(0.85, triStacks));

    if (
      !launchedAny &&
      this.laserTimer > 0 &&
      (this.pendingAction || holdingFire) &&
      p.laserCooldown <= 0
    ) {
      this.fireLasers();
      p.laserCooldown = laserCd;
    }

    this.pendingAction = false;
  }

  private fireLasers(): void {
    const p = this.paddle;
    const offset = p.width * 0.36;
    const leftX = p.x - offset;
    const rightX = p.x + offset;
    const y = p.y - p.height / 2 - 12;
    const triStacks = this.activePerks.triBeam ?? 0;
    const dmg = 1 + (this.activePerks.overclock ? 1 : 0);

    this.projectiles.push(
      {
        id: allocId(),
        owner: 'player',
        x: leftX,
        y,
        vx: 0,
        vy: -760,
        w: 4.5,
        h: 22,
        color: PALETTE.coral,
        damage: dmg,
      },
      {
        id: allocId(),
        owner: 'player',
        x: rightX,
        y,
        vx: 0,
        vy: -760,
        w: 4.5,
        h: 22,
        color: PALETTE.coral,
        damage: dmg,
      },
    );

    if (triStacks > 0) {
      this.projectiles.push({
        id: allocId(),
        owner: 'player',
        x: p.x,
        y: y - 4,
        vx: 0,
        vy: -860,
        w: 6,
        h: 26,
        color: PALETTE.goldBright,
        damage: dmg + (triStacks >= 2 ? 1 : 0),
      });
    }

    p.squash = 0.28;
    this.audio.laser();
    this.spawnParticles(leftX, y, PALETTE.coralBright, 2, 70, 'spark');
    this.spawnParticles(rightX, y, PALETTE.coralBright, 2, 70, 'spark');
  }

  private updateBalls(dt: number): void {
    const survive: Ball[] = [];

    for (const ball of this.balls) {
      ball.flash = Math.max(0, ball.flash - dt * 5);

      if (ball.stuck) {
        const halfW = this.paddle.width / 2 - ball.radius;
        ball.x = clamp(
          this.paddle.x + ball.stuckOffset,
          this.paddle.x - halfW,
          this.paddle.x + halfW,
        );
        ball.y = this.paddle.y - this.paddle.height / 2 - ball.radius - 1;
        ball.trail.length = 0;
        ball.spin = 0;
        survive.push(ball);
        continue;
      }

      // Magnus ball spin curve!
      if (Math.abs(ball.spin) > 0.02) {
        ball.vx += ball.spin * 185 * dt;
        ball.spin *= Math.pow(0.45, dt);
      }

      // Zero Gravity mutator adds gentle floaty lateral wave
      if (this.hasMutator('zeroGravity')) {
        ball.vx += Math.sin(this.elapsed * 3.2 + ball.id * 1.7) * 58 * dt;
      }

      const targetSpeed = this.getCurrentBallTargetSpeed(ball);
      const curSpeed = Math.hypot(ball.vx, ball.vy);
      const blended = curSpeed + (targetSpeed - curSpeed) * Math.min(1, dt * 8);
      normalizeBallVelocity(ball, blended);

      ball.trail.push({ x: ball.x, y: ball.y });
      if (ball.trail.length > BALL_TRAIL_LEN) ball.trail.shift();

      const totalMove = blended * dt;
      const steps = Math.max(1, Math.ceil(totalMove / (ball.radius * 0.62)));
      const subDt = dt / steps;
      let lost = false;

      for (let s = 0; s < steps; s++) {
        ball.x += ball.vx * subDt;
        ball.y += ball.vy * subDt;

        if (ball.x - ball.radius < WALL_PAD) {
          ball.x = WALL_PAD + ball.radius;
          ball.vx = Math.abs(ball.vx);
          ball.spin *= -0.6;
          this.audio.wallHit();
          this.spawnParticles(ball.x - ball.radius, ball.y, this.getSkin().ballTrail, 4, 110, 'spark');
        } else if (ball.x + ball.radius > ARENA_WIDTH - WALL_PAD) {
          ball.x = ARENA_WIDTH - WALL_PAD - ball.radius;
          ball.vx = -Math.abs(ball.vx);
          ball.spin *= -0.6;
          this.audio.wallHit();
          this.spawnParticles(ball.x + ball.radius, ball.y, this.getSkin().ballTrail, 4, 110, 'spark');
        }

        if (ball.y - ball.radius < TOP_WALL) {
          ball.y = TOP_WALL + ball.radius;
          ball.vy = Math.abs(ball.vy);
          this.audio.wallHit();
          this.spawnParticles(ball.x, ball.y - ball.radius, this.getSkin().ballTrail, 4, 110, 'spark');
        }

        const shieldY = ARENA_HEIGHT - 16;
        if (this.shieldCharges > 0 && ball.vy > 0 && ball.y + ball.radius >= shieldY) {
          ball.y = shieldY - ball.radius;
          ball.vy = -Math.abs(ball.vy);
          normalizeBallVelocity(ball, targetSpeed);
          this.shieldCharges = Math.max(0, this.shieldCharges - 1);
          this.shieldFlash = 1;
          ball.flash = 1;
          this.audio.shieldBounce();
          this.addShake(0.24);
          this.spawnShockwave(ball.x, shieldY, PALETTE.cyanBright, 90, 3);
          this.spawnParticles(ball.x, shieldY, PALETTE.cyanBright, 16, 220, 'spark');
          this.spawnFloatingText(
            ball.x,
            shieldY - 22,
            ENGINE_I18N[this.locale].shieldSave,
            PALETTE.cyanBright,
            0.95,
          );
          continue;
        }

        if (ball.y - ball.radius > ARENA_HEIGHT + 12) {
          lost = true;
          break;
        }

        if (this.collideBallWithPaddle(ball, targetSpeed)) {
          continue;
        }

        this.collideBallWithBricks(ball);
        if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;

        if (this.boss) {
          this.collideBallWithBoss(ball);
          if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
        }
      }

      if (!lost) survive.push(ball);
    }

    if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;

    // Preserve bonus balls spawned mid-tick by Prism Splitters
    const existingIds = new Set(survive.map((b) => b.id));
    for (const b of this.balls) {
      if (!existingIds.has(b.id) && b.y - b.radius <= ARENA_HEIGHT + 12) {
        if (b.flash > 0.85 && !b.stuck) survive.push(b);
      }
    }

    this.balls = survive;
    if (this.balls.length === 0) this.handleLifeLost();
  }

  private collideBallWithPaddle(ball: Ball, targetSpeed: number): boolean {
    const p = this.paddle;
    const halfW = p.width / 2;
    const halfH = p.height / 2;

    if (ball.vy <= 0) return false;
    if (
      ball.x + ball.radius < p.x - halfW - 2 ||
      ball.x - ball.radius > p.x + halfW + 2 ||
      ball.y + ball.radius < p.y - halfH ||
      ball.y - ball.radius > p.y + halfH
    ) {
      return false;
    }

    ball.y = p.y - halfH - ball.radius - 0.5;
    const hitOffset = clamp((ball.x - p.x) / halfW, -1, 1);
    const maxAngle = (62 * Math.PI) / 180;
    const english = clamp(p.vx / 950, -0.28, 0.28);
    const bounceAngle = clamp(hitOffset * maxAngle + english, -1.16, 1.16);

    ball.vx = Math.sin(bounceAngle) * targetSpeed;
    ball.vy = -Math.cos(bounceAngle) * targetSpeed;
    // Impart real Magnus spin proportional to paddle velocity
    ball.spin = clamp(p.vx / 520, -1, 1);
    normalizeBallVelocity(ball, targetSpeed);

    ball.baseSpeed = Math.min(680, Math.max(this.getBaseBallSpeed(), ball.baseSpeed + 2));

    p.squash = 1;
    p.flash = 0.75;
    ball.flash = 0.55;
    this.audio.paddleHit(0.9 + Math.abs(hitOffset) * 0.35);
    this.spawnParticles(ball.x, p.y - halfH, this.getSkin().paddleCore, 7, 150, 'spark');
    return true;
  }

  private collideBallWithBricks(ball: Ball): void {
    const piercing = this.isFireballActive();
    const overclock = this.activePerks.overclock ?? 0;

    for (let i = this.bricks.length - 1; i >= 0; i--) {
      const b = this.bricks[i];
      if (!b) continue;
      const cx = clamp(ball.x, b.x, b.x + b.w);
      const cy = clamp(ball.y, b.y, b.y + b.h);
      const dx = ball.x - cx;
      const dy = ball.y - cy;

      if (dx * dx + dy * dy > ball.radius * ball.radius) continue;

      if (piercing && b.kind !== 'bumper') {
        ball.flash = 0.9;
        this.spawnParticles(cx, cy, '#FB923C', 7, 180, 'spark');
        this.damageBrick(b, 4 + overclock, ball.x, ball.y, false, true, ball);
        if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
        continue;
      }

      const overlapX =
        ball.x < b.x
          ? ball.x + ball.radius - b.x
          : ball.x > b.x + b.w
            ? b.x + b.w - (ball.x - ball.radius)
            : Math.min(ball.x - b.x, b.x + b.w - ball.x) + ball.radius;
      const overlapY =
        ball.y < b.y
          ? ball.y + ball.radius - b.y
          : ball.y > b.y + b.h
            ? b.y + b.h - (ball.y - ball.radius)
            : Math.min(ball.y - b.y, b.y + b.h - ball.y) + ball.radius;

      if (overlapX < overlapY) {
        ball.vx = dx < 0 ? -Math.abs(ball.vx) : Math.abs(ball.vx);
        ball.x += dx < 0 ? -overlapX * 0.55 : overlapX * 0.55;
      } else {
        ball.vy = dy < 0 ? -Math.abs(ball.vy) : Math.abs(ball.vy);
        ball.y += dy < 0 ? -overlapY * 0.55 : overlapY * 0.55;
      }

      ball.flash = 0.65;
      const glassBonus =
        this.hasDailyMod('glassCannon') || this.hasMutator('glassBalls') ? 1 : 0;
      const hitDmg =
        (b.kind === 'armored' || b.kind === 'gold' ? 1 + overclock : 1) +
        glassBonus;
      this.damageBrick(b, hitDmg, ball.x, ball.y, false, false, ball);
      break;
    }
  }

  private damageBrick(
    brick: Brick,
    damage: number,
    hitX: number,
    hitY: number,
    fromExplosion = false,
    fromFireball = false,
    sourceBall?: Ball,
    fromLightning = false,
  ): void {
    const idx = this.bricks.indexOf(brick);
    if (idx === -1) return;

    if (brick.kind === 'bumper') {
      brick.flash = 1;
      this.audio.wallHit();
      this.spawnParticles(hitX, hitY, PALETTE.cyan, 5, 130, 'spark');
      return;
    }

    brick.hp -= damage;
    brick.flash = 1;

    if (brick.hp > 0) {
      this.audio.brickHit(Math.max(1, this.combo), false, brick.kind === 'gold');
      this.spawnParticles(hitX, hitY, brick.accent, 6, 140, 'spark');
      this.addShake(0.06);
      this.chargeFever(2.2);
      return;
    }

    this.bricks.splice(idx, 1);
    this.runStats.bricksBroken++;
    this.pendingStatBricks++;

    this.combo++;
    this.comboDecayTimer = 3.4;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    if (this.combo > this.stageComboPeak) this.stageComboPeak = this.combo;
    if (this.combo > this.runStats.maxCombo) this.runStats.maxCombo = this.combo;
    if (this.combo >= 45) this.awardMedal('comboSurge');

    const comboMult = Math.min(8, 1 + Math.floor(this.combo / 4));
    if (comboMult >= 4 && comboMult > this.lastMultMilestone) {
      this.lastMultMilestone = comboMult;
      if (comboMult === 8) {
        this.triggerMilestoneCelebration(
          ENGINE_I18N[this.locale].comboMax,
          PALETTE.goldBright,
          0.95,
          PALETTE.cyanBright,
        );
      } else if (comboMult === 6) {
        this.triggerMilestoneCelebration(
          'COMBO x6!',
          PALETTE.prismBright,
          0.72,
          PALETTE.cyan,
        );
      } else {
        this.triggerMilestoneCelebration(
          'COMBO x4!',
          PALETTE.cyanBright,
          0.55,
          PALETTE.cyan,
        );
      }
    } else if (this.combo >= this.lastComboMilestone + 16) {
      this.lastComboMilestone = this.combo;
      this.triggerMilestoneCelebration(
        `${this.combo} COMBO!`,
        PALETTE.goldBright,
        0.85,
        PALETTE.coral,
      );
    }

    const feverMult = this.feverTimer > 0 ? 2 : 1;
    const totalMult = comboMult * feverMult;
    if (totalMult > this.peakMultiplierThisRun) {
      this.peakMultiplierThisRun = totalMult;
      if (totalMult >= 16) {
        this.flushLifetimeStats();
      }
    }
    const prismBonus =
      brick.kind === 'prism' && (this.activePerks.prismResonance ?? 0) > 0 ? 2 : 1;
    const points = brick.scoreValue * comboMult * feverMult * prismBonus;
    this.addScore(points);

    const cx = brick.x + brick.w / 2;
    const cy = brick.y + brick.h / 2;

    this.chargeFever(
      brick.kind === 'gold' || brick.kind === 'prism' || brick.kind === 'explosive'
        ? 8.5
        : 5.2,
    );
    this.reducePowerCooldowns(0.35 + comboMult * 0.12 + (feverMult > 1 ? 0.2 : 0));

    if (fromFireball) {
      this.audio.fireballBreak();
      this.spawnParticles(cx, cy, '#FB923C', 10, 240, 'spark');
    } else if (brick.kind !== 'prism' && !fromLightning) {
      this.audio.brickHit(this.combo, true, brick.kind === 'gold');
    }

    this.spawnParticles(cx, cy, brick.color, 11, 220, 'shard');
    this.spawnParticles(cx, cy, brick.accent, 5, 170, 'spark');
    this.spawnShockwave(cx, cy, brick.accent, 44, 1.8);
    this.gridPulse = Math.min(1, this.gridPulse + 0.16);

    if (
      comboMult >= 2 ||
      feverMult > 1 ||
      brick.kind === 'gold' ||
      brick.kind === 'explosive' ||
      brick.kind === 'prism'
    ) {
      this.spawnFloatingText(
        cx,
        cy - 4,
        `+${points}`,
        feverMult > 1
          ? PALETTE.goldBright
          : brick.kind === 'prism'
            ? PALETTE.prismBright
            : brick.kind === 'gold'
              ? PALETTE.goldBright
              : PALETTE.white,
        feverMult > 1 || comboMult >= 4 ? 1.15 : 0.95,
      );
    }

    if (brick.kind === 'prism') {
      this.triggerPrismSplit(cx, cy, sourceBall);
    } else if (brick.kind === 'explosive' && !fromExplosion) {
      this.detonateBrick(cx, cy);
    } else if (brick.kind === 'gold') {
      this.addShake(0.18);
      this.addHitstop(0.028);
    } else {
      this.addShake(fromFireball ? 0.12 : 0.08);
    }

    // Arc Capacitor perk OR Fever chain lightning arcs!
    if (!fromLightning && !fromExplosion) {
      const arcStacks = this.activePerks.arcCapacitor ?? 0;
      if (arcStacks > 0) {
        this.arcCounter++;
        if (this.arcCounter >= 4) {
          this.arcCounter = 0;
          this.triggerChainLightning(cx, cy, 1 + arcStacks, 2, PALETTE.cyanBright);
        }
      } else if (this.feverTimer > 0 && Math.random() < 0.22) {
        this.triggerChainLightning(cx, cy, 1, 1, PALETTE.goldBright);
      }
    }

    this.maybeDropPowerUp(cx, cy, brick.kind);
    this.maybeDropCoin(cx, cy, brick.kind);
  }

  private triggerPrismSplit(x: number, y: number, sourceBall?: Ball): void {
    this.runStats.prismSplitCount++;
    this.pendingStatPrisms++;
    if (this.runStats.prismSplitCount >= 15) this.awardMedal('prismMaster');
    this.audio.prismSplit();
    this.addShake(0.26);
    this.addHitstop(0.036);
    this.spawnShockwave(x, y, PALETTE.prismBright, 95, 3);
    this.spawnShockwave(x, y, PALETTE.cyan, 65, 2);
    this.spawnParticles(x, y, PALETTE.prismBright, 16, 260, 'spark');
    this.spawnFloatingText(
      x,
      y - 18,
      ENGINE_I18N[this.locale].prismSplit,
      PALETTE.prismBright,
      1.05,
    );

    const ref = sourceBall ?? this.balls[0];
    if (!ref) return;
    const speed = this.getCurrentBallTargetSpeed(ref);
    const baseAngle = Math.atan2(ref.vy, ref.vx);

    const resStacks = this.activePerks.prismResonance ?? 0;
    const deltas =
      resStacks > 0 ? [-0.52, -0.22, 0.35] : [-0.45, 0.45];

    for (const delta of deltas) {
      if (this.balls.length >= MAX_BALLS) break;
      const a = baseAngle + delta;
      const clone: Ball = {
        id: allocId(),
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        spin: 0,
        radius: BALL_RADIUS,
        baseSpeed: ref.baseSpeed,
        stuck: false,
        stuckOffset: 0,
        flash: 1,
        trail: [],
      };
      normalizeBallVelocity(clone, speed);
      this.balls.push(clone);
    }
  }

  private detonateBrick(cx: number, cy: number): void {
    this.audio.explosion();
    this.addShake(0.45);
    this.addHitstop(0.052);
    this.screenFlash = 0.22;
    this.screenFlashColor = PALETTE.coral;
    this.spawnShockwave(cx, cy, PALETTE.coral, 130, 4);
    this.spawnShockwave(cx, cy, PALETTE.goldBright, 92, 2.5);
    this.spawnParticles(cx, cy, PALETTE.gold, 20, 320, 'shard');
    this.spawnParticles(cx, cy, PALETTE.coral, 18, 280, 'spark');

    const radius = 104;
    const neighbors = this.bricks.filter((other) => {
      if (other.kind === 'bumper') return false;
      const ox = other.x + other.w / 2;
      const oy = other.y + other.h / 2;
      return Math.hypot(ox - cx, oy - cy) <= radius;
    });

    for (const n of neighbors) {
      this.spawnLightning(cx, cy, n.x + n.w / 2, n.y + n.h / 2, PALETTE.goldBright);
      this.damageBrick(n, 3, n.x + n.w / 2, n.y + n.h / 2, true);
    }

    if (this.boss) {
      const dist = Math.hypot(this.boss.x - cx, this.boss.y - cy);
      if (dist <= radius + this.boss.w * 0.4) {
        this.damageBoss(3, cx, cy);
      }
    }
  }

  private addScore(points: number): void {
    const dailyMult =
      this.runMode === 'daily' && this.dailyChallenge
        ? this.dailyChallenge.scoreMultiplier
        : 1;
    this.score += Math.floor(points * dailyMult);
    if (this.score > this.highScore) this.highScore = this.score;
    if (this.score >= 120000) this.awardMedal('legendTier');
  }

  private maybeDropPowerUp(x: number, y: number, kind: Brick['kind']): void {
    if (this.capsules.length >= 4) return;
    this.dropsSinceLast++;

    const magBoost = (this.activePerks.magneticRim ?? 0) * 0.08;
    const prismStormBoost = this.hasDailyMod('prismStorm') ? 0.1 : 0;
    let chance =
      (kind === 'gold'
        ? 0.36
        : kind === 'explosive'
          ? 0.48
          : kind === 'prism'
            ? 0.3
            : 0.14) +
      magBoost +
      prismStormBoost;
    if (this.dropsSinceLast >= 9) chance = 0.56;
    if (this.dropsSinceLast >= 13) chance = 1;

    if (Math.random() > chance) {
      // Independent chance for a negative hazard capsule after the opening bricks
      if (this.runStats.bricksBroken >= 8 || this.stage > 1) {
        const effectiveStage = this.runMode === 'bossRush' ? this.stage * 2 : this.stage;
        const baseHazard = Math.min(0.16, 0.065 + (effectiveStage - 1) * 0.012);
        const kindBonus = kind === 'armored' || kind === 'explosive' ? 0.04 : 0;
        const hazardChance = this.hasMutator('doubleHazards')
          ? Math.min(0.45, (baseHazard + kindBonus) * 2)
          : baseHazard + kindBonus;
        if (Math.random() < hazardChance) {
          const hTotal = HAZARD_POOL.reduce((acc, item) => acc + item.weight, 0);
          let hPick = Math.random() * hTotal;
          let hType: PowerUpType = 'shrink';
          for (const item of HAZARD_POOL) {
            hPick -= item.weight;
            if (hPick <= 0) {
              hType = item.type;
              break;
            }
          }
          this.spawnPowerUpCapsule(x, y, hType);
        }
      }
      return;
    }

    this.dropsSinceLast = 0;
    const totalW = POWERUP_POOL.reduce((acc, item) => acc + item.weight, 0);
    let pick = Math.random() * totalW;
    let type: PowerUpType = 'multiBall';
    for (const item of POWERUP_POOL) {
      pick -= item.weight;
      if (pick <= 0) {
        type = item.type;
        break;
      }
    }

    this.spawnPowerUpCapsule(x, y, type);
  }

  private spawnPowerUpCapsule(x: number, y: number, type: PowerUpType): void {
    const cx = clamp(x, WALL_PAD + 30, ARENA_WIDTH - WALL_PAD - 30);
    this.capsules.push({
      id: allocId(),
      type,
      x: cx,
      y,
      vy: POWERUP_DROP_SPEED,
      w: 58,
      h: 24,
      phase: Math.random() * Math.PI * 2,
    });

    const meta = POWERUP_META[type];
    if (meta.isHazard) {
      this.audio.hazardDrop();
      this.spawnShockwave(cx, y, meta.color, 54, 2.5);
      this.spawnParticles(cx, y, meta.color, 10, 175, 'spark');
      this.spawnFloatingText(cx, y - 14, `⚠ ${meta.short}`, meta.color, 1.0);
      this.recentHazardDrop = {
        id: allocId(),
        type,
        label: meta.label,
        color: meta.color,
      };
      this.recentHazardDropTimer = 1.95;
      this.emitHud(true);
    }
  }

  private updateBricks(dt: number): void {
    for (const b of this.bricks) {
      b.flash = Math.max(0, b.flash - dt * 4.5);
      if (b.spawnScale < 1) {
        b.spawnScale = Math.min(1, b.spawnScale + dt * 5.2);
      }
    }
  }

  private updateBoss(dt: number): void {
    const boss = this.boss;
    if (!boss) return;

    boss.pulsePhase += dt * (boss.phase === 2 ? 5.2 : 3.2);
    boss.flash = Math.max(0, boss.flash - dt * 5.5);
    boss.hitInvuln = Math.max(0, boss.hitInvuln - dt);

    if (boss.archetype === 'twins') {
      // Mirrored figure-8 drone orbits!
      const speed = boss.phase === 2 ? 1.55 : 1.05;
      const t = boss.pulsePhase * 0.42 * speed;
      const spreadX = 250 + Math.sin(t * 0.7) * 55;
      const ampY = 44;
      if (boss.twins.length >= 2) {
        boss.twins[0].x = clamp(
          ARENA_WIDTH / 2 - Math.cos(t) * spreadX,
          WALL_PAD + 70,
          ARENA_WIDTH - WALL_PAD - 70,
        );
        boss.twins[0].y = 178 + Math.sin(t * 2) * ampY;
        boss.twins[0].flash = Math.max(0, boss.twins[0].flash - dt * 5);

        boss.twins[1].x = clamp(
          ARENA_WIDTH / 2 + Math.cos(t) * spreadX,
          WALL_PAD + 70,
          ARENA_WIDTH - WALL_PAD - 70,
        );
        boss.twins[1].y = 178 - Math.sin(t * 2) * ampY;
        boss.twins[1].flash = Math.max(0, boss.twins[1].flash - dt * 5);
        boss.x = (boss.twins[0].x + boss.twins[1].x) / 2;
        boss.y = (boss.twins[0].y + boss.twins[1].y) / 2;
      }
    } else {
      const speedMult = boss.phase === 2 ? 1.32 : 1;
      const minX = WALL_PAD + boss.w / 2 + 26;
      const maxX = ARENA_WIDTH - WALL_PAD - boss.w / 2 - 26;
      const chronoMult = this.chronoTimer > 0 ? 0.55 : 1;
      boss.x += boss.vx * speedMult * chronoMult * dt;
      if (boss.x < minX) {
        boss.x = minX;
        boss.vx = Math.abs(boss.vx);
      } else if (boss.x > maxX) {
        boss.x = maxX;
        boss.vx = -Math.abs(boss.vx);
      }
      const baseY = boss.archetype === 'aegis' ? 186 : 162;
      boss.y = baseY + Math.sin(boss.pulsePhase * 0.5) * 10;
    }

    if (boss.archetype === 'kronos') {
      // Periodic phase teleport
      boss.teleportTimer -= dt;
      if (boss.teleportTimer <= 0) {
        boss.teleportTimer = boss.phase === 2 ? 4.4 : 6.2;
        const oldX = boss.x;
        const oldY = boss.y;
        const newX =
          WALL_PAD +
          boss.w / 2 +
          60 +
          Math.random() * (ARENA_WIDTH - WALL_PAD * 2 - boss.w - 120);
        this.spawnShockwave(oldX, oldY, PALETTE.prismBright, 80, 3);
        this.spawnLightning(oldX, oldY, newX, boss.y, PALETTE.prismBright);
        boss.x = newX;
        boss.flash = 0.8;
        this.spawnShockwave(boss.x, boss.y, PALETTE.cyanBright, 90, 3);
        this.audio.lightning();
      }
    }

    // Active sweeping waves for Kronos Matrix
    for (let i = boss.waves.length - 1; i >= 0; i--) {
      const wv = boss.waves[i];
      wv.y += wv.vy * (this.chronoTimer > 0 ? 0.52 : 1) * dt;
      const p = this.paddle;
      if (
        p.invulnTimer <= 0 &&
        p.dashTimer <= 0 &&
        wv.y + wv.height / 2 >= p.y - p.height / 2 &&
        wv.y - wv.height / 2 <= p.y + p.height / 2
      ) {
        const gapLeft = wv.gapX - wv.gapWidth / 2;
        const gapRight = wv.gapX + wv.gapWidth / 2;
        const pLeft = p.x - p.width / 2 + 12;
        const pRight = p.x + p.width / 2 - 12;
        if (pLeft < gapLeft || pRight > gapRight) {
          this.handlePaddleDamaged(p.x, p.y);
          if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
        }
      }
      if (wv.y > ARENA_HEIGHT + 30) {
        boss.waves.splice(i, 1);
      }
    }

    if (boss.archetype === 'aegis') {
      const rotSpeed = boss.phase === 2 ? 1.55 : 0.95;
      for (const sh of boss.shields) {
        sh.angle += rotSpeed * dt;
        sh.flash = Math.max(0, sh.flash - dt * 5);
      }
    }

    for (let i = boss.beams.length - 1; i >= 0; i--) {
      const bm = boss.beams[i];
      if (bm.charge > 0) {
        bm.charge -= dt;
        if (bm.charge <= 0) {
          bm.active = bm.maxActive;
          this.audio.bossBeamFire();
          this.addShake(0.32);
        }
      } else if (bm.active > 0) {
        bm.active -= dt;
        if (this.paddle.invulnTimer <= 0 && this.paddle.dashTimer <= 0) {
          const left = bm.x - bm.width / 2;
          const right = bm.x + bm.width / 2;
          const pLeft = this.paddle.x - this.paddle.width / 2 + 6;
          const pRight = this.paddle.x + this.paddle.width / 2 - 6;
          if (right > pLeft && left < pRight) {
            this.handlePaddleDamaged(bm.x, this.paddle.y);
            if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
          }
        }
        if (bm.active <= 0) boss.beams.splice(i, 1);
      }
    }

    boss.summonTimer -= dt;
    if (boss.summonTimer <= 0 && this.bricks.length < 10) {
      boss.summonTimer = boss.phase === 2 ? 9.5 : 12.5;
      const drones = buildBossDroneBricks(
        boss,
        this.runMode === 'bossRush' ? this.stage * 5 : this.stage,
        boss.phase === 2 ? 4 : 3,
      );
      this.bricks.push(...drones);
      this.spawnShockwave(boss.x, boss.y + 40, PALETTE.gold, 80, 2);
      this.spawnFloatingText(
        boss.x,
        boss.y + 62,
        ENGINE_I18N[this.locale].dronesDeployed,
        PALETTE.gold,
        0.9,
      );
    }

    if (boss.pendingAttack) {
      boss.telegraphTimer -= dt;
      if (boss.telegraphTimer <= 0) {
        this.executeBossAttack(boss, boss.pendingAttack);
        boss.pendingAttack = null;
        const baseCd = boss.phase === 2 ? 1.8 : 2.65;
        boss.attackTimer = Math.max(1.05, baseCd - boss.cycle * 0.2);
      }
    } else {
      boss.attackTimer -= dt;
      if (boss.attackTimer <= 0) {
        if (boss.archetype === 'vanguard') {
          boss.pendingAttack = 'bolts';
          boss.telegraphMax = 0.68;
          boss.telegraphTimer = boss.telegraphMax;
        } else if (boss.archetype === 'aegis') {
          boss.pendingAttack = 'spread';
          boss.telegraphMax = 0.78;
          boss.telegraphTimer = boss.telegraphMax;
        } else if (boss.archetype === 'twins') {
          boss.pendingAttack = 'twinsVolley';
          boss.telegraphMax = 0.62;
          boss.telegraphTimer = boss.telegraphMax;
        } else if (boss.archetype === 'kronos') {
          boss.pendingAttack = Math.random() < 0.65 ? 'wave' : 'spread';
          boss.telegraphMax = 0.72;
          boss.telegraphTimer = boss.telegraphMax;
          if (boss.pendingAttack === 'wave') this.audio.bossBeamCharge();
        } else {
          boss.pendingAttack = Math.random() < 0.58 ? 'beams' : 'bolts';
          boss.telegraphMax = boss.pendingAttack === 'beams' ? 0.8 : 0.65;
          boss.telegraphTimer = boss.telegraphMax;
          if (boss.pendingAttack === 'beams') this.audio.bossBeamCharge();
        }
      }
    }
  }

  private executeBossAttack(
    boss: Boss,
    attack: NonNullable<Boss['pendingAttack']>,
  ): void {
    if (attack === 'bolts') {
      const boltSpeed = 290 + boss.cycle * 35 + (boss.phase === 2 ? 45 : 0);
      const offsets =
        boss.phase === 2
          ? [-boss.w * 0.36, 0, boss.w * 0.36]
          : [-boss.w * 0.34, boss.w * 0.34];
      offsets.forEach((ox) => {
        this.projectiles.push({
          id: allocId(),
          owner: 'boss',
          x: boss.x + ox,
          y: boss.y + boss.h / 2 + 8,
          vx: 0,
          vy: boltSpeed,
          w: 10,
          h: 22,
          color: PALETTE.coral,
          damage: 1,
        });
      });
      this.spawnParticles(boss.x, boss.y + boss.h / 2, PALETTE.coral, 10, 140, 'spark');
      this.audio.laser();
    } else if (attack === 'twinsVolley') {
      const speed = 265 + boss.cycle * 30;
      boss.twins.forEach((hull, idx) => {
        const aimAngle = Math.atan2(this.paddle.y - hull.y, this.paddle.x - hull.x);
        const offsets = boss.phase === 2 ? [-0.22, 0, 0.22] : [0];
        offsets.forEach((off) => {
          const ang = aimAngle + off;
          this.projectiles.push({
            id: allocId(),
            owner: 'boss',
            x: hull.x,
            y: hull.y + hull.h / 2 + 4,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            w: 11,
            h: 11,
            color: idx === 0 ? PALETTE.cyan : PALETTE.coral,
            damage: 1,
          });
        });
      });
      this.audio.laser();
    } else if (attack === 'wave') {
      const gapWidth = boss.phase === 2 ? 156 : 190;
      const gapX =
        WALL_PAD +
        gapWidth / 2 +
        40 +
        Math.random() * (ARENA_WIDTH - WALL_PAD * 2 - gapWidth - 80);
      boss.waves.push({
        y: boss.y + boss.h / 2 + 12,
        vy: boss.phase === 2 ? 235 : 185,
        gapX,
        gapWidth,
        height: 14,
        color: PALETTE.prismBright,
      });
      this.audio.bossBeamFire();
      this.addShake(0.24);
    } else if (attack === 'spread') {
      const count = boss.phase === 2 ? 5 : 3;
      const spread = boss.phase === 2 ? 0.95 : 0.68;
      const speed = 250 + boss.cycle * 28;
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1) - 0.5;
        const angle = Math.PI / 2 + t * spread;
        this.projectiles.push({
          id: allocId(),
          owner: 'boss',
          x: boss.x,
          y: boss.y + boss.h / 2 + 6,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          w: 12,
          h: 12,
          color: PALETTE.gold,
          damage: 1,
        });
      }
      this.spawnShockwave(boss.x, boss.y, PALETTE.gold, 68, 2.5);
      this.audio.laser();
    } else if (attack === 'beams') {
      const offsets = boss.phase === 2 ? [-190, 0, 190] : [-150, 150];
      const chargeDur = Math.max(0.68, 0.98 - boss.cycle * 0.08);
      for (const ox of offsets) {
        const bx = clamp(
          this.paddle.x + ox * 0.65,
          WALL_PAD + 38,
          ARENA_WIDTH - WALL_PAD - 38,
        );
        boss.beams.push({
          x: bx,
          width: 28,
          charge: chargeDur,
          active: 0,
          maxCharge: chargeDur,
          maxActive: 0.52,
        });
      }
      this.audio.bossBeamCharge();
    }
  }

  private collideBallWithBoss(ball: Ball): void {
    const boss = this.boss;
    if (!boss) return;

    // Tempest Twins dual hull collision
    if (boss.archetype === 'twins' && boss.twins.length > 0) {
      for (const hull of boss.twins) {
        const left = hull.x - hull.w / 2;
        const right = hull.x + hull.w / 2;
        const top = hull.y - hull.h / 2;
        const bottom = hull.y + hull.h / 2;
        const cx = clamp(ball.x, left, right);
        const cy = clamp(ball.y, top, bottom);
        const dx = ball.x - cx;
        const dy = ball.y - cy;
        if (dx * dx + dy * dy <= ball.radius * ball.radius) {
          if (Math.abs(dx) > Math.abs(dy)) {
            ball.vx = dx < 0 ? -Math.abs(ball.vx) : Math.abs(ball.vx);
            ball.x = dx < 0 ? left - ball.radius - 1 : right + ball.radius + 1;
          } else {
            ball.vy = dy < 0 ? -Math.abs(ball.vy) : Math.abs(ball.vy);
            ball.y = dy < 0 ? top - ball.radius - 1 : bottom + ball.radius + 1;
          }
          hull.flash = 1;
          ball.flash = 1;
          const dmg =
            (this.isFireballActive() ? 2 : 1) +
            (this.activePerks.overclock ?? 0) +
            (this.hasMutator('glassBalls') ? 1 : 0);
          this.damageBoss(dmg, cx, cy);
          return;
        }
      }
      return;
    }

    if (boss.archetype === 'aegis' && boss.shields.length > 0) {
      const dx = ball.x - boss.x;
      const dy = ball.y - boss.y;
      const dist = Math.hypot(dx, dy);
      for (const sh of boss.shields) {
        const inner = sh.radius - sh.thickness / 2 - ball.radius;
        const outer = sh.radius + sh.thickness / 2 + ball.radius;
        if (dist >= inner && dist <= outer) {
          const ang = Math.atan2(dy, dx);
          let diff = ang - sh.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) <= sh.arcWidth / 2) {
            const nx = dx / Math.max(0.001, dist);
            const ny = dy / Math.max(0.001, dist);
            const dot = ball.vx * nx + ball.vy * ny;
            ball.vx -= 2 * dot * nx;
            ball.vy -= 2 * dot * ny;
            const push = dist < sh.radius ? inner - 1 : outer + 1;
            ball.x = boss.x + nx * push;
            ball.y = boss.y + ny * push;
            sh.flash = 1;
            this.audio.bossShieldDeflect();
            this.spawnParticles(ball.x, ball.y, PALETTE.cyanBright, 6, 150, 'spark');
            return;
          }
        }
      }
    }

    const left = boss.x - boss.w / 2;
    const right = boss.x + boss.w / 2;
    const top = boss.y - boss.h / 2;
    const bottom = boss.y + boss.h / 2;

    const cx = clamp(ball.x, left, right);
    const cy = clamp(ball.y, top, bottom);
    const dx = ball.x - cx;
    const dy = ball.y - cy;

    if (dx * dx + dy * dy > ball.radius * ball.radius) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      ball.vx = dx < 0 ? -Math.abs(ball.vx) : Math.abs(ball.vx);
      ball.x = dx < 0 ? left - ball.radius - 1 : right + ball.radius + 1;
    } else {
      ball.vy = dy < 0 ? -Math.abs(ball.vy) : Math.abs(ball.vy);
      ball.y = dy < 0 ? top - ball.radius - 1 : bottom + ball.radius + 1;
    }

    ball.flash = 1;
    const dmg =
      (this.isFireballActive() ? 2 : 1) +
      (this.activePerks.overclock ?? 0) +
      (this.hasMutator('glassBalls') ? 1 : 0);
    this.damageBoss(dmg, cx, cy);
  }

  private damageBoss(amount: number, hitX: number, hitY: number): void {
    const boss = this.boss;
    if (!boss) return;

    boss.hp = Math.max(0, boss.hp - amount);
    boss.flash = 1;
    this.combo++;
    this.comboDecayTimer = 3.5;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    if (this.combo > this.stageComboPeak) this.stageComboPeak = this.combo;
    if (this.combo > this.runStats.maxCombo) this.runStats.maxCombo = this.combo;
    if (this.combo >= 45) this.awardMedal('comboSurge');

    const feverMult = this.feverTimer > 0 ? 2 : 1;
    this.addScore(180 * Math.min(6, 1 + Math.floor(this.combo / 5)) * feverMult);
    this.chargeFever(4.8);
    this.reducePowerCooldowns(0.45 + Math.min(5, Math.floor(this.combo / 5)) * 0.16);
    this.audio.bossHit();
    this.addShake(0.14);
    this.spawnParticles(hitX, hitY, PALETTE.coralBright, 8, 200, 'spark');

    const ratio = boss.hp / boss.maxHp;
    const milestones = [0.75, 0.5, 0.25];
    for (const m of milestones) {
      if (ratio <= m && !this.bossHpMilestones.has(m)) {
        this.bossHpMilestones.add(m);
        const dropPool: PowerUpType[] = [
          'multiBall',
          'laser',
          'shield',
          'wide',
          'fireball',
        ];
        const chosen = dropPool[Math.floor(Math.random() * dropPool.length)];
        this.spawnPowerUpCapsule(boss.x, boss.y + boss.h / 2, chosen);
      }
    }

    if (boss.phase === 1 && ratio <= 0.5 && boss.hp > 0) {
      boss.phase = 2;
      this.addHitstop(0.065);
      this.addShake(0.45);
      this.screenFlash = 0.28;
      this.screenFlashColor = PALETTE.gold;
      this.spawnShockwave(boss.x, boss.y, PALETTE.gold, 190, 4.5);
      this.spawnParticles(boss.x, boss.y, PALETTE.coral, 26, 320, 'shard');
      this.triggerAnnouncement(
        ENGINE_I18N[this.locale].phase2Overdrive,
        PALETTE.gold,
        1.8,
      );
      this.audio.explosion();
      this.audio.bossRoar(0.08);
    }

    if (boss.hp <= 0) {
      this.defeatBoss(boss);
    }
  }

  private defeatBoss(boss: Boss): void {
    this.runStats.bossesDefeated++;
    if (this.runStats.bossesDefeated >= 6) this.awardMedal('stormChaser');

    const bx = boss.x;
    const by = boss.y;
    const bossBonus = 4500 * (boss.cycle + 1) * (this.feverTimer > 0 ? 2 : 1);
    this.addScore(bossBonus);

    this.boss = null;
    this.projectiles = [];
    for (const b of this.bricks) {
      this.spawnParticles(b.x + b.w / 2, b.y + b.h / 2, b.color, 6, 200, 'shard');
    }
    this.bricks = [];

    // Trigger dramatic Slow-Motion Kill Cam!
    this.killCamOrigin = { x: bx, y: by };
    this.killCamTimer = KILL_CAM_DURATION;
    this.killCamBlastTimer = 0.14;
    this.addShake(0.95);
    this.screenFlash = 0.5;
    this.screenFlashColor = PALETTE.goldBright;
    this.gridPulse = 1;
    this.audio.killCamBoom();
    this.audio.bossDefeated();

    this.spawnShockwave(bx, by, PALETTE.goldBright, 280, 6);
    this.spawnShockwave(bx, by, PALETTE.coral, 200, 4);
    this.spawnParticles(bx, by, PALETTE.coral, 46, 400, 'shard');
    this.spawnParticles(bx, by, PALETTE.goldBright, 38, 360, 'spark');
    this.spawnFloatingText(bx, by, `+${bossBonus}`, PALETTE.goldBright, 1.5);

    let extraLifeAwarded = false;
    if (this.lives < MAX_LIVES) {
      this.lives++;
      extraLifeAwarded = true;
    }

    let newlyUnlockedBossRush = false;
    let dailyRewardBonus = 0;
    let dailyRewardClaimed = false;
    let dailyUnlockedBonusStage = false;
    if (this.runMode === 'bossRush') {
      const data = recordBossRushResult(this.score, this.stage);
      this.onProgressionChange(data);
    } else if (this.runMode === 'daily' && this.dailyChallenge) {
      const res = recordDailyRunResult({
        dateKey: this.dailyChallenge.dateKey,
        score: this.score,
        clearedDailyBoss: true,
        countBossDefeat: true,
      });
      this.onProgressionChange(res.data);
      if (res.data.totalBossesDefeated >= 5) this.awardMedal('bossSlayer');
      if (res.data.dailyCompletedCount >= 3) this.awardMedal('dailyChallenger');
      if (res.streakHitThree) this.awardMedal('dailyStreak');
      if (res.newlyClaimedBonus) {
        dailyRewardClaimed = true;
        dailyRewardBonus = DAILY_BOSS_BONUS_POINTS;
        dailyUnlockedBonusStage = res.unlockedBonusStage;
        this.dailyRewardClaimed = true;
        this.dailyBonusPoints += DAILY_BOSS_BONUS_POINTS;
        this.score += DAILY_BOSS_BONUS_POINTS;
        if (this.score > this.highScore) this.highScore = this.score;
      }
    } else {
      const res = recordBossDefeated(this.stage);
      newlyUnlockedBossRush = res.newlyUnlockedBossRush;
      this.onProgressionChange(res.data);
      if (res.data.totalBossesDefeated >= 5) this.awardMedal('bossSlayer');
    }

    this.flushLifetimeStats();
    const bossCoins = this.grantCoins(3);
    if (bossCoins > 0) {
      const en = ENGINE_I18N[this.locale];
      this.spawnFloatingText(
        bx,
        by + 26,
        `+${bossCoins} ${bossCoins === 1 ? en.coin : en.coins}`,
        PALETTE.gold,
        1.1,
      );
    }

    const stageBonus = 500 * this.stage;
    this.addScore(stageBonus);

    this.pendingStageClearData = {
      stage: this.stage,
      runMode: this.runMode,
      isBoss: true,
      stageBonus,
      comboPeak: this.stageComboPeak,
      bossBonus,
      extraLifeAwarded,
      newlyUnlockedBossRush,
      dailyRewardBonus,
      dailyRewardClaimed,
      dailyUnlockedBonusStage,
    };
    this.emitHud(true);
  }

  private updateCapsules(dt: number): void {
    const p = this.paddle;
    const pLeft = p.x - p.width / 2 - 4;
    const pRight = p.x + p.width / 2 + 4;
    const pTop = p.y - p.height / 2 - 4;
    const pBottom = p.y + p.height / 2 + 8;
    const magStacks = this.activePerks.magneticRim ?? 0;

    for (let i = this.capsules.length - 1; i >= 0; i--) {
      if (this.mode !== 'PLAYING') return;
      const cap = this.capsules[i];
      if (!cap) continue;
      const fallMult = this.hasMutator('zeroGravity') ? 0.62 : 1;
      cap.y += cap.vy * fallMult * dt;
      cap.phase += dt * 5;
      if (this.hasMutator('zeroGravity')) {
        cap.x = clamp(
          cap.x + Math.sin(cap.phase * 0.75 + cap.id) * 46 * dt,
          WALL_PAD + 24,
          ARENA_WIDTH - WALL_PAD - 24,
        );
      }

      // Magnetic Rim perk or Gravity Pull daily modifier only pulls POSITIVE capsules
      const isHazard = Boolean(POWERUP_META[cap.type].isHazard);
      const magActive =
        !isHazard && (magStacks > 0 || this.hasDailyMod('magnetField'));
      if (magActive && cap.y > 190) {
        const pullX = p.x - cap.x;
        const maxPull = 140 + (magStacks + (this.hasDailyMod('magnetField') ? 1 : 0)) * 65;
        cap.x += clamp(pullX * 2.8, -maxPull, maxPull) * dt;
      }

      const hit =
        cap.x + cap.w / 2 >= pLeft &&
        cap.x - cap.w / 2 <= pRight &&
        cap.y + cap.h / 2 >= pTop &&
        cap.y - cap.h / 2 <= pBottom;

      if (hit) {
        // Skillful Dash lets the paddle phase cleanly through falling hazards
        if (isHazard && p.dashTimer > 0) {
          this.capsules.splice(i, 1);
          this.haptic([8, 18, 10]);
          this.spawnParticles(cap.x, cap.y, PALETTE.cyanBright, 10, 180, 'spark');
          this.spawnFloatingText(
            cap.x,
            cap.y - 14,
            ENGINE_I18N[this.locale].dodged,
            PALETTE.cyanBright,
            0.95,
          );
          continue;
        }
        this.capsules.splice(i, 1);
        this.applyPowerUp(cap.type, cap.x, cap.y);
        continue;
      }

      if (cap.y - cap.h / 2 > ARENA_HEIGHT + 16) {
        this.capsules.splice(i, 1);
      }
    }
  }

  private applyPowerUp(type: PowerUpType, x: number, y: number): void {
    const meta = POWERUP_META[type];
    if (meta.isHazard) {
      this.audio.hazardPickup();
      this.haptic([24, 34, 38]);
      this.addShake(0.28);
      this.screenFlash = 0.22;
      this.screenFlashColor = meta.color;
      this.paddle.flash = 0.9;
      this.paddle.squash = 0.7;
      this.spawnShockwave(x, y, meta.color, 72, 3);
      this.spawnParticles(x, y, meta.color, 18, 230, 'shard');
      const localizedLabel =
        POWERUP_LABEL_I18N[this.locale][type] ?? meta.label;
      this.spawnFloatingText(
        x,
        y - 16,
        `! ${localizedLabel.toUpperCase()}`,
        meta.color,
        1.05,
      );

      switch (type) {
        case 'shrink':
          this.wideTimer = 0;
          this.shrinkTimer = meta.duration;
          this.paddle.targetWidth = this.getEffectivePaddleWidth();
          break;
        case 'freeze':
          this.freezeTimer = meta.duration;
          this.paddle.dashTimer = 0;
          this.pendingDash = false;
          this.pointerLogicalX = this.paddle.x;
          break;
        case 'invert':
          this.invertTimer = meta.duration;
          break;
        case 'turbo':
          this.slowTimer = 0;
          this.turboTimer = meta.duration;
          break;
      }
      return;
    }

    this.runStats.powerUpsCollected++;
    this.addScore(150);
    this.audio.powerUp();
    this.haptic([12, 22, 18]);
    this.paddle.flash = 1;
    this.paddle.squash = 0.5;
    this.spawnShockwave(x, y, meta.color, 64, 2.5);
    this.spawnParticles(x, y, meta.color, 14, 210, 'spark');
    const localizedLabel = POWERUP_LABEL_I18N[this.locale][type] ?? meta.label;
    this.spawnFloatingText(
      x,
      y - 16,
      localizedLabel.toUpperCase(),
      meta.color,
      1.05,
    );

    switch (type) {
      case 'multiBall': {
        const current = [...this.balls];
        for (const src of current) {
          if (this.balls.length >= MAX_BALLS) break;
          src.stuck = false;
          const speed = this.getCurrentBallTargetSpeed(src);
          const baseAngle = Math.atan2(src.vy, src.vx);
          for (const delta of [-0.36, 0.36]) {
            if (this.balls.length >= MAX_BALLS) break;
            const a = baseAngle + delta;
            const clone: Ball = {
              id: allocId(),
              x: src.x,
              y: src.y,
              vx: Math.cos(a) * speed,
              vy: Math.sin(a) * speed,
              spin: 0,
              radius: BALL_RADIUS,
              baseSpeed: src.baseSpeed,
              stuck: false,
              stuckOffset: 0,
              flash: 1,
              trail: [],
            };
            normalizeBallVelocity(clone, speed);
            this.balls.push(clone);
          }
        }
        break;
      }
      case 'laser':
        this.laserTimer = meta.duration;
        break;
      case 'wide':
        this.shrinkTimer = 0;
        this.wideTimer = meta.duration;
        this.paddle.targetWidth = this.getEffectivePaddleWidth();
        break;
      case 'slow':
        this.turboTimer = 0;
        this.slowTimer = meta.duration;
        break;
      case 'shield':
        this.shieldCharges = Math.min(3, this.shieldCharges + 1);
        this.shieldFlash = 1;
        break;
      case 'fireball':
        this.fireballTimer = meta.duration;
        break;
    }
    this.emitHud(true);
  }

  private updateProjectiles(dt: number): void {
    const p = this.paddle;
    const pLeft = p.x - p.width / 2 + 4;
    const pRight = p.x + p.width / 2 - 4;
    const pTop = p.y - p.height / 2;
    const pBottom = p.y + p.height / 2;

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
      const proj = this.projectiles[i];
      if (!proj) continue;
      const projSlow =
        proj.owner === 'boss' && this.chronoTimer > 0 ? 0.52 : 1;
      proj.x += proj.vx * projSlow * dt;
      proj.y += proj.vy * projSlow * dt;

      if (
        proj.y < TOP_WALL - 10 ||
        proj.y > ARENA_HEIGHT + 24 ||
        proj.x < 0 ||
        proj.x > ARENA_WIDTH
      ) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (proj.owner === 'player') {
        let hit = false;
        for (let bIdx = this.bricks.length - 1; bIdx >= 0; bIdx--) {
          const b = this.bricks[bIdx];
          if (!b) continue;
          if (
            proj.x + proj.w / 2 >= b.x &&
            proj.x - proj.w / 2 <= b.x + b.w &&
            proj.y - proj.h / 2 <= b.y + b.h &&
            proj.y + proj.h / 2 >= b.y
          ) {
            this.projectiles.splice(i, 1);
            const projDmg = proj.damage + (this.hasDailyMod('glassCannon') ? 1 : 0);
            this.damageBrick(b, projDmg, proj.x, proj.y);
            if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
            hit = true;
            break;
          }
        }

        if (!hit && this.boss) {
          const boss = this.boss;
          if (boss.archetype === 'twins' && boss.twins.length > 0) {
            for (const hull of boss.twins) {
              if (
                proj.x + proj.w / 2 >= hull.x - hull.w / 2 &&
                proj.x - proj.w / 2 <= hull.x + hull.w / 2 &&
                proj.y - proj.h / 2 <= hull.y + hull.h / 2 &&
                proj.y + proj.h / 2 >= hull.y - hull.h / 2
              ) {
                hull.flash = 1;
                this.projectiles.splice(i, 1);
                this.damageBoss(proj.damage, proj.x, proj.y);
                if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
                hit = true;
                break;
              }
            }
          } else {
            if (boss.archetype === 'aegis') {
              const dx = proj.x - boss.x;
              const dy = proj.y - boss.y;
              const dist = Math.hypot(dx, dy);
              for (const sh of boss.shields) {
                if (
                  dist >= sh.radius - sh.thickness &&
                  dist <= sh.radius + sh.thickness
                ) {
                  let diff = Math.atan2(dy, dx) - sh.angle;
                  while (diff > Math.PI) diff -= Math.PI * 2;
                  while (diff < -Math.PI) diff += Math.PI * 2;
                  if (Math.abs(diff) <= sh.arcWidth / 2) {
                    sh.flash = 1;
                    this.audio.bossShieldDeflect();
                    this.spawnParticles(proj.x, proj.y, PALETTE.cyanBright, 4, 120, 'spark');
                    this.projectiles.splice(i, 1);
                    hit = true;
                    break;
                  }
                }
              }
            }

            if (
              !hit &&
              proj.x + proj.w / 2 >= boss.x - boss.w / 2 &&
              proj.x - proj.w / 2 <= boss.x + boss.w / 2 &&
              proj.y - proj.h / 2 <= boss.y + boss.h / 2 &&
              proj.y + proj.h / 2 >= boss.y - boss.h / 2
            ) {
              this.projectiles.splice(i, 1);
              this.damageBoss(proj.damage, proj.x, proj.y);
              if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
            }
          }
        }
      } else {
        if (
          proj.x + proj.w / 2 >= pLeft &&
          proj.x - proj.w / 2 <= pRight &&
          proj.y + proj.h / 2 >= pTop &&
          proj.y - proj.h / 2 <= pBottom
        ) {
          this.projectiles.splice(i, 1);
          if (p.invulnTimer <= 0 && p.dashTimer <= 0) {
            this.handlePaddleDamaged(proj.x, proj.y);
            if (this.mode !== 'PLAYING') return;
          }
        }
      }
    }
  }

  private handlePaddleDamaged(hitX: number, hitY: number): void {
    this.paddle.invulnTimer = 1.65;
    this.paddle.flash = 1;
    this.addShake(0.45);
    this.addHitstop(0.05);
    this.screenFlash = 0.28;
    this.screenFlashColor = PALETTE.coral;
    this.spawnShockwave(hitX, hitY, PALETTE.coral, 90, 3.5);
    this.spawnParticles(hitX, hitY, PALETTE.coral, 20, 260, 'shard');
    this.combo = 0;
    this.lastMultMilestone = 1;
    this.lastComboMilestone = 28;

    if (this.shieldCharges > 0) {
      this.shieldCharges--;
      this.shieldFlash = 1;
      this.audio.shieldBounce();
      this.spawnFloatingText(
        hitX,
        hitY - 22,
        ENGINE_I18N[this.locale].shieldAbsorbed,
        PALETTE.cyanBright,
        1,
      );
      this.emitHud(true);
      return;
    }

    this.lives--;
    this.audio.lifeLost();
    if (this.feverTimer <= 0) {
      this.feverMeter = Math.max(0, this.feverMeter - 18);
    }
    if (this.lives <= 0) {
      this.triggerGameOver();
    } else {
      this.spawnFloatingText(
        hitX,
        hitY - 22,
        ENGINE_I18N[this.locale].hit,
        PALETTE.coral,
        1.1,
      );
      this.emitHud(true);
    }
  }

  private handleLifeLost(): void {
    this.lives--;
    this.combo = 0;
    this.lastMultMilestone = 1;
    this.lastComboMilestone = 28;
    this.laserTimer = 0;
    this.wideTimer = 0;
    this.shrinkTimer = 0;
    this.freezeTimer = 0;
    this.invertTimer = 0;
    this.turboTimer = 0;
    this.paddle.targetWidth = this.getBasePaddleWidth();
    this.slowTimer = 0;
    this.fireballTimer = 0;
    if (this.feverTimer > 0) {
      this.feverTimer = 0;
      this.feverMeter = 0;
    } else {
      this.feverMeter = Math.max(0, this.feverMeter - 22);
    }
    this.projectiles = this.projectiles.filter((p) => p.owner === 'boss');
    this.audio.lifeLost();
    this.addShake(0.48);
    this.screenFlash = 0.3;
    this.screenFlashColor = PALETTE.coral;

    if (this.lives <= 0) {
      this.triggerGameOver();
      return;
    }

    this.paddle.invulnTimer = 1.3;
    this.balls = this.spawnStartingBalls();
    const en = ENGINE_I18N[this.locale];
    this.triggerAnnouncement(
      `${this.lives} ${this.lives === 1 ? en.lifeLeft : en.livesLeft}`,
      PALETTE.coral,
      1.5,
    );
    this.emitHud(true);
  }

  private triggerGameOver(): void {
    this.mode = 'GAME_OVER';
    this.heldKeys.clear();
    this.pointerDown = false;
    this.activeTouchId = null;
    if (this.runMode === 'bossRush') {
      const prog = recordBossRushResult(this.score, Math.max(0, this.stage - 1));
      this.onProgressionChange(prog);
    } else if (this.runMode === 'daily' && this.dailyChallenge) {
      const res = recordDailyRunResult({
        dateKey: this.dailyChallenge.dateKey,
        score: this.score,
        clearedDailyBoss: false,
        countBossDefeat: false,
      });
      this.onProgressionChange(res.data);
      if (res.data.dailyCompletedCount >= 3) this.awardMedal('dailyChallenger');
      if (res.streakHitThree) this.awardMedal('dailyStreak');
    } else {
      const prog = recordBestScoreEver(this.score);
      this.onProgressionChange(prog);
    }
    this.flushLifetimeStats();
    notifyGameplayStop();
    this.emitHud(true);
    this.onGameOver(this.score, this.stage, this.maxCombo, this.runMode);
  }

  private checkStageClear(): void {
    if (this.boss) return;
    if (
      this.runMode === 'bossRush' ||
      (this.runMode === 'daily' && isDailyBossStage(this.stage)) ||
      (this.runMode === 'endless' && isBossStage(this.stage))
    ) {
      return;
    }
    const breakableRemaining = this.bricks.filter((b) => b.kind !== 'bumper').length;
    if (breakableRemaining === 0) {
      this.enterStageClear(false, 0, false, false);
    }
  }

  private enterStageClear(
    isBoss: boolean,
    bossBonus: number,
    extraLifeAwarded: boolean,
    newlyUnlockedBossRush: boolean,
  ): void {
    const stageBonus = 500 * this.stage;
    this.addScore(stageBonus);
    if (!isBoss) this.audio.stageClear();
    if (this.runMode === 'endless') {
      if (this.stage >= 3) this.awardMedal('firstBreak');
      const prog = recordStageReached(this.stage + 1);
      this.onProgressionChange(prog.data);
      if (prog.newlyUnlockedBossRush) newlyUnlockedBossRush = true;
    }
    this.projectiles = [];
    this.capsules = [];
    this.stageClearSummary = {
      stage: this.stage,
      runMode: this.runMode,
      isBoss,
      stageBonus,
      comboPeak: this.stageComboPeak,
      bossBonus,
      extraLifeAwarded,
      newlyUnlockedBossRush,
    };
    this.stageClearTimer = STAGE_CLEAR_AUTO_DELAY;
    this.mode = 'STAGE_CLEAR';
    this.emitHud(true);
  }

  private updateFxPools(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
    }

    for (const s of this.shockwaves) {
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        continue;
      }
      const progress = 1 - s.life / s.maxLife;
      s.radius = s.maxRadius * (1 - Math.pow(1 - progress, 3));
    }

    for (const f of this.floatingTexts) {
      if (!f.active) continue;
      f.life -= dt;
      if (f.life <= 0) {
        f.active = false;
        continue;
      }
      f.y += f.vy * dt;
      f.vy *= 0.94;
    }

    for (let i = this.lightningArcs.length - 1; i >= 0; i--) {
      this.lightningArcs[i].life -= dt;
      if (this.lightningArcs[i].life <= 0) {
        this.lightningArcs.splice(i, 1);
      }
    }
  }

  private emitHudThrottled(dt: number): void {
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.06) {
      this.hudEmitTimer = 0;
      this.emitHud(false);
    }
  }

  private emitHud(force: boolean): void {
    if (!force && this.mode === 'TITLE_MENU') return;
    const activePowerUps: ActivePowerUpHUD[] = [];
    if (this.fireballTimer > 0) {
      activePowerUps.push({
        type: 'fireball',
        label: POWERUP_META.fireball.label,
        color: POWERUP_META.fireball.color,
        remaining: this.fireballTimer,
        duration: POWERUP_META.fireball.duration,
      });
    }
    if (this.laserTimer > 0) {
      activePowerUps.push({
        type: 'laser',
        label: POWERUP_META.laser.label,
        color: POWERUP_META.laser.color,
        remaining: this.laserTimer,
        duration: POWERUP_META.laser.duration,
      });
    }
    if (this.wideTimer > 0) {
      activePowerUps.push({
        type: 'wide',
        label: POWERUP_META.wide.label,
        color: POWERUP_META.wide.color,
        remaining: this.wideTimer,
        duration: POWERUP_META.wide.duration,
      });
    }
    if (this.slowTimer > 0) {
      activePowerUps.push({
        type: 'slow',
        label: POWERUP_META.slow.label,
        color: POWERUP_META.slow.color,
        remaining: this.slowTimer,
        duration: POWERUP_META.slow.duration,
      });
    }
    if (this.shieldCharges > 0) {
      activePowerUps.push({
        type: 'shield',
        label: POWERUP_META.shield.label,
        color: POWERUP_META.shield.color,
        remaining: 1,
        duration: 1,
        charges: this.shieldCharges,
      });
    }
    if (this.shrinkTimer > 0) {
      activePowerUps.push({
        type: 'shrink',
        label: POWERUP_META.shrink.label,
        color: POWERUP_META.shrink.color,
        remaining: this.shrinkTimer,
        duration: POWERUP_META.shrink.duration,
        isHazard: true,
      });
    }
    if (this.freezeTimer > 0) {
      activePowerUps.push({
        type: 'freeze',
        label: POWERUP_META.freeze.label,
        color: POWERUP_META.freeze.color,
        remaining: this.freezeTimer,
        duration: POWERUP_META.freeze.duration,
        isHazard: true,
      });
    }
    if (this.invertTimer > 0) {
      activePowerUps.push({
        type: 'invert',
        label: POWERUP_META.invert.label,
        color: POWERUP_META.invert.color,
        remaining: this.invertTimer,
        duration: POWERUP_META.invert.duration,
        isHazard: true,
      });
    }
    if (this.turboTimer > 0) {
      activePowerUps.push({
        type: 'turbo',
        label: POWERUP_META.turbo.label,
        color: POWERUP_META.turbo.color,
        remaining: this.turboTimer,
        duration: POWERUP_META.turbo.duration,
        isHazard: true,
      });
    }

    const breakableRemaining = this.bricks.filter((b) => b.kind !== 'bumper').length;
    const dashCdMax = this.getDashCooldownDuration();

    this.onHudUpdate({
      mode: this.mode,
      runMode: this.runMode,
      score: this.score,
      highScore: this.highScore,
      stage: this.stage,
      lives: this.lives,
      combo: this.combo,
      maxCombo: this.maxCombo,
      bricksRemaining: breakableRemaining,
      ballsInPlay: this.balls.length,
      ballStuck: this.balls.some((b) => b.stuck),
      isBossStage: Boolean(this.boss),
      bossName: this.boss?.name ?? null,
      bossHp: this.boss?.hp ?? 0,
      bossMaxHp: this.boss?.maxHp ?? 0,
      bossPhase: this.boss?.phase ?? 1,
      feverMeter: this.feverMeter,
      feverActive: this.feverTimer > 0,
      feverRemaining: this.feverTimer,
      feverDuration: this.getFeverDuration(),
      dashReady: this.paddle.dashCooldown <= 0,
      dashCooldownRatio: 1 - this.paddle.dashCooldown / dashCdMax,
      killCamActive: this.killCamTimer > 0,
      activePerks: { ...this.activePerks },
      pendingPerkChoices: [...this.pendingPerkChoices],
      recentMedal: this.recentMedal,
      recentHazardDrop: this.recentHazardDrop,
      activePowerUps,
      announcement: this.announcement,
      muted: this.audio.isMuted(),
      musicMuted: this.audio.isMusicMuted(),
      dailyModifiers: this.dailyChallenge ? [...this.dailyChallenge.modifiers] : [],
      dailyDateKey: this.dailyChallenge?.dateKey ?? null,
      dailyScoreMultiplier: this.dailyChallenge?.scoreMultiplier ?? 1,
      dailyRewardClaimed: this.dailyRewardClaimed,
      dailyBonusPoints: this.dailyBonusPoints,
      activeMutators: [...this.activeMutators],
      coinBonusMultiplier: this.getCoinMultiplier(),
      coins: this.coins,
      runCoinsEarned: this.runCoinsEarned,
      chronoActive: this.chronoTimer > 0,
      equippedPowers: this.equippedPowers.map((id, slot) => {
        const def = ACTIVE_POWERS[id];
        const rem = Math.max(0, this.powerCooldowns[slot] ?? 0);
        return {
          id,
          slot,
          name: def.name,
          accent: def.accent,
          remaining: rem,
          cooldown: def.cooldown,
          ready: rem <= 0,
        } satisfies EquippedPowerHUD;
      }),
      stageClear: this.stageClearSummary,
      stageClearCountdown: this.stageClearTimer,
      runStats: { ...this.runStats },
      reviveAvailable: this.mode === 'GAME_OVER' && !this.hasRevivedThisRun,
      hasRevivedThisRun: this.hasRevivedThisRun,
      doubleCoinsClaimed: this.doubleCoinsClaimed,
    });
  }

  // ---------------------------------------------------------------------------
  // RENDERING
  // ---------------------------------------------------------------------------

  private render(): void {
    const ctx = this.ctx;
    const vw = this.canvas.width / this.dpr;
    const vh = this.canvas.height / this.dpr;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    if (this.mode === 'TITLE_MENU') {
      ctx.clearRect(0, 0, vw, vh);
    } else {
      ctx.fillStyle = PALETTE.bg;
      ctx.fillRect(0, 0, vw, vh);
    }

    const shakeMag = this.shakeTrauma * this.shakeTrauma * 13;
    const shakeX = shakeMag > 0 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
    const shakeY = shakeMag > 0 ? (Math.random() - 0.5) * 2 * shakeMag : 0;

    ctx.translate(this.offsetX + shakeX, this.offsetY + shakeY);
    ctx.scale(this.scale, this.scale);

    this.renderArena(ctx);
    if (this.boss) {
      this.renderBossBeams(ctx, this.boss);
      this.renderBossWaves(ctx, this.boss);
    }
    this.renderBricks(ctx);
    if (this.boss) {
      this.renderBoss(ctx, this.boss);
    }
    this.renderShield(ctx);
    this.renderAimArc(ctx);
    this.renderCapsules(ctx);
    this.renderCoins(ctx);
    this.renderProjectiles(ctx);
    this.renderPowerEffects(ctx);
    this.renderBalls(ctx);
    this.renderComets(ctx);
    this.renderPaddle(ctx);
    this.renderPaddlePowerBadges(ctx);
    this.renderShockwaves(ctx);
    this.renderLightning(ctx);
    this.renderParticles(ctx);
    this.renderFloatingTexts(ctx);

    if (this.chronoTimer > 0) {
      ctx.fillStyle = 'rgba(165, 180, 252, 0.08)';
      ctx.fillRect(
        WALL_PAD,
        TOP_WALL,
        ARENA_WIDTH - WALL_PAD * 2,
        ARENA_HEIGHT - TOP_WALL,
      );
    }

    if (this.screenFlash > 0.005) {
      ctx.fillStyle = this.screenFlashColor;
      ctx.globalAlpha = this.screenFlash * 0.25;
      ctx.fillRect(
        WALL_PAD,
        TOP_WALL,
        ARENA_WIDTH - WALL_PAD * 2,
        ARENA_HEIGHT - TOP_WALL,
      );
      ctx.globalAlpha = 1;
    }

    if (this.edgeGlowAlpha > 0.005) {
      const a = this.edgeGlowAlpha;
      const gColor = this.edgeGlowColor;
      const left = WALL_PAD;
      const top = TOP_WALL;
      const right = ARENA_WIDTH - WALL_PAD;
      const bottom = ARENA_HEIGHT - 8;
      const width = right - left;
      const height = bottom - top;
      const band = 72;

      ctx.save();
      ctx.globalAlpha = a * 0.75;

      const topGrad = ctx.createLinearGradient(0, top, 0, top + band);
      topGrad.addColorStop(0, gColor);
      topGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = topGrad;
      ctx.fillRect(left, top, width, band);

      const botGrad = ctx.createLinearGradient(0, bottom, 0, bottom - band);
      botGrad.addColorStop(0, gColor);
      botGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = botGrad;
      ctx.fillRect(left, bottom - band, width, band);

      const leftGrad = ctx.createLinearGradient(left, 0, left + band, 0);
      leftGrad.addColorStop(0, gColor);
      leftGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = leftGrad;
      ctx.fillRect(left, top, band, height);

      const rightGrad = ctx.createLinearGradient(right, 0, right - band, 0);
      rightGrad.addColorStop(0, gColor);
      rightGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = rightGrad;
      ctx.fillRect(right - band, top, band, height);

      ctx.globalAlpha = a;
      ctx.strokeStyle = gColor;
      ctx.lineWidth = 4;
      ctx.shadowColor = gColor;
      ctx.shadowBlur = 22;
      this.roundRect(ctx, left, top, width, height, 10);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private renderArena(ctx: CanvasRenderingContext2D): void {
    const innerX = WALL_PAD;
    const innerY = TOP_WALL;
    const innerW = ARENA_WIDTH - WALL_PAD * 2;
    const innerH = ARENA_HEIGHT - TOP_WALL - 8;
    const fever = this.feverTimer > 0;
    const comboHeat = clamp((this.combo - 3) / 14, 0, 1);
    const skin = this.getSkin();

    ctx.save();
    if (this.mode === 'TITLE_MENU') ctx.globalAlpha = 0.55;
    const bgGrad = ctx.createLinearGradient(0, innerY, 0, innerY + innerH);
    bgGrad.addColorStop(0, fever ? '#181024' : '#070E1E');
    bgGrad.addColorStop(0.65, fever ? '#110F22' : '#091326');
    bgGrad.addColorStop(1, '#050914');
    ctx.fillStyle = bgGrad;
    this.roundRect(ctx, innerX, innerY, innerW, innerH, 10);
    ctx.fill();

    ctx.beginPath();
    this.roundRect(ctx, innerX, innerY, innerW, innerH, 10);
    ctx.clip();

    const gridAlpha = 0.55 + this.gridPulse * 0.42 + comboHeat * 0.3;
    ctx.strokeStyle = fever
      ? `rgba(251, 191, 36, ${0.16 + Math.sin(this.elapsed * 9) * 0.05})`
      : this.boss && this.boss.phase === 2
        ? `rgba(255, 77, 109, ${0.14 + this.gridPulse * 0.14})`
        : `rgba(34, 211, 238, ${0.075 * gridAlpha})`;
    ctx.lineWidth = fever ? 1.25 : 1;

    const spacing = 46;
    const drift = (this.elapsed * (fever ? 38 : 14)) % spacing;
    for (let x = innerX; x <= innerX + innerW; x += spacing) {
      ctx.beginPath();
      ctx.moveTo(x, innerY);
      ctx.lineTo(x, innerY + innerH);
      ctx.stroke();
    }
    for (let y = innerY + drift; y <= innerY + innerH; y += spacing) {
      ctx.beginPath();
      ctx.moveTo(innerX, y);
      ctx.lineTo(innerX + innerW, y);
      ctx.stroke();
    }

    const radial = ctx.createRadialGradient(
      ARENA_WIDTH / 2,
      250,
      20,
      ARENA_WIDTH / 2,
      250,
      440,
    );
    if (fever) {
      radial.addColorStop(0, 'rgba(251, 191, 36, 0.2)');
      radial.addColorStop(0.55, 'rgba(255, 77, 109, 0.08)');
      radial.addColorStop(1, 'rgba(6, 10, 20, 0)');
    } else if (this.boss) {
      radial.addColorStop(0, 'rgba(255, 77, 109, 0.13)');
      radial.addColorStop(1, 'rgba(6, 10, 20, 0)');
    } else {
      radial.addColorStop(0, `rgba(34, 211, 238, ${0.08 + comboHeat * 0.09})`);
      radial.addColorStop(1, 'rgba(6, 10, 20, 0)');
    }
    ctx.fillStyle = radial;
    ctx.fillRect(innerX, innerY, innerW, innerH);
    ctx.restore();

    ctx.save();
    if (fever) {
      const pulse = 0.65 + Math.sin(this.elapsed * 12) * 0.28;
      ctx.shadowColor = PALETTE.gold;
      ctx.shadowBlur = 18;
      ctx.strokeStyle = `rgba(251, 191, 36, ${pulse})`;
      ctx.lineWidth = 3;
    } else if (this.boss) {
      ctx.strokeStyle = 'rgba(255, 77, 109, 0.58)';
      ctx.lineWidth = 2.4;
    } else if (comboHeat > 0.2) {
      ctx.shadowColor = skin.paddleStroke;
      ctx.shadowBlur = 10 * comboHeat;
      ctx.strokeStyle = skin.paddleStroke;
      ctx.lineWidth = 2.2 + comboHeat * 0.8;
    } else {
      ctx.strokeStyle = skin.railAccent;
      ctx.lineWidth = 2.2;
    }
    this.roundRect(ctx, innerX, innerY, innerW, innerH, 10);
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = fever ? 'rgba(255, 77, 109, 0.4)' : PALETTE.railHighlight;
    ctx.lineWidth = 1;
    this.roundRect(ctx, innerX - 4, innerY - 4, innerW + 8, innerH + 8, 13);
    ctx.stroke();

    if (this.mode === 'PLAYING' && this.balls.some((b) => b.stuck)) {
      const pulse = 0.55 + Math.sin(this.elapsed * 5) * 0.3;
      ctx.fillStyle = `rgba(148, 163, 184, ${pulse})`;
      ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      const hintOffset = this.equippedPowers.length > 0 ? 68 : 42;
      const hintText = this.isTouchLayout
        ? 'Tap to launch · Double-tap or Dash button'
        : 'Tap, click, or press Space to launch · Shift to dash';
      ctx.fillText(
        hintText,
        ARENA_WIDTH / 2,
        this.paddle.y - hintOffset,
      );
    }
    ctx.restore();
  }

  private renderAimArc(ctx: CanvasRenderingContext2D): void {
    if (this.mode !== 'PLAYING') return;
    const stuckBall = this.balls.find((b) => b.stuck);
    if (!stuckBall) return;

    const dir = this.getLaunchVector();
    let x = stuckBall.x;
    let y = stuckBall.y;
    let vx = dir.vx;
    let vy = dir.vy;
    const stepSize = 14;
    const maxSteps = 28;
    let bounced = false;
    const skin = this.getSkin();

    ctx.save();
    for (let i = 1; i <= maxSteps; i++) {
      x += vx * stepSize;
      y += vy * stepSize;

      if (!bounced) {
        if (x < WALL_PAD + stuckBall.radius) {
          x = WALL_PAD + stuckBall.radius;
          vx = Math.abs(vx);
          bounced = true;
        } else if (x > ARENA_WIDTH - WALL_PAD - stuckBall.radius) {
          x = ARENA_WIDTH - WALL_PAD - stuckBall.radius;
          vx = -Math.abs(vx);
          bounced = true;
        } else if (y < TOP_WALL + stuckBall.radius) {
          break;
        }
      } else if (y < TOP_WALL + stuckBall.radius || x < WALL_PAD || x > ARENA_WIDTH - WALL_PAD) {
        break;
      }

      const alpha = (1 - i / (maxSteps + 2)) * 0.65;
      ctx.fillStyle = this.feverTimer > 0 ? PALETTE.goldBright : skin.ballFill;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(x, y, i % 2 === 0 ? 2.6 : 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderBricks(ctx: CanvasRenderingContext2D): void {
    for (const b of this.bricks) {
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      const scale = b.spawnScale < 1 ? b.spawnScale : 1;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      const hw = b.w / 2;
      const hh = b.h / 2;

      if (this.mode === 'TITLE_MENU') ctx.globalAlpha = 0.5;

      if (
        b.kind === 'gold' ||
        b.kind === 'explosive' ||
        b.kind === 'prism' ||
        b.flash > 0.2
      ) {
        ctx.shadowColor = b.flash > 0.2 ? PALETTE.white : b.color;
        ctx.shadowBlur = b.flash > 0.2 ? 14 : 10;
      }

      ctx.fillStyle = b.flash > 0.35 ? PALETTE.white : b.color;
      this.roundRect(ctx, -hw, -hh, b.w, b.h, 5);
      ctx.fill();

      ctx.shadowBlur = 0;

      if (b.flash <= 0.35) {
        ctx.fillStyle =
          b.kind === 'armored' || b.kind === 'bumper'
            ? 'rgba(255,255,255,0.08)'
            : 'rgba(255,255,255,0.28)';
        this.roundRect(ctx, -hw + 2, -hh + 2, b.w - 4, 5, 2.5);
        ctx.fill();

        ctx.strokeStyle = b.accent;
        ctx.lineWidth = b.kind === 'bumper' ? 1.5 : 1.25;
        this.roundRect(ctx, -hw + 0.6, -hh + 0.6, b.w - 1.2, b.h - 1.2, 5);
        ctx.stroke();

        // Colorblind-safe geometric shapes + special brick emblems
        if (b.kind === 'explosive') {
          const pulse = 0.65 + Math.sin(this.elapsed * 8 + b.id) * 0.35;
          ctx.fillStyle = `rgba(253, 230, 138, ${pulse})`;
          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.lineTo(6, 0);
          ctx.lineTo(0, 6);
          ctx.lineTo(-6, 0);
          ctx.closePath();
          ctx.fill();
        } else if (b.kind === 'prism') {
          const shimmer = 0.72 + Math.sin(this.elapsed * 6 + b.id) * 0.28;
          ctx.strokeStyle = `rgba(221, 214, 254, ${shimmer})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(0, -7);
          ctx.lineTo(8, 6);
          ctx.lineTo(-8, 6);
          ctx.closePath();
          ctx.stroke();
          ctx.fillStyle = PALETTE.cyanBright;
          ctx.globalAlpha = shimmer;
          ctx.beginPath();
          ctx.arc(0, 2, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        } else if (b.kind === 'bumper') {
          ctx.fillStyle = 'rgba(100, 116, 139, 0.4)';
          ctx.fillRect(-hw + 8, -2, b.w - 16, 4);
        } else if (this.colorblindMode) {
          ctx.fillStyle = 'rgba(6, 10, 20, 0.75)';
          ctx.strokeStyle = 'rgba(6, 10, 20, 0.8)';
          ctx.lineWidth = 1.6;
          if (b.kind === 'gold') {
            ctx.beginPath();
            ctx.moveTo(0, -5);
            ctx.lineTo(5, 0);
            ctx.lineTo(0, 5);
            ctx.lineTo(-5, 0);
            ctx.closePath();
            ctx.fill();
          } else if (b.kind === 'armored') {
            ctx.strokeRect(-5, -5, 10, 10);
          } else if (b.color === PALETTE.coral) {
            ctx.beginPath();
            ctx.moveTo(0, -5);
            ctx.lineTo(5.5, 4.5);
            ctx.lineTo(-5.5, 4.5);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        if (b.maxHp > 1 && b.hp < b.maxHp) {
          ctx.strokeStyle = 'rgba(6, 10, 20, 0.72)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-hw * 0.35, -hh);
          ctx.lineTo(-hw * 0.05, 0);
          ctx.lineTo(hw * 0.28, hh * 0.8);
          if (b.hp <= 1) {
            ctx.moveTo(-hw * 0.05, 0);
            ctx.lineTo(-hw * 0.42, hh * 0.75);
          }
          ctx.stroke();
        }
      }

      ctx.restore();
    }
  }

  private renderBoss(ctx: CanvasRenderingContext2D, boss: Boss): void {
    const isPhase2 = boss.phase === 2;

    // Tempest Twins dual drone rendering
    if (boss.archetype === 'twins' && boss.twins.length >= 2) {
      const [left, right] = boss.twins;
      ctx.save();
      ctx.strokeStyle = isPhase2 ? 'rgba(255,77,109,0.55)' : 'rgba(167,139,250,0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(left.x, left.y);
      ctx.lineTo(right.x, right.y);
      ctx.stroke();
      ctx.restore();

      boss.twins.forEach((hull, idx) => {
        const col = idx === 0 ? PALETTE.cyan : PALETTE.coral;
        ctx.save();
        ctx.translate(hull.x, hull.y);
        ctx.shadowColor = hull.flash > 0.25 ? PALETTE.white : col;
        ctx.shadowBlur = hull.flash > 0.25 ? 24 : 16;
        ctx.fillStyle = hull.flash > 0.35 ? PALETTE.white : '#0F1A30';
        ctx.strokeStyle = hull.flash > 0.35 ? PALETTE.white : col;
        ctx.lineWidth = 2.6;
        const hw = hull.w / 2;
        const hh = hull.h / 2;
        ctx.beginPath();
        ctx.moveTo(-hw, 0);
        ctx.lineTo(-hw + 18, -hh);
        ctx.lineTo(hw - 18, -hh);
        ctx.lineTo(hw, 0);
        ctx.lineTo(hw - 18, hh);
        ctx.lineTo(-hw + 18, hh);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = isPhase2 ? PALETTE.goldBright : col;
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      return;
    }

    const hw = boss.w / 2;
    const hh = boss.h / 2;
    const primaryColor = isPhase2
      ? PALETTE.coral
      : boss.archetype === 'aegis'
        ? PALETTE.cyan
        : boss.archetype === 'kronos'
          ? PALETTE.prism
          : PALETTE.coral;
    const secondaryColor =
      boss.archetype === 'overlord'
        ? PALETTE.gold
        : boss.archetype === 'kronos'
          ? PALETTE.cyanBright
          : PALETTE.goldBright;

    ctx.save();
    ctx.translate(boss.x, boss.y);

    if (boss.pendingAttack) {
      const pct = 1 - boss.telegraphTimer / Math.max(0.01, boss.telegraphMax);
      ctx.save();
      ctx.strokeStyle =
        boss.pendingAttack === 'spread'
          ? PALETTE.gold
          : boss.pendingAttack === 'wave'
            ? PALETTE.prismBright
            : PALETTE.coralBright;
      ctx.globalAlpha = 0.35 + pct * 0.6;
      ctx.lineWidth = 2 + pct * 3;
      if (boss.pendingAttack === 'bolts') {
        const offsets = isPhase2
          ? [-boss.w * 0.36, 0, boss.w * 0.36]
          : [-boss.w * 0.34, boss.w * 0.34];
        offsets.forEach((ox) => {
          ctx.beginPath();
          ctx.arc(ox, hh + 6, 18 - pct * 10, 0, Math.PI * 2);
          ctx.stroke();
        });
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, hw * 0.65 + (1 - pct) * 28, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.shadowColor = boss.flash > 0.3 ? PALETTE.white : primaryColor;
    ctx.shadowBlur = boss.flash > 0.3 ? 28 : 18;

    ctx.fillStyle = boss.flash > 0.35 ? PALETTE.white : '#0F1A30';
    ctx.strokeStyle = boss.flash > 0.35 ? PALETTE.white : primaryColor;
    ctx.lineWidth = 2.8;

    if (boss.archetype === 'vanguard') {
      ctx.beginPath();
      ctx.moveTo(-hw, -hh * 0.45);
      ctx.lineTo(-hw + 22, -hh);
      ctx.lineTo(hw - 22, -hh);
      ctx.lineTo(hw, -hh * 0.45);
      ctx.lineTo(hw - 10, hh);
      ctx.lineTo(hw - 36, hh - 10);
      ctx.lineTo(-hw + 36, hh - 10);
      ctx.lineTo(-hw + 10, hh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (boss.archetype === 'aegis') {
      ctx.beginPath();
      ctx.moveTo(0, -hh - 6);
      ctx.lineTo(hw, 0);
      ctx.lineTo(0, hh + 6);
      ctx.lineTo(-hw, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (boss.archetype === 'kronos') {
      // Hexagonal crystal matrix bunker
      ctx.beginPath();
      ctx.moveTo(-hw * 0.55, -hh);
      ctx.lineTo(hw * 0.55, -hh);
      ctx.lineTo(hw, 0);
      ctx.lineTo(hw * 0.55, hh);
      ctx.lineTo(-hw * 0.55, hh);
      ctx.lineTo(-hw, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(221,214,254,0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, hh * 0.65, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-hw, -hh * 0.65);
      ctx.lineTo(-hw + 28, -hh);
      ctx.lineTo(hw - 28, -hh);
      ctx.lineTo(hw, -hh * 0.65);
      ctx.lineTo(hw - 16, hh);
      ctx.lineTo(28, hh);
      ctx.lineTo(0, hh + 12);
      ctx.lineTo(-28, hh);
      ctx.lineTo(-hw + 16, hh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.shadowBlur = 0;

    const eyePulse = 0.8 + Math.sin(boss.pulsePhase * 1.6) * 0.2;
    ctx.fillStyle =
      boss.flash > 0.35 ? PALETTE.white : isPhase2 ? PALETTE.goldBright : secondaryColor;
    ctx.shadowColor = isPhase2 ? PALETTE.gold : primaryColor;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(0, 0, (boss.archetype === 'aegis' ? 18 : 15) * eyePulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.bg;
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();

    if (boss.archetype === 'vanguard' || boss.archetype === 'overlord') {
      ctx.fillStyle = isPhase2 ? PALETTE.coral : PALETTE.cyan;
      ctx.fillRect(-hw + 22, -6, 26, 5);
      ctx.fillRect(hw - 48, -6, 26, 5);
      ctx.fillStyle = PALETTE.coral;
      ctx.fillRect(-hw + 22, 6, 16, 4);
      ctx.fillRect(hw - 38, 6, 16, 4);
    }

    if (boss.archetype === 'aegis') {
      for (const sh of boss.shields) {
        ctx.save();
        ctx.strokeStyle = sh.flash > 0.2 ? PALETTE.white : PALETTE.cyanBright;
        ctx.shadowColor = PALETTE.cyan;
        ctx.shadowBlur = sh.flash > 0.2 ? 18 : 10;
        ctx.lineWidth = sh.thickness;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, sh.radius, sh.angle - sh.arcWidth / 2, sh.angle + sh.arcWidth / 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private renderBossBeams(ctx: CanvasRenderingContext2D, boss: Boss): void {
    for (const bm of boss.beams) {
      const top = TOP_WALL;
      const h = ARENA_HEIGHT - TOP_WALL - 8;

      if (bm.charge > 0) {
        const pct = 1 - bm.charge / Math.max(0.01, bm.maxCharge);
        const flash = 0.35 + Math.sin(this.elapsed * 32) * 0.25;
        ctx.save();
        ctx.fillStyle = `rgba(255, 77, 109, ${0.06 + pct * 0.14})`;
        ctx.fillRect(bm.x - bm.width / 2, top, bm.width, h);

        ctx.strokeStyle = `rgba(255, 148, 168, ${flash})`;
        ctx.setLineDash([10, 10]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bm.x, top);
        ctx.lineTo(bm.x, top + h);
        ctx.stroke();
        ctx.restore();
      } else if (bm.active > 0) {
        const fade = clamp(bm.active / bm.maxActive, 0, 1);
        ctx.save();
        ctx.shadowColor = PALETTE.coral;
        ctx.shadowBlur = 24;
        ctx.fillStyle = `rgba(255, 77, 109, ${0.78 * fade})`;
        ctx.fillRect(bm.x - bm.width / 2, top, bm.width, h);
        ctx.fillStyle = `rgba(255, 245, 247, ${0.9 * fade})`;
        ctx.fillRect(bm.x - bm.width * 0.22, top, bm.width * 0.44, h);
        ctx.restore();
      }
    }
  }

  private renderBossWaves(ctx: CanvasRenderingContext2D, boss: Boss): void {
    for (const wv of boss.waves) {
      const left = WALL_PAD + 4;
      const right = ARENA_WIDTH - WALL_PAD - 4;
      const gapLeft = Math.max(left, wv.gapX - wv.gapWidth / 2);
      const gapRight = Math.min(right, wv.gapX + wv.gapWidth / 2);

      ctx.save();
      ctx.shadowColor = PALETTE.prism;
      ctx.shadowBlur = 14;
      ctx.fillStyle = wv.color;
      if (gapLeft > left) {
        this.roundRect(ctx, left, wv.y - wv.height / 2, gapLeft - left, wv.height, 4);
        ctx.fill();
      }
      if (right > gapRight) {
        this.roundRect(ctx, gapRight, wv.y - wv.height / 2, right - gapRight, wv.height, 4);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderShield(ctx: CanvasRenderingContext2D): void {
    if (this.shieldCharges <= 0 && this.shieldFlash <= 0.01) return;
    const y = ARENA_HEIGHT - 16;
    const left = WALL_PAD + 8;
    const width = ARENA_WIDTH - WALL_PAD * 2 - 16;

    ctx.save();
    const alpha =
      this.shieldCharges > 0
        ? 0.65 + Math.sin(this.elapsed * 6) * 0.15
        : this.shieldFlash;
    ctx.strokeStyle = this.shieldCharges >= 2 ? PALETTE.goldBright : PALETTE.cyanBright;
    ctx.shadowColor = this.shieldCharges >= 2 ? PALETTE.gold : PALETTE.cyan;
    ctx.shadowBlur = 12 + this.shieldFlash * 16;
    ctx.lineWidth = this.shieldCharges >= 2 ? 5 : 3.5;
    ctx.globalAlpha = clamp(alpha + this.shieldFlash * 0.4, 0, 1);

    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(left + width, y);
    ctx.stroke();
    ctx.restore();
  }

  private renderCapsules(ctx: CanvasRenderingContext2D): void {
    for (const cap of this.capsules) {
      const meta = POWERUP_META[cap.type];
      const bob = Math.sin(cap.phase) * 1.5;

      const isHazard = Boolean(meta.isHazard);
      ctx.save();
      ctx.translate(cap.x, cap.y + bob);
      ctx.shadowColor = meta.color;
      ctx.shadowBlur = isHazard ? 14 + Math.sin(this.elapsed * 12) * 4 : 12;

      if (isHazard) {
        // Subtle incoming lane warning guide & chevron at the paddle row
        if (cap.y > 160 && cap.y < this.paddle.y - 26) {
          const proximity = clamp((cap.y - 160) / (this.paddle.y - 186), 0, 1);
          const pulse = 0.45 + Math.sin(this.elapsed * 16) * 0.3;
          ctx.save();
          ctx.setLineDash([4, 6]);
          ctx.strokeStyle = meta.color;
          ctx.globalAlpha = 0.14 + proximity * 0.22;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(0, cap.h / 2 + 4);
          ctx.lineTo(0, this.paddle.y - cap.y - 18);
          ctx.stroke();
          ctx.setLineDash([]);

          // Downward warning triangle aligned with the falling hazard
          const markerY = this.paddle.y - cap.y - 12 - bob;
          ctx.globalAlpha = pulse * (0.55 + proximity * 0.45);
          ctx.fillStyle = meta.color;
          ctx.beginPath();
          ctx.moveTo(0, markerY + 5);
          ctx.lineTo(-5.5, markerY - 4);
          ctx.lineTo(5.5, markerY - 4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Distinct spiked/chamfered octagon danger frame so players immediately dodge
        const hw = cap.w / 2;
        const hh = cap.h / 2;
        const cut = 6;
        ctx.fillStyle = '#1D0712';
        ctx.strokeStyle = meta.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-hw + cut, -hh);
        ctx.lineTo(hw - cut, -hh);
        ctx.lineTo(hw, -hh + cut);
        ctx.lineTo(hw, hh - cut);
        ctx.lineTo(hw - cut, hh);
        ctx.lineTo(-hw + cut, hh);
        ctx.lineTo(-hw, hh - cut);
        ctx.lineTo(-hw, -hh + cut);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Pulsing warning triangle (!) badge perched right above the hazard capsule
        const triY = -hh - 9;
        const warnScale = 0.92 + Math.sin(this.elapsed * 14 + cap.phase) * 0.1;
        ctx.save();
        ctx.translate(0, triY);
        ctx.scale(warnScale, warnScale);
        ctx.fillStyle = meta.color;
        ctx.beginPath();
        ctx.moveTo(0, -6.5);
        ctx.lineTo(6.5, 4.5);
        ctx.lineTo(-6.5, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#1D0712';
        ctx.fillRect(-0.9, -3, 1.8, 3.8);
        ctx.fillRect(-0.9, 1.6, 1.8, 1.6);
        ctx.restore();
      } else {
        ctx.fillStyle = '#0B1324';
        ctx.strokeStyle = meta.color;
        ctx.lineWidth = 2.1;
        this.roundRect(ctx, -cap.w / 2, -cap.h / 2, cap.w, cap.h, 12);
        ctx.fill();
        ctx.stroke();
      }

      ctx.shadowBlur = 0;

      ctx.save();
      ctx.translate(-15, 0);
      ctx.fillStyle = meta.color;
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      switch (cap.type) {
        case 'multiBall':
          ctx.beginPath();
          ctx.arc(0, -3.2, 2.3, 0, Math.PI * 2);
          ctx.arc(-3.6, 2.4, 2.3, 0, Math.PI * 2);
          ctx.arc(3.6, 2.4, 2.3, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'laser':
          ctx.fillRect(-3.5, -5.5, 2.2, 11);
          ctx.fillRect(1.3, -5.5, 2.2, 11);
          break;
        case 'wide':
          ctx.beginPath();
          ctx.moveTo(-6, 0);
          ctx.lineTo(6, 0);
          ctx.moveTo(-3, -3.2);
          ctx.lineTo(-6, 0);
          ctx.lineTo(-3, 3.2);
          ctx.moveTo(3, -3.2);
          ctx.lineTo(6, 0);
          ctx.lineTo(3, 3.2);
          ctx.stroke();
          break;
        case 'slow':
          ctx.beginPath();
          ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -3.2);
          ctx.moveTo(0, 0);
          ctx.lineTo(2.8, 1.5);
          ctx.stroke();
          break;
        case 'shield':
          ctx.beginPath();
          ctx.moveTo(-5.5, 1);
          ctx.lineTo(0, -4.5);
          ctx.lineTo(5.5, 1);
          ctx.moveTo(-4, 4.5);
          ctx.lineTo(4, 4.5);
          ctx.stroke();
          break;
        case 'fireball':
          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.quadraticCurveTo(6, -1, 4.2, 4.2);
          ctx.quadraticCurveTo(0, 7, -4.2, 4.2);
          ctx.quadraticCurveTo(-6, -1, 0, -6);
          ctx.fill();
          ctx.fillStyle = PALETTE.goldBright;
          ctx.beginPath();
          ctx.arc(0, 1.8, 2.1, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'shrink':
          // Inward pinching arrows (><)
          ctx.beginPath();
          ctx.moveTo(-6, -3.2);
          ctx.lineTo(-2, 0);
          ctx.lineTo(-6, 3.2);
          ctx.moveTo(6, -3.2);
          ctx.lineTo(2, 0);
          ctx.lineTo(6, 3.2);
          ctx.stroke();
          break;
        case 'freeze':
          // Padlock / crossbars
          ctx.strokeRect(-4, -1, 8, 6);
          ctx.beginPath();
          ctx.arc(0, -1, 2.8, Math.PI, 0);
          ctx.stroke();
          break;
        case 'invert':
          // Reversed double arrow
          ctx.beginPath();
          ctx.moveTo(-5, -2.5);
          ctx.lineTo(5, -2.5);
          ctx.lineTo(2.5, -5);
          ctx.moveTo(5, 2.5);
          ctx.lineTo(-5, 2.5);
          ctx.lineTo(-2.5, 5);
          ctx.stroke();
          break;
        case 'turbo':
          // Fast double chevron (>>)
          ctx.beginPath();
          ctx.moveTo(-5, -4);
          ctx.lineTo(-0.5, 0);
          ctx.lineTo(-5, 4);
          ctx.moveTo(0.5, -4);
          ctx.lineTo(5, 0);
          ctx.lineTo(0.5, 4);
          ctx.stroke();
          break;
      }
      ctx.restore();

      ctx.fillStyle = isHazard ? '#FFE4E6' : PALETTE.white;
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(meta.short, -3, 0.5);
      ctx.restore();
    }
  }

  private renderProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const proj of this.projectiles) {
      ctx.save();
      ctx.translate(proj.x, proj.y);
      ctx.shadowColor = proj.color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = proj.color;
      if (proj.owner === 'player') {
        this.roundRect(ctx, -proj.w / 2, -proj.h / 2, proj.w, proj.h, 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.white;
        ctx.fillRect(-1, -proj.h / 2 + 2, 2, proj.h - 4);
      } else {
        this.roundRect(ctx, -proj.w / 2, -proj.h / 2, proj.w, proj.h, proj.w / 2);
        ctx.fill();
        ctx.fillStyle = PALETTE.white;
        ctx.beginPath();
        ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderBalls(ctx: CanvasRenderingContext2D): void {
    const isFire = this.isFireballActive();
    const isSlow = this.slowTimer > 0;
    const skin = this.getSkin();
    const trailColor = isFire ? '#FB923C' : isSlow ? '#A5B4FC' : skin.ballTrail;
    const fillColor = isFire ? PALETTE.goldBright : skin.ballFill;

    for (const ball of this.balls) {
      for (let i = 0; i < ball.trail.length; i++) {
        const pt = ball.trail[i];
        const t = (i + 1) / (ball.trail.length + 1);
        ctx.fillStyle = isFire && i > ball.trail.length / 2 ? PALETTE.goldBright : trailColor;
        ctx.globalAlpha = t * (this.mode === 'TITLE_MENU' ? 0.25 : isFire ? 0.6 : 0.42);
        ctx.beginPath();
        ctx.arc(
          pt.x,
          pt.y,
          ball.radius * (0.35 + t * (isFire ? 0.85 : 0.62)),
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.save();
      ctx.translate(ball.x, ball.y);

      // Subtle spinning energy ring glint on high-spin curve shots!
      if (Math.abs(ball.spin) > 0.25) {
        ctx.strokeStyle = isFire ? PALETTE.goldBright : skin.ballTrail;
        ctx.globalAlpha = Math.min(0.7, Math.abs(ball.spin) * 0.75);
        ctx.lineWidth = 1.5;
        const spinAng = this.elapsed * 16 * Math.sign(ball.spin);
        ctx.beginPath();
        ctx.arc(0, 0, ball.radius + 3.2, spinAng, spinAng + Math.PI * 1.1);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.shadowColor = isFire
        ? '#FB923C'
        : ball.flash > 0.3
          ? PALETTE.goldBright
          : trailColor;
      ctx.shadowBlur = isFire ? 20 : 15;
      ctx.fillStyle = ball.flash > 0.35 ? PALETTE.white : fillColor;
      ctx.beginPath();
      ctx.arc(0, 0, isFire ? ball.radius * 1.12 : ball.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = PALETTE.white;
      ctx.beginPath();
      ctx.arc(
        -ball.radius * 0.26,
        -ball.radius * 0.26,
        ball.radius * 0.42,
        0,
        Math.PI * 2,
      );
      ctx.fill();
      ctx.restore();
    }
  }

  private renderPaddle(ctx: CanvasRenderingContext2D): void {
    const p = this.paddle;
    const fever = this.feverTimer > 0;
    const skin = this.getSkin();

    for (const g of p.ghosts) {
      const a = (g.life / g.maxLife) * 0.4;
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.fillStyle = fever ? PALETTE.gold : skin.paddleStroke;
      ctx.globalAlpha = a;
      this.roundRect(ctx, -g.width / 2, -p.height / 2, g.width, p.height, 8);
      ctx.fill();
      ctx.restore();
    }

    const blinking = p.invulnTimer > 0 && Math.floor(p.invulnTimer * 14) % 2 === 0;
    if (blinking) return;

    const stretchX = 1 + p.squash * 0.1 + (p.dashTimer > 0 ? 0.14 : 0);
    const squashY = 1 - p.squash * 0.22 - (p.dashTimer > 0 ? 0.18 : 0);
    const hw = p.width / 2;
    const hh = p.height / 2;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(stretchX, squashY);

    if (this.mode === 'TITLE_MENU') ctx.globalAlpha = 0.6;

    if (this.laserTimer > 0) {
      ctx.fillStyle = PALETTE.coral;
      ctx.shadowColor = PALETTE.coral;
      ctx.shadowBlur = 10;
      const podOff = hw * 0.72;
      this.roundRect(ctx, -podOff - 5, -hh - 8, 10, 12, 3);
      ctx.fill();
      this.roundRect(ctx, podOff - 5, -hh - 8, 10, 12, 3);
      ctx.fill();
      if ((this.activePerks.triBeam ?? 0) > 0) {
        ctx.fillStyle = PALETTE.goldBright;
        this.roundRect(ctx, -4, -hh - 10, 8, 12, 3);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    }

    ctx.shadowColor = this.freezeTimer > 0
      ? '#FB7185'
      : this.shrinkTimer > 0
        ? '#FF4D6D'
        : this.invertTimer > 0
          ? '#C084FC'
          : fever
            ? PALETTE.gold
            : this.laserTimer > 0
              ? PALETTE.coral
              : skin.paddleStroke;
    ctx.shadowBlur = p.flash > 0.2 ? 22 : fever ? 18 : 13;

    ctx.fillStyle =
      p.flash > 0.4
        ? PALETTE.white
        : this.freezeTimer > 0
          ? '#291222'
          : '#0F1E38';
    ctx.strokeStyle =
      p.flash > 0.4
        ? PALETTE.white
        : this.freezeTimer > 0
          ? '#FB7185'
          : this.shrinkTimer > 0
            ? '#FF4D6D'
            : this.invertTimer > 0
              ? '#C084FC'
              : fever
                ? PALETTE.goldBright
                : skin.paddleStroke;
    ctx.lineWidth = 2.4;
    this.roundRect(ctx, -hw, -hh, p.width, p.height, 8);
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;

    const coreW = p.width * 0.52;
    ctx.fillStyle =
      p.flash > 0.4
        ? PALETTE.white
        : this.freezeTimer > 0
          ? '#FDA4AF'
          : fever
            ? PALETTE.goldBright
            : skin.paddleCore;
    this.roundRect(ctx, -coreW / 2, -2.5, coreW, 5, 2.5);
    ctx.fill();

    ctx.fillStyle = this.laserTimer > 0 ? PALETTE.coral : skin.paddleCap;
    this.roundRect(ctx, -hw + 5, -3.5, 10, 7, 2);
    ctx.fill();
    this.roundRect(ctx, hw - 15, -3.5, 10, 7, 2);
    ctx.fill();

    // Custom Trophy Room paddle decal vector overlay
    if (this.decalId !== 'none' && p.flash <= 0.4) {
      this.renderPaddleDecal(ctx, hw, hh, skin.paddleCore, fever);
    }

    // Hazard status brackets directly on the paddle for instant readability
    if (this.freezeTimer > 0) {
      ctx.strokeStyle = '#FDA4AF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-hw - 6, -hh - 3);
      ctx.lineTo(-hw - 6, hh + 3);
      ctx.moveTo(hw + 6, -hh - 3);
      ctx.lineTo(hw + 6, hh + 3);
      ctx.stroke();

      // Tiny diagonal lock bars across the paddle
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(-10, -hh);
      ctx.lineTo(10, hh);
      ctx.moveTo(10, -hh);
      ctx.lineTo(-10, hh);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    if (this.invertTimer > 0) {
      ctx.fillStyle = '#E9D5FF';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⇄', -hw - 12, 0.5);
      ctx.fillText('⇄', hw + 12, 0.5);
    }

    ctx.restore();

    if (this.mode === 'PLAYING' && p.dashCooldown > 0) {
      const ratio = 1 - p.dashCooldown / this.getDashCooldownDuration();
      const barW = 48;
      ctx.save();
      ctx.fillStyle = 'rgba(30, 49, 86, 0.7)';
      ctx.fillRect(p.x - barW / 2, p.y + hh + 6, barW, 2.5);
      ctx.fillStyle = skin.paddleStroke;
      ctx.fillRect(p.x - barW / 2, p.y + hh + 6, barW * ratio, 2.5);
      ctx.restore();
    }
  }

  private renderPaddleDecal(
    ctx: CanvasRenderingContext2D,
    hw: number,
    hh: number,
    coreColor: string,
    fever: boolean,
  ): void {
    ctx.save();
    ctx.beginPath();
    this.roundRect(ctx, -hw + 2, -hh + 1.5, hw * 2 - 4, hh * 2 - 3, 6);
    ctx.clip();

    if (this.decalId === 'chevrons') {
      ctx.strokeStyle = fever ? '#FEF08A' : '#FBBF24';
      ctx.lineWidth = 2.6;
      ctx.globalAlpha = 0.82;
      for (const side of [-1, 1]) {
        for (let i = 0; i < 2; i++) {
          const cx = side * (hw * 0.42 + i * 11);
          ctx.beginPath();
          ctx.moveTo(cx - side * 5, -hh + 2);
          ctx.lineTo(cx + side * 2, 0);
          ctx.lineTo(cx - side * 5, hh - 2);
          ctx.stroke();
        }
      }
    } else if (this.decalId === 'twinFangs') {
      ctx.fillStyle = '#FF4D6D';
      ctx.globalAlpha = 0.9;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * (hw * 0.25), -hh + 2);
        ctx.lineTo(side * (hw * 0.56), -hh + 2);
        ctx.lineTo(side * (hw * 0.42), hh - 3);
        ctx.closePath();
        ctx.fill();
      }
    } else if (this.decalId === 'solarCrest') {
      ctx.strokeStyle = '#FB923C';
      ctx.fillStyle = '#FDE68A';
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.moveTo(0, -hh + 1.5);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, hh - 1.5);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-hw * 0.58, 0);
      ctx.lineTo(-16, 0);
      ctx.moveTo(16, 0);
      ctx.lineTo(hw * 0.58, 0);
      ctx.stroke();
    } else if (this.decalId === 'prismCore') {
      ctx.strokeStyle = '#DDD6FE';
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.9;
      for (const ox of [-18, 0, 18]) {
        ctx.fillStyle = ox === 0 ? '#C4B5FD' : '#22D3EE';
        ctx.beginPath();
        ctx.moveTo(ox, -5.5);
        ctx.lineTo(ox + 6, 0);
        ctx.lineTo(ox, 5.5);
        ctx.lineTo(ox - 6, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (this.decalId === 'pulseWave') {
      ctx.strokeStyle = fever ? '#FDE68A' : '#22D3EE';
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      const span = hw * 0.72;
      ctx.moveTo(-span, 0);
      for (let x = -span; x <= span; x += 4) {
        const y = Math.sin(x * 0.25 - this.elapsed * 7) * 3.8;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (this.decalId === 'starlightWing') {
      ctx.strokeStyle = '#6EE7B7';
      ctx.fillStyle = coreColor;
      ctx.lineWidth = 1.8;
      ctx.globalAlpha = 0.9;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 12, 0);
        ctx.lineTo(side * (hw * 0.68), -hh + 3);
        ctx.moveTo(side * 16, 2.5);
        ctx.lineTo(side * (hw * 0.6), hh - 3);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private renderPaddlePowerBadges(ctx: CanvasRenderingContext2D): void {
    if (this.mode !== 'PLAYING') return;
    const count = this.equippedPowers.length;
    if (count === 0) return;

    const p = this.paddle;
    const blinking = p.invulnTimer > 0 && Math.floor(p.invulnTimer * 14) % 2 === 0;
    if (blinking) return;

    const size = 19;
    const half = size / 2;
    const gap = 7;
    const step = size + gap;
    const totalW = count * size + (count - 1) * gap;
    const centerX = clamp(
      p.x,
      WALL_PAD + totalW / 2 + 6,
      ARENA_WIDTH - WALL_PAD - totalW / 2 - 6,
    );
    const hasStuckBall = this.balls.some((b) => b.stuck);
    const laserOffset = this.laserTimer > 0 ? 6 : 0;
    const baseY = p.y - p.height / 2 - (hasStuckBall ? 35 : 22) - laserOffset;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < count; i++) {
      const powerId = this.equippedPowers[i];
      const def = ACTIVE_POWERS[powerId];
      if (!def) continue;

      const rem = Math.max(0, this.powerCooldowns[i] ?? 0);
      const ready = rem <= 0;
      const ratio = ready ? 1 : clamp(1 - rem / def.cooldown, 0, 1);
      const pop = this.powerBadgePop[i] ?? 0;
      const popScale = 1 + Math.sin(pop * Math.PI) * 0.28;
      const bob = Math.sin(this.elapsed * 3.6 + i * 0.85) * 1.1;

      const bx = centerX - totalW / 2 + half + i * step;
      const by = baseY + bob;

      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(popScale, popScale);

      if (pop > 0) {
        const ringAlpha = pop * 0.65;
        const ringExpand = (1 - pop) * 7;
        ctx.strokeStyle = def.accent;
        ctx.globalAlpha = ringAlpha;
        ctx.lineWidth = 1.6;
        this.roundRect(
          ctx,
          -half - ringExpand,
          -half - ringExpand,
          size + ringExpand * 2,
          size + ringExpand * 2,
          6,
        );
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (ready) {
        ctx.shadowColor = def.accent;
        ctx.shadowBlur = 8 + pop * 10;
        ctx.fillStyle = 'rgba(10, 18, 36, 0.92)';
        this.roundRect(ctx, -half, -half, size, size, 5);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Top glossy edge strip so ready state reads immediately without relying only on color
        ctx.fillStyle = def.accent;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(-half + 4, -half + 1.5, size - 8, 2);
        ctx.globalAlpha = 1;

        ctx.strokeStyle = def.accent;
        ctx.lineWidth = 1.8;
        this.roundRect(ctx, -half, -half, size, size, 5);
        ctx.stroke();

        ctx.fillStyle = PALETTE.white;
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillText(String(i + 1), 0, 1);
      } else {
        ctx.fillStyle = 'rgba(10, 18, 36, 0.62)';
        this.roundRect(ctx, -half, -half, size, size, 5);
        ctx.fill();

        // Bottom-up recharge fill clipped inside the rounded badge
        if (ratio > 0) {
          ctx.save();
          this.roundRect(ctx, -half, -half, size, size, 5);
          ctx.clip();
          const fillH = size * ratio;
          const fillY = half - fillH;
          ctx.fillStyle = def.accent;
          ctx.globalAlpha = 0.34;
          ctx.fillRect(-half, fillY, size, fillH);
          ctx.globalAlpha = 0.85;
          ctx.fillRect(-half, fillY, size, 1.5);
          ctx.restore();
        }

        ctx.strokeStyle = 'rgba(100, 116, 139, 0.5)';
        ctx.lineWidth = 1.2;
        this.roundRect(ctx, -half, -half, size, size, 5);
        ctx.stroke();

        ctx.fillStyle = 'rgba(203, 213, 225, 0.62)';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillText(String(i + 1), 0, 0.5);
      }

      ctx.restore();
    }

    ctx.restore();
  }

  private renderLightning(ctx: CanvasRenderingContext2D): void {
    for (const arc of this.lightningArcs) {
      if (arc.points.length < 2) continue;
      const alpha = arc.life / arc.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = arc.color;
      ctx.shadowColor = arc.color;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2.6 * alpha;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(arc.points[0].x, arc.points[0].y);
      for (let i = 1; i < arc.points.length; i++) {
        ctx.lineTo(arc.points[i].x, arc.points[i].y);
      }
      ctx.stroke();

      ctx.strokeStyle = PALETTE.white;
      ctx.lineWidth = 1.1 * alpha;
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderShockwaves(ctx: CanvasRenderingContext2D): void {
    for (const s of this.shockwaves) {
      if (!s.active) continue;
      const alpha = s.life / s.maxLife;
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = s.lineWidth * alpha;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      const alpha = p.life / p.maxLife;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.shape === 'spark') {
        ctx.fillRect(-p.size, -p.size * 0.35, p.size * 2, p.size * 0.7);
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      }
      ctx.restore();
    }
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D): void {
    for (const f of this.floatingTexts) {
      if (!f.active) continue;
      const alpha = Math.min(1, (f.life / f.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = f.color;
      ctx.font = `700 ${Math.round(14 * f.scale)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  private reducePowerCooldowns(seconds: number): void {
    for (let i = 0; i < this.equippedPowers.length; i++) {
      const prev = this.powerCooldowns[i] ?? 0;
      if (prev > 0) {
        const next = Math.max(0, prev - seconds);
        this.powerCooldowns[i] = next;
        if (next === 0) {
          this.powerBadgePop[i] = 1;
        }
      }
    }
  }

  private maybeDropCoin(x: number, y: number, kind: Brick['kind']): void {
    if (this.coinDrops.length >= 3) return;
    // Scarce coin drops from very few bricks
    const isRichBrick =
      kind === 'gold' || kind === 'prism' || kind === 'explosive';
    const chance = isRichBrick ? 0.055 : 0.018;
    if (Math.random() > chance) return;

    this.coinDrops.push({
      id: allocId(),
      x: clamp(x, WALL_PAD + 28, ARENA_WIDTH - WALL_PAD - 28),
      y,
      vy: 138,
      value: isRichBrick ? 2 : 1,
      phase: Math.random() * Math.PI * 2,
    });
  }

  private updateCoins(dt: number): void {
    const p = this.paddle;
    const pLeft = p.x - p.width / 2 - 8;
    const pRight = p.x + p.width / 2 + 8;
    const pTop = p.y - p.height / 2 - 8;
    const pBottom = p.y + p.height / 2 + 10;
    const magStacks = this.activePerks.magneticRim ?? 0;

    for (let i = this.coinDrops.length - 1; i >= 0; i--) {
      const c = this.coinDrops[i];
      if (!c) continue;
      const coinFallMult = this.hasMutator('zeroGravity') ? 0.62 : 1;
      c.y += c.vy * coinFallMult * dt;
      c.phase += dt * 7;
      if (this.hasMutator('zeroGravity')) {
        c.x = clamp(
          c.x + Math.sin(c.phase * 0.55 + c.id) * 42 * dt,
          WALL_PAD + 20,
          ARENA_WIDTH - WALL_PAD - 20,
        );
      }

      const dist = Math.hypot(p.x - c.x, p.y - c.y);
      if (magStacks > 0 || this.hasDailyMod('magnetField') || dist < 130) {
        const pull = 210 + magStacks * 70;
        c.x += clamp((p.x - c.x) * 3.4, -pull, pull) * dt;
      }

      if (c.x >= pLeft && c.x <= pRight && c.y >= pTop && c.y <= pBottom) {
        this.coinDrops.splice(i, 1);
        const awarded = this.grantCoins(c.value);
        this.audio.powerUp();
        this.haptic(10);
        this.spawnParticles(c.x, c.y, PALETTE.goldBright, 10, 190, 'spark');
        const en = ENGINE_I18N[this.locale];
        const label =
          awarded > 0
            ? `+${awarded} ${awarded === 1 ? en.coin : en.coins}`
            : en.bonus;
        this.spawnFloatingText(
          c.x,
          c.y - 14,
          label,
          PALETTE.goldBright,
          1.05,
        );
        continue;
      }

      if (c.y > ARENA_HEIGHT + 24) {
        this.coinDrops.splice(i, 1);
      }
    }
  }

  private executeActivePower(powerId: ActivePowerId): void {
    const px = this.paddle.x;
    const py = this.paddle.y - this.paddle.height / 2;
    const def = ACTIVE_POWERS[powerId];
    this.triggerAnnouncement(
      POWER_I18N[this.locale][powerId]?.name ?? def.name,
      def.accent,
      1.5,
    );

    if (powerId === 'cometVolley') {
      // 3 fiery balls in different directions that NEVER bounce — burn through everything to the top wall!
      const anglesDeg = [-24, 0, 24];
      const speed = 640;
      for (const deg of anglesDeg) {
        const rad = ((deg - 90) * Math.PI) / 180;
        this.comets.push({
          id: allocId(),
          x: px,
          y: py - 10,
          vx: Math.cos(rad) * speed,
          vy: Math.sin(rad) * speed,
          radius: 11,
          trail: [],
          hitIds: new Set<number>(),
          bossHitCooldown: 0,
        });
      }
      this.audio.feverStart();
      this.addShake(0.32);
      this.screenFlash = 0.22;
      this.screenFlashColor = '#FB923C';
      this.spawnShockwave(px, py, '#FB923C', 110, 4);
      this.spawnParticles(px, py, '#FB923C', 20, 260, 'spark');
      return;
    }

    if (powerId === 'aegisDome') {
      this.shieldCharges = Math.min(4, this.shieldCharges + 2);
      this.shieldFlash = 1;
      this.projectiles = this.projectiles.filter(
        (pr) => pr.owner === 'player' || pr.y < 290,
      );
      if (this.boss) {
        this.boss.waves = this.boss.waves.filter((w) => w.y < 320);
      }
      this.audio.powerUp();
      this.addShake(0.24);
      this.spawnShockwave(px, py, PALETTE.cyanBright, 220, 4);
      this.spawnParticles(px, ARENA_HEIGHT - 22, PALETTE.cyanBright, 22, 220, 'spark');
      return;
    }

    if (powerId === 'prismBolt') {
      const width = 76;
      this.powerBeams.push({
        x: px,
        width,
        life: 0.45,
        maxLife: 0.45,
        color: PALETTE.cyanBright,
      });
      this.audio.lightning();
      this.audio.bossBeamFire();
      this.addShake(0.42);
      this.addHitstop(0.035);
      this.screenFlash = 0.24;
      this.screenFlashColor = PALETTE.cyanBright;

      for (let i = this.bricks.length - 1; i >= 0; i--) {
        if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
        const b = this.bricks[i];
        if (!b || b.kind === 'bumper') continue;
        const bx = b.x + b.w / 2;
        if (Math.abs(bx - px) <= width / 2 + b.w / 2) {
          this.damageBrick(
            b,
            10,
            bx,
            b.y + b.h / 2,
            false,
            true,
            undefined,
            true,
          );
        }
      }
      if (this.boss && this.mode === 'PLAYING' && this.killCamTimer <= 0) {
        const hitCore = Math.abs(this.boss.x - px) <= width / 2 + this.boss.w / 2;
        if (hitCore) {
          this.damageBoss(10, this.boss.x, this.boss.y);
        }
      }
      if (this.mode === 'PLAYING' && this.killCamTimer <= 0) {
        this.triggerChainLightning(px, 210, 3, 2, PALETTE.cyanBright);
      }
      return;
    }

    if (powerId === 'chronoFreeze') {
      this.chronoTimer = 7.0;
      this.projectiles = this.projectiles.filter(
        (pr) => pr.owner === 'player' || Math.hypot(pr.x - px, pr.y - py) > 260,
      );
      this.audio.prismSplit();
      this.addShake(0.22);
      this.screenFlash = 0.2;
      this.screenFlashColor = '#A5B4FC';
      this.spawnShockwave(ARENA_WIDTH / 2, ARENA_HEIGHT / 2, '#A5B4FC', 460, 4);
      return;
    }

    if (powerId === 'solarBarrage') {
      const innerLeft = WALL_PAD + 80;
      const innerW = ARENA_WIDTH - (WALL_PAD + 80) * 2;
      const count = 5;
      this.audio.bossBeamFire();
      this.audio.feverStart();
      this.addShake(0.4);
      this.screenFlash = 0.22;
      this.screenFlashColor = PALETTE.goldBright;

      for (let i = 0; i < count; i++) {
        const lx = innerLeft + (innerW * i) / (count - 1);
        const lw = 34;
        this.powerBeams.push({
          x: lx,
          width: lw,
          life: 0.48,
          maxLife: 0.48,
          color: PALETTE.goldBright,
        });
        for (let bIdx = this.bricks.length - 1; bIdx >= 0; bIdx--) {
          if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
          const b = this.bricks[bIdx];
          if (!b || b.kind === 'bumper') continue;
          const bx = b.x + b.w / 2;
          if (Math.abs(bx - lx) <= lw / 2 + b.w / 2) {
            this.damageBrick(b, 4, bx, b.y + b.h / 2, false, true);
          }
        }
        if (this.boss && this.mode === 'PLAYING' && this.killCamTimer <= 0) {
          if (Math.abs(this.boss.x - lx) <= lw / 2 + this.boss.w / 2) {
            this.damageBoss(3, lx, this.boss.y);
          }
        }
      }
      return;
    }

    if (powerId === 'singularity') {
      const sx = this.boss ? this.boss.x : ARENA_WIDTH / 2;
      const sy = this.boss ? this.boss.y : 225;
      this.singularities.push({
        x: sx,
        y: sy,
        radius: 195,
        life: 2.35,
        maxLife: 2.35,
        tickTimer: 0.12,
      });
      this.audio.bossWarning();
      this.addShake(0.32);
      this.spawnShockwave(sx, sy, PALETTE.prismBright, 200, 4);
    }
  }

  private updateComets(dt: number): void {
    for (let i = this.comets.length - 1; i >= 0; i--) {
      if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
      const c = this.comets[i];
      if (!c) continue;

      c.trail.push({ x: c.x, y: c.y });
      if (c.trail.length > 14) c.trail.shift();

      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.bossHitCooldown = Math.max(0, c.bossHitCooldown - dt);

      if (Math.random() < 0.7) {
        this.spawnParticles(c.x, c.y, '#FB923C', 1, 90, 'spark');
      }

      // Pierce and burn every brick in path — NO bouncing!
      for (let bIdx = this.bricks.length - 1; bIdx >= 0; bIdx--) {
        if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
        const b = this.bricks[bIdx];
        if (!b || b.kind === 'bumper' || c.hitIds.has(b.id)) continue;
        const cx = clamp(c.x, b.x, b.x + b.w);
        const cy = clamp(c.y, b.y, b.y + b.h);
        const dx = c.x - cx;
        const dy = c.y - cy;
        if (dx * dx + dy * dy <= (c.radius + 4) * (c.radius + 4)) {
          c.hitIds.add(b.id);
          this.damageBrick(b, 8, cx, cy, false, true);
        }
      }

      // Damage bosses on pass-through
      if (this.boss && c.bossHitCooldown <= 0 && this.mode === 'PLAYING' && this.killCamTimer <= 0) {
        const boss = this.boss;
        const hitCore =
          c.x + c.radius >= boss.x - boss.w / 2 &&
          c.x - c.radius <= boss.x + boss.w / 2 &&
          c.y + c.radius >= boss.y - boss.h / 2 &&
          c.y - c.radius <= boss.y + boss.h / 2;
        let hitTwin = false;
        if (boss.archetype === 'twins' && boss.twins.length > 0) {
          for (const hull of boss.twins) {
            if (
              c.x + c.radius >= hull.x - hull.w / 2 &&
              c.x - c.radius <= hull.x + hull.w / 2 &&
              c.y + c.radius >= hull.y - hull.h / 2 &&
              c.y - c.radius <= hull.y + hull.h / 2
            ) {
              hitTwin = true;
              hull.flash = 1;
              break;
            }
          }
        }
        if (hitCore || hitTwin) {
          c.bossHitCooldown = 0.25;
          this.damageBoss(5, c.x, c.y);
          if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
        }
      }

      // Disappear cleanly upon exiting the top or side edges
      if (
        c.y + c.radius < TOP_WALL - 24 ||
        c.x < WALL_PAD - 30 ||
        c.x > ARENA_WIDTH - WALL_PAD + 30
      ) {
        this.spawnParticles(c.x, Math.max(TOP_WALL, c.y), PALETTE.goldBright, 8, 160, 'spark');
        this.comets.splice(i, 1);
      }
    }
  }

  private updatePowerEffects(dt: number): void {
    for (let i = this.powerBeams.length - 1; i >= 0; i--) {
      this.powerBeams[i].life -= dt;
      if (this.powerBeams[i].life <= 0) this.powerBeams.splice(i, 1);
    }

    for (let i = this.singularities.length - 1; i >= 0; i--) {
      if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
      const sg = this.singularities[i];
      if (!sg) continue;
      sg.life -= dt;
      sg.tickTimer -= dt;

      if (sg.tickTimer <= 0) {
        sg.tickTimer = 0.45;
        this.spawnShockwave(sg.x, sg.y, PALETTE.prismBright, sg.radius, 2.5);
        this.addShake(0.16);
        for (let bIdx = this.bricks.length - 1; bIdx >= 0; bIdx--) {
          if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
          const b = this.bricks[bIdx];
          if (!b || b.kind === 'bumper') continue;
          const bx = b.x + b.w / 2;
          const by = b.y + b.h / 2;
          if (Math.hypot(bx - sg.x, by - sg.y) <= sg.radius) {
            this.damageBrick(b, 2, bx, by, true, false, undefined, true);
          }
        }
        if (this.boss && this.mode === 'PLAYING' && this.killCamTimer <= 0) {
          if (Math.hypot(this.boss.x - sg.x, this.boss.y - sg.y) <= sg.radius + 50) {
            this.damageBoss(3, this.boss.x, this.boss.y);
            if (this.mode !== 'PLAYING' || this.killCamTimer > 0) return;
          }
        }
      }

      if (sg.life <= 0) {
        this.spawnShockwave(sg.x, sg.y, PALETTE.goldBright, sg.radius * 1.15, 4);
        this.spawnParticles(sg.x, sg.y, PALETTE.prismBright, 26, 300, 'spark');
        this.singularities.splice(i, 1);
      }
    }
  }

  private renderCoins(ctx: CanvasRenderingContext2D): void {
    for (const c of this.coinDrops) {
      const spinScale = Math.max(0.28, Math.abs(Math.cos(c.phase)));
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(spinScale, 1);
      ctx.shadowColor = PALETTE.gold;
      ctx.shadowBlur = 12;
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.goldBright;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#060A14';
      ctx.beginPath();
      ctx.moveTo(0, -5);
      ctx.lineTo(4, 0);
      ctx.lineTo(0, 5);
      ctx.lineTo(-4, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  private renderComets(ctx: CanvasRenderingContext2D): void {
    for (const c of this.comets) {
      // Ember trail
      for (let i = 0; i < c.trail.length; i++) {
        const pt = c.trail[i];
        const t = (i + 1) / c.trail.length;
        ctx.save();
        ctx.globalAlpha = t * 0.55;
        ctx.fillStyle = t > 0.6 ? PALETTE.goldBright : '#FB923C';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, c.radius * (0.4 + t * 0.65), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Blazing core
      ctx.save();
      ctx.shadowColor = '#FB923C';
      ctx.shadowBlur = 18;
      ctx.fillStyle = PALETTE.goldBright;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FF4D6D';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderPowerEffects(ctx: CanvasRenderingContext2D): void {
    for (const bm of this.powerBeams) {
      const alpha = Math.max(0, bm.life / bm.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = bm.color;
      ctx.shadowColor = bm.color;
      ctx.shadowBlur = 22;
      ctx.fillRect(
        bm.x - (bm.width * alpha) / 2,
        TOP_WALL,
        bm.width * alpha,
        PADDLE_Y - TOP_WALL,
      );
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(
        bm.x - (bm.width * 0.3 * alpha) / 2,
        TOP_WALL,
        bm.width * 0.3 * alpha,
        PADDLE_Y - TOP_WALL,
      );
      ctx.restore();
    }

    for (const sg of this.singularities) {
      const pulse = 0.85 + Math.sin(this.elapsed * 18) * 0.15;
      const alpha = Math.min(1, sg.life / 0.45);
      ctx.save();
      ctx.translate(sg.x, sg.y);
      ctx.globalAlpha = alpha;
      const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, sg.radius * pulse);
      grad.addColorStop(0, 'rgba(6, 10, 20, 0.95)');
      grad.addColorStop(0.32, 'rgba(167, 139, 250, 0.52)');
      grad.addColorStop(0.7, 'rgba(34, 211, 238, 0.16)');
      grad.addColorStop(1, 'rgba(167, 139, 250, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, sg.radius * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.prismBright;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 28 + Math.sin(this.elapsed * 14) * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
  ): void {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }
}
