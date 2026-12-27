import {
  PALETTE,
  type AchievementDef,
  type AchievementId,
  type ActivePowerDef,
  type ActivePowerId,
  type MedalDef,
  type MedalId,
  type PaddleDecalDef,
  type PaddleDecalId,
  type PerkDef,
  type PerkId,
  type SkinDef,
  type SkinId,
} from './types';

export const MAX_EQUIPPED_POWERS = 3;

export const ACTIVE_POWERS: Record<ActivePowerId, ActivePowerDef> = {
  cometVolley: {
    id: 'cometVolley',
    name: 'Triple Comet',
    description:
      'Launches 3 burning spheres in different directions that never bounce—piercing everything to the top wall.',
    cost: 125,
    cooldown: 26,
    accent: '#FB923C',
  },
  aegisDome: {
    id: 'aegisDome',
    name: 'Aegis Dome',
    description:
      'Generates +2 Energy Shield charges and clears incoming enemy projectiles below the middle line.',
    cost: 95,
    cooldown: 28,
    accent: PALETTE.cyanBright,
  },
  prismBolt: {
    id: 'prismBolt',
    name: 'Prism Bolt',
    description:
      'Fires a wide vertical lightning column from your paddle that vaporizes bricks and arcs to nearby targets.',
    cost: 150,
    cooldown: 24,
    accent: PALETTE.cyan,
  },
  chronoFreeze: {
    id: 'chronoFreeze',
    name: 'Chrono Pulse',
    description:
      'Slows bosses, enemy bolts, and balls by 45% for 7 seconds and destroys nearby hazards.',
    cost: 180,
    cooldown: 30,
    accent: '#A5B4FC',
  },
  solarBarrage: {
    id: 'solarBarrage',
    name: 'Laser Storm',
    description:
      'Sweeps 5 ascending piercing laser beams across the arena to shred bricks and damage bosses.',
    cost: 220,
    cooldown: 30,
    accent: PALETTE.goldBright,
  },
  singularity: {
    id: 'singularity',
    name: 'Singularity',
    description:
      'Opens an imploding vortex in the upper arena that draws sparks and deals heavy area damage.',
    cost: 260,
    cooldown: 34,
    accent: PALETTE.prismBright,
  },
};

export const ACTIVE_POWER_LIST: ActivePowerDef[] = Object.values(ACTIVE_POWERS);

export const PERKS: Record<PerkId, PerkDef> = {
  overclock: {
    id: 'overclock',
    name: 'Overclocked Core',
    description: '+1 bonus damage against armored, gold bricks, and bosses.',
    accent: PALETTE.gold,
  },
  triBeam: {
    id: 'triBeam',
    name: 'Tri-Beam Wing',
    description: 'Fires an extra center laser bolt and speeds up laser rate.',
    accent: PALETTE.coral,
  },
  arcCapacitor: {
    id: 'arcCapacitor',
    name: 'Arc Capacitor',
    description: 'Every 4th brick break arcs chain lightning to 2 nearby bricks.',
    accent: PALETTE.cyanBright,
  },
  aegisGen: {
    id: 'aegisGen',
    name: 'Aegis Generator',
    description: 'Start every stage and wave with +1 Energy Shield charge.',
    accent: PALETTE.cyan,
  },
  thermalCharge: {
    id: 'thermalCharge',
    name: 'Thermal Charge',
    description: 'Fever meter fills 35% faster and Overdrive lasts +3 seconds.',
    accent: '#FB923C',
  },
  magneticRim: {
    id: 'magneticRim',
    name: 'Magnetic Rim',
    description: 'Pulls falling capsules toward your paddle and boosts drop rate.',
    accent: '#A5B4FC',
  },
  kineticFrame: {
    id: 'kineticFrame',
    name: 'Kinetic Frame',
    description: '+18px base paddle width and 30% faster Dash recharge.',
    accent: PALETTE.goldBright,
  },
  prismResonance: {
    id: 'prismResonance',
    name: 'Prism Resonance',
    description: 'Prism Splitters spawn an extra ball and double their shard points.',
    accent: PALETTE.prismBright,
  },
};

export const PERK_LIST: PerkDef[] = Object.values(PERKS);

export const MEDALS: Record<MedalId, MedalDef> = {
  firstBreak: {
    id: 'firstBreak',
    name: 'First Break',
    description: 'Clear Stage 3 in Endless mode.',
    accent: PALETTE.cyan,
  },
  prismMaster: {
    id: 'prismMaster',
    name: 'Prism Master',
    description: 'Shatter 15 Prism Splitter bricks in one run.',
    accent: PALETTE.prismBright,
  },
  comboSurge: {
    id: 'comboSurge',
    name: 'Combo Surge',
    description: 'Reach a 45-hit combo streak.',
    accent: PALETTE.gold,
  },
  feverBreaker: {
    id: 'feverBreaker',
    name: 'Fever Breaker',
    description: 'Trigger Fever Overdrive 4 times in one run.',
    accent: '#FB923C',
  },
  bossSlayer: {
    id: 'bossSlayer',
    name: 'Boss Slayer',
    description: 'Defeat 5 bosses across your runs.',
    accent: PALETTE.coral,
  },
  stormChaser: {
    id: 'stormChaser',
    name: 'Storm Chaser',
    description: 'Defeat 6 bosses in a single run.',
    accent: PALETTE.coralBright,
  },
  stageFive: {
    id: 'stageFive',
    name: 'Vanguard Veteran',
    description: 'Reach Stage 10 in Endless mode.',
    accent: PALETTE.cyanBright,
  },
  legendTier: {
    id: 'legendTier',
    name: 'Arcade Legend',
    description: 'Score 120,000+ points in a single run.',
    accent: PALETTE.goldBright,
  },
  dailyChallenger: {
    id: 'dailyChallenger',
    name: 'Daily Striker',
    description: 'Complete 3 Daily Modifier runs on different days.',
    accent: '#34D399',
  },
  dailyStreak: {
    id: 'dailyStreak',
    name: 'Steady Pulse',
    description: 'Keep a 7-day Daily Run streak going.',
    accent: '#FBBF24',
  },
};

export const MEDAL_LIST: MedalDef[] = Object.values(MEDALS);

export const SKINS: Record<SkinId, SkinDef> = {
  prismCyan: {
    id: 'prismCyan',
    name: 'Prism Cyan',
    unlockHint: 'Default',
    cost: 0,
    paddleStroke: '#22D3EE',
    paddleCore: '#8CF0FF',
    paddleCap: '#FBBF24',
    ballFill: '#8CF0FF',
    ballTrail: '#22D3EE',
    railAccent: 'rgba(34, 211, 238, 0.45)',
  },
  solarFlare: {
    id: 'solarFlare',
    name: 'Solar Flare',
    unlockHint: 'Fever Breaker medal · 80 coins',
    cost: 80,
    requiredMedal: 'feverBreaker',
    paddleStroke: '#F59E0B',
    paddleCore: '#FDE68A',
    paddleCap: '#FB7185',
    ballFill: '#FDE68A',
    ballTrail: '#FB923C',
    railAccent: 'rgba(251, 191, 36, 0.55)',
  },
  crimsonPulse: {
    id: 'crimsonPulse',
    name: 'Crimson Pulse',
    unlockHint: 'Boss Slayer medal · 110 coins',
    cost: 110,
    requiredMedal: 'bossSlayer',
    paddleStroke: '#FF4D6D',
    paddleCore: '#FFCCD5',
    paddleCap: '#FBBF24',
    ballFill: '#FF94A8',
    ballTrail: '#FF4D6D',
    railAccent: 'rgba(255, 77, 109, 0.55)',
  },
  ultraviolet: {
    id: 'ultraviolet',
    name: 'Ultraviolet',
    unlockHint: 'Prism Master medal · 140 coins',
    cost: 140,
    requiredMedal: 'prismMaster',
    paddleStroke: '#A78BFA',
    paddleCore: '#DDD6FE',
    paddleCap: '#22D3EE',
    ballFill: '#DDD6FE',
    ballTrail: '#A78BFA',
    railAccent: 'rgba(167, 139, 250, 0.55)',
  },
  glacierVector: {
    id: 'glacierVector',
    name: 'Glacier Vector',
    unlockHint: 'Arcade Legend medal · 210 coins',
    cost: 210,
    requiredMedal: 'legendTier',
    paddleStroke: '#E2E8F0',
    paddleCore: '#FFFFFF',
    paddleCap: '#38BDF8',
    ballFill: '#FFFFFF',
    ballTrail: '#93C5FD',
    railAccent: 'rgba(226, 232, 240, 0.5)',
  },
  neonDusk: {
    id: 'neonDusk',
    name: 'Neon Dusk',
    unlockHint: 'Daily Striker medal · 160 coins',
    cost: 160,
    requiredMedal: 'dailyChallenger',
    paddleStroke: '#34D399',
    paddleCore: '#A7F3D0',
    paddleCap: '#F59E0B',
    ballFill: '#A7F3D0',
    ballTrail: '#34D399',
    railAccent: 'rgba(52, 211, 153, 0.5)',
  },
};

export const SKIN_LIST: SkinDef[] = Object.values(SKINS);

export const PADDLE_DECALS: Record<PaddleDecalId, PaddleDecalDef> = {
  none: {
    id: 'none',
    name: 'Clean Hull',
    accent: PALETTE.muted,
    unlockHint: 'Default',
  },
  chevrons: {
    id: 'chevrons',
    name: 'Hazard Chevrons',
    accent: '#FBBF24',
    unlockHint: 'Break 10,000 Bricks',
  },
  twinFangs: {
    id: 'twinFangs',
    name: 'Twin Fangs',
    accent: '#FF4D6D',
    unlockHint: 'Survive 10 Bosses',
  },
  solarCrest: {
    id: 'solarCrest',
    name: 'Solar Crest',
    accent: '#FB923C',
    unlockHint: 'Achieve x16 Combo',
  },
  prismCore: {
    id: 'prismCore',
    name: 'Prismatic Core',
    accent: '#C4B5FD',
    unlockHint: 'Shatter 100 Prism Bricks',
  },
  pulseWave: {
    id: 'pulseWave',
    name: 'Pulse Wave',
    accent: '#22D3EE',
    unlockHint: 'Trigger Fever 25 Times',
  },
  starlightWing: {
    id: 'starlightWing',
    name: 'Starlight Wing',
    accent: '#34D399',
    unlockHint: 'Earn 500 Total Coins',
  },
};

export const PADDLE_DECAL_LIST: PaddleDecalDef[] = Object.values(PADDLE_DECALS);

export const ACHIEVEMENTS: Record<AchievementId, AchievementDef> = {
  brickBreaker10k: {
    id: 'brickBreaker10k',
    name: 'Demolitionist',
    description: 'Break 10,000 Bricks across all runs.',
    target: 10000,
    coinReward: 150,
    decalReward: 'chevrons',
    accent: '#FBBF24',
    unitLabel: 'bricks',
  },
  bossSurvivor10: {
    id: 'bossSurvivor10',
    name: 'Boss Veteran',
    description: 'Survive and defeat 10 Bosses across all runs.',
    target: 10,
    coinReward: 120,
    decalReward: 'twinFangs',
    accent: '#FF4D6D',
    unitLabel: 'bosses',
  },
  comboX16: {
    id: 'comboX16',
    name: 'Peak Overdrive',
    description: 'Achieve a x16 Combo multiplier (x8 streak + Fever).',
    target: 16,
    coinReward: 90,
    decalReward: 'solarCrest',
    accent: '#FB923C',
    unitLabel: 'x combo',
  },
  prismArchitect: {
    id: 'prismArchitect',
    name: 'Prism Architect',
    description: 'Shatter 100 Prism Splitter bricks across all runs.',
    target: 100,
    coinReward: 85,
    decalReward: 'prismCore',
    accent: '#C4B5FD',
    unitLabel: 'prisms',
  },
  feverAddict: {
    id: 'feverAddict',
    name: 'Overdrive Ace',
    description: 'Trigger Fever Overdrive 25 times across all runs.',
    target: 25,
    coinReward: 100,
    decalReward: 'pulseWave',
    accent: '#22D3EE',
    unitLabel: 'fevers',
  },
  coinHoarder: {
    id: 'coinHoarder',
    name: 'Arcade Collector',
    description: 'Collect 500 total Coins across all runs.',
    target: 500,
    coinReward: 110,
    decalReward: 'starlightWing',
    accent: '#34D399',
    unitLabel: 'coins',
  },
};

export const ACHIEVEMENT_LIST: AchievementDef[] = Object.values(ACHIEVEMENTS);

export function rollPerkDraft(
  existing: Partial<Record<PerkId, number>>,
  count = 3,
): PerkId[] {
  const pool = PERK_LIST.filter((p) => {
    const cur = existing[p.id] ?? 0;
    // Cap triBeam and aegisGen sensibly while allowing exciting stacks
    if (p.id === 'triBeam') return cur < 2;
    if (p.id === 'aegisGen') return cur < 2;
    return cur < 3;
  });
  const candidates = pool.length >= count ? [...pool] : [...PERK_LIST];
  const picked: PerkId[] = [];
  while (picked.length < count && candidates.length > 0) {
    const idx = Math.floor(Math.random() * candidates.length);
    picked.push(candidates.splice(idx, 1)[0].id);
  }
  return picked;
}
