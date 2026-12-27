import {
  ARENA_WIDTH,
  PALETTE,
  WALL_PAD,
  type Boss,
  type BossArchetype,
  type Brick,
  type BrickKind,
} from './types';

let nextEntityId = 1;
export function allocId(): number {
  return nextEntityId++;
}

export function isBossStage(stage: number): boolean {
  return stage > 0 && stage % 5 === 0;
}

const COLS = 12;
const GAP = 7;
const PLAY_INNER_W = ARENA_WIDTH - WALL_PAD * 2 - 44;
const BRICK_W = (PLAY_INNER_W - GAP * (COLS - 1)) / COLS;
const BRICK_H = 24;
const GRID_START_X = (ARENA_WIDTH - (BRICK_W * COLS + GAP * (COLS - 1))) / 2;
const GRID_START_Y = 98;

const PATTERNS: string[][] = [
  [
    '..CCCCCCCC..',
    '.CRRRGGRRRC.',
    'CR..GGGG..RC',
    'CC..PCCP..CC',
    '.R..X..X..R.',
    '..CCCCCCCC..',
  ],
  [
    'C..GGGGGG..C',
    'RC.RRRRRR.CR',
    'ARC.PCCP.CRA',
    '.ARC.XX.CRA.',
    '..ARCCCCRA..',
    '...GGGGGG...',
  ],
  [
    'CCCCA..ACCCC',
    'CRGGC..CGGCR',
    'CRXGP..PGXRC',
    'CRGGC..CGGCR',
    'A...RRRR...A',
    '.CC.CCCC.CC.',
  ],
  [
    '.....GG.....',
    '....CRRC....',
    '...PAGGGAP..',
    '..CRGXXGRC..',
    '...CAGGGAC..',
    '....CRRC....',
    '..B..CC..B..',
  ],
  [
    'AAAA....AAAA',
    'CRRA.GG.ARRC',
    'CXXR.PP.RXXC',
    'CRRA.GG.ARRC',
    'RRRR.RR.RRRR',
    '..CC.CC.CC..',
  ],
  [
    'C.C.GGGG.C.C',
    '.R.RXXXXR.R.',
    'A.A.PCCP.A.A',
    '.G.G.RR.G.G.',
    'C.C.AAAA.C.C',
    'R.R.GGGG.R.R',
  ],
  [
    'GG..AAAA..GG',
    'CC.CRXXRC.CC',
    'RR.CAAAAC.RR',
    'B..RPRRPR..B',
    '.CCCCCCCCCC.',
    '..GG.CC.GG..',
  ],
  [
    'G..G.GG.G..G',
    'CC.CCXXCC.CC',
    'ARRRPRRPRRRA',
    '.CGCCGGCCGC.',
    '..ARRRRRRA..',
    '..C.GGGG.C..',
  ],
  [
    '.AAACCCCAAA.',
    'AG..RRRR..GA',
    'AC.GXXXXG.CA',
    'AC.GPCCPG.CA',
    'AG..RRRR..GA',
    '.BBBB..BBBB.',
    '..CCCCCCCC..',
  ],
  [
    'AAAAAAAAAAAA',
    '.CRGGXXGGRC.',
    '..CCPRRPCC..',
    '...GGGGGG...',
    '..CCPRRPCC..',
    '.CRGGXXGGRC.',
    'CCCCCCCCCCCC',
  ],
];

function makeBrick(
  col: number,
  row: number,
  code: string,
  stage: number,
): Brick | null {
  if (code === '.' || code === ' ') return null;

  const x = GRID_START_X + col * (BRICK_W + GAP);
  const y = GRID_START_Y + row * (BRICK_H + GAP);
  const loopTier = Math.floor((stage - 1) / 5);

  let kind: BrickKind = 'standard';
  let hp = 1;
  let color: string = PALETTE.cyan;
  let accent: string = PALETTE.cyanBright;
  let scoreValue = 100;

  switch (code) {
    case 'C':
      kind = 'standard';
      hp = 1 + (stage >= 13 && row === 0 ? 1 : 0);
      color = PALETTE.cyan;
      accent = PALETTE.cyanBright;
      scoreValue = 100;
      break;
    case 'R':
      kind = 'standard';
      hp = 1 + (stage >= 11 && row % 2 === 0 ? 1 : 0);
      color = PALETTE.coral;
      accent = PALETTE.coralBright;
      scoreValue = 120;
      break;
    case 'G':
      kind = 'gold';
      hp = 2 + Math.min(2, Math.floor(loopTier / 2));
      color = PALETTE.gold;
      accent = PALETTE.goldBright;
      scoreValue = 250;
      break;
    case 'A':
      kind = 'armored';
      hp = 2 + Math.min(3, loopTier);
      color = '#334155';
      accent = PALETTE.cyan;
      scoreValue = 200;
      break;
    case 'X':
      kind = 'explosive';
      hp = 1;
      color = '#FF6B4A';
      accent = PALETTE.goldBright;
      scoreValue = 300;
      break;
    case 'P':
      kind = 'prism';
      hp = 1;
      color = PALETTE.prism;
      accent = PALETTE.prismBright;
      scoreValue = 320;
      break;
    case 'B':
      kind = 'bumper';
      hp = 999;
      color = '#1E293B';
      accent = '#64748B';
      scoreValue = 0;
      break;
    default:
      return null;
  }

  return {
    id: allocId(),
    x,
    y,
    w: BRICK_W,
    h: BRICK_H,
    hp,
    maxHp: hp,
    kind,
    color,
    accent,
    scoreValue,
    flash: 0,
    spawnScale: 0,
  };
}

export interface StageBuildOptions {
  forceBossLayout?: boolean;
  patternIndexOverride?: number;
  prismStorm?: boolean;
  ironWall?: boolean;
  seed?: number;
}

export function buildStageBricks(
  stage: number,
  forceBossLayoutOrOptions: boolean | StageBuildOptions = false,
): Brick[] {
  const opts: StageBuildOptions =
    typeof forceBossLayoutOrOptions === 'boolean'
      ? { forceBossLayout: forceBossLayoutOrOptions }
      : forceBossLayoutOrOptions;

  if (opts.forceBossLayout || (opts.patternIndexOverride === undefined && isBossStage(stage))) {
    const bricks: Brick[] = [];
    const flankRows = [4, 5];
    flankRows.forEach((row) => {
      [0, 1, 10, 11].forEach((col) => {
        const code =
          row === 4 && (col === 1 || col === 10)
            ? 'P'
            : row === 5
              ? 'C'
              : 'R';
        const b = makeBrick(col, row, code, stage);
        if (b) {
          b.y += 40;
          b.hp = opts.ironWall && b.kind !== 'prism' ? 2 : 1;
          b.maxHp = b.hp;
          bricks.push(b);
        }
      });
    });
    return bricks;
  }

  const nonBossIndex = stage - Math.floor(stage / 5) - 1;
  const patternIdx =
    opts.patternIndexOverride !== undefined
      ? Math.abs(opts.patternIndexOverride) % PATTERNS.length
      : Math.max(0, nonBossIndex) % PATTERNS.length;
  const pattern = PATTERNS[patternIdx];
  const bricks: Brick[] = [];

  for (let row = 0; row < pattern.length; row++) {
    const line = pattern[row];
    for (let col = 0; col < Math.min(COLS, line.length); col++) {
      let ch = line[col];
      // Prism Storm modifier deterministically converts select standard bricks into Prism Splitters
      if (opts.prismStorm && (ch === 'C' || ch === 'R')) {
        const hash = Math.abs(
          Math.imul((opts.seed ?? 1) + stage * 31 + row * 17 + col * 13, 2654435761),
        );
        if (hash % 100 < 34) {
          ch = 'P';
        }
      }
      const brick = makeBrick(col, row, ch, stage);
      if (brick) {
        if (opts.ironWall && (brick.kind === 'armored' || brick.kind === 'gold')) {
          brick.hp += 1;
          brick.maxHp += 1;
        }
        bricks.push(brick);
      }
    }
  }

  return bricks;
}

export function buildBossDroneBricks(
  boss: Boss,
  stage: number,
  count: number,
): Brick[] {
  const drones: Brick[] = [];
  const w = 58;
  const h = 20;
  const spacing = 74;
  const startX = boss.x - ((count - 1) * spacing) / 2 - w / 2;
  const y = Math.min(310, boss.y + boss.h / 2 + 54);
  const loopTier = Math.floor(stage / 15);

  for (let i = 0; i < count; i++) {
    const bx = Math.max(
      WALL_PAD + 20,
      Math.min(ARENA_WIDTH - WALL_PAD - 20 - w, startX + i * spacing),
    );
    const roll = Math.random();
    const isExplosive = i === Math.floor(count / 2) && roll < 0.35;
    const isPrism = !isExplosive && i === 0 && roll > 0.7;
    drones.push({
      id: allocId(),
      x: bx,
      y,
      w,
      h,
      hp: isExplosive || isPrism ? 1 : 2 + loopTier,
      maxHp: isExplosive || isPrism ? 1 : 2 + loopTier,
      kind: isPrism ? 'prism' : isExplosive ? 'explosive' : 'armored',
      color: isPrism ? PALETTE.prism : isExplosive ? '#FF6B4A' : '#334155',
      accent: isPrism
        ? PALETTE.prismBright
        : isExplosive
          ? PALETTE.goldBright
          : PALETTE.coral,
      scoreValue: isPrism ? 340 : isExplosive ? 320 : 220,
      flash: 1,
      spawnScale: 0,
    });
  }
  return drones;
}

function buildBossByIndex(bossIndex: number): Boss {
  const archetypeOrder: BossArchetype[] = [
    'vanguard',
    'aegis',
    'twins',
    'overlord',
    'kronos',
  ];
  const cycle = Math.floor(bossIndex / archetypeOrder.length);
  const archetype = archetypeOrder[bossIndex % archetypeOrder.length];
  const hpScale = 1 + cycle * 0.52;

  if (archetype === 'vanguard') {
    const maxHp = Math.round(32 * hpScale);
    return {
      archetype,
      name: cycle > 0 ? `Vanguard Core MK-${cycle + 1}` : 'Vanguard Core',
      x: ARENA_WIDTH / 2,
      y: 168,
      w: 168,
      h: 64,
      vx: 145 + cycle * 26,
      hp: maxHp,
      maxHp,
      phase: 1,
      flash: 0,
      attackTimer: 2.0,
      telegraphTimer: 0,
      telegraphMax: 0.72,
      pendingAttack: null,
      summonTimer: 9.5,
      pulsePhase: 0,
      hitInvuln: 0,
      shields: [],
      beams: [],
      twins: [],
      waves: [],
      teleportTimer: 0,
      cycle,
    };
  }

  if (archetype === 'aegis') {
    const maxHp = Math.round(40 * hpScale);
    const shieldCount = cycle > 0 ? 4 : 3;
    const shields = Array.from({ length: shieldCount }, (_, i) => ({
      angle: (Math.PI * 2 * i) / shieldCount,
      radius: 86,
      arcWidth: 0.72,
      thickness: 14,
      flash: 0,
    }));
    return {
      archetype,
      name: cycle > 0 ? `Aegis Prism MK-${cycle + 1}` : 'Aegis Prism',
      x: ARENA_WIDTH / 2,
      y: 184,
      w: 108,
      h: 72,
      vx: 112 + cycle * 20,
      hp: maxHp,
      maxHp,
      phase: 1,
      flash: 0,
      attackTimer: 2.2,
      telegraphTimer: 0,
      telegraphMax: 0.8,
      pendingAttack: null,
      summonTimer: 11,
      pulsePhase: 0,
      hitInvuln: 0,
      shields,
      beams: [],
      twins: [],
      waves: [],
      teleportTimer: 0,
      cycle,
    };
  }

  if (archetype === 'twins') {
    const maxHp = Math.round(44 * hpScale);
    return {
      archetype: 'twins',
      name: cycle > 0 ? `Tempest Twins MK-${cycle + 1}` : 'Tempest Twins',
      x: ARENA_WIDTH / 2,
      y: 170,
      w: 96,
      h: 58,
      vx: 0,
      hp: maxHp,
      maxHp,
      phase: 1,
      flash: 0,
      attackTimer: 2.0,
      telegraphTimer: 0,
      telegraphMax: 0.65,
      pendingAttack: null,
      summonTimer: 12,
      pulsePhase: 0,
      hitInvuln: 0,
      shields: [],
      beams: [],
      twins: [
        { x: ARENA_WIDTH * 0.3, y: 170, w: 94, h: 52, flash: 0 },
        { x: ARENA_WIDTH * 0.7, y: 170, w: 94, h: 52, flash: 0 },
      ],
      waves: [],
      teleportTimer: 0,
      cycle,
    };
  }

  if (archetype === 'kronos') {
    const maxHp = Math.round(54 * hpScale);
    return {
      archetype: 'kronos',
      name: cycle > 0 ? `Kronos Matrix MK-${cycle + 1}` : 'Kronos Matrix',
      x: ARENA_WIDTH / 2,
      y: 162,
      w: 132,
      h: 92,
      vx: 82 + cycle * 14,
      hp: maxHp,
      maxHp,
      phase: 1,
      flash: 0,
      attackTimer: 2.2,
      telegraphTimer: 0,
      telegraphMax: 0.75,
      pendingAttack: null,
      summonTimer: 12.5,
      pulsePhase: 0,
      hitInvuln: 0,
      shields: [],
      beams: [],
      twins: [],
      waves: [],
      teleportTimer: 6.5,
      cycle,
    };
  }

  const maxHp = Math.round(48 * hpScale);
  return {
    archetype: 'overlord',
    name: cycle > 0 ? `Overlord Spire MK-${cycle + 1}` : 'Overlord Spire',
    x: ARENA_WIDTH / 2,
    y: 158,
    w: 204,
    h: 72,
    vx: 95 + cycle * 18,
    hp: maxHp,
    maxHp,
    phase: 1,
    flash: 0,
    attackTimer: 2.4,
    telegraphTimer: 0,
    telegraphMax: 0.88,
    pendingAttack: null,
    summonTimer: 10,
    pulsePhase: 0,
    hitInvuln: 0,
    shields: [],
    beams: [],
    twins: [],
    waves: [],
    teleportTimer: 0,
    cycle,
  };
}

export function createBoss(stage: number): Boss {
  const bossIndex = Math.max(0, Math.floor(stage / 5) - 1);
  return buildBossByIndex(bossIndex);
}

export function createBossRushBoss(wave: number): Boss {
  return buildBossByIndex(Math.max(0, wave - 1));
}

export function createDailyBoss(
  stage: number,
  seed: number,
  ironWall = false,
): Boss {
  const tier = Math.max(0, Math.floor(stage / 3) - 1);
  const offset = Math.abs(seed) % 5;
  const boss = buildBossByIndex(offset + tier);
  if (ironWall) {
    boss.maxHp = Math.round(boss.maxHp * 1.2);
    boss.hp = boss.maxHp;
  }
  return boss;
}
