import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { CoinPackId, PaymentClaimResult } from './monetization';
import type {
  AchievementId,
  ActivePowerId,
  MedalId,
  PaddleDecalId,
  ProgressionData,
  SkinId,
} from './types';

const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
const DATE_KEY_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const CURRENCY_RE = /^[A-Z]{3}$/;

const VALID_SKINS = new Set<SkinId>([
  'prismCyan',
  'solarFlare',
  'crimsonPulse',
  'ultraviolet',
  'glacierVector',
  'neonDusk',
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

const VALID_PACKS = new Set<string>(['', 'starterCoins', 'prismChest', 'blazeBundle']);

const VALID_POWERS = new Set<string>([
  'cometVolley',
  'aegisDome',
  'prismBolt',
  'chronoFreeze',
  'singularity',
  'solarBarrage',
]);

const VALID_MEDALS = new Set<MedalId>([
  'firstBreak',
  'prismMaster',
  'comboSurge',
  'feverBreaker',
  'bossSlayer',
  'stormChaser',
  'stageFive',
  'legendTier',
  'dailyChallenger',
  'dailyStreak',
]);

const VALID_ACHIEVEMENTS = new Set<AchievementId>([
  'brickBreaker10k',
  'bossSurvivor10',
  'comboX16',
  'prismArchitect',
  'feverAddict',
  'coinHoarder',
]);

function clampInt(value: unknown, min: number, max: number, fallback = min): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(value)));
}

function sanitizeDateKey(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim().slice(0, 16);
  return DATE_KEY_RE.test(trimmed) ? trimmed : '';
}

function sanitizeStringList(
  values: unknown,
  allowed: Set<string>,
  maxLen: number,
  requiredFirst?: string,
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  if (requiredFirst && allowed.has(requiredFirst)) {
    seen.add(requiredFirst);
    out.push(requiredFirst);
  }
  if (Array.isArray(values)) {
    for (const item of values) {
      if (typeof item === 'string' && item.length <= 32 && allowed.has(item) && !seen.has(item)) {
        seen.add(item);
        out.push(item);
        if (out.length >= maxLen) break;
      }
    }
  }
  return out;
}

export interface CloudReceiptRecord {
  orderId: string;
  ownerId: string;
  kind: 'pack' | 'tip';
  packId: '' | CoinPackId;
  coins: number;
  bonusPowerId: '' | ActivePowerId;
  amount: number;
  currency: string;
  status: 'claimed';
  createdAtMs: number;
}

export function buildProgressionPayload(userId: string, p: ProgressionData) {
  const unlockedSkins = sanitizeStringList(p.unlockedSkins, VALID_SKINS, 16, 'prismCyan') as SkinId[];
  const unlockedDecals = sanitizeStringList(p.unlockedDecals, VALID_DECALS, 16, 'none') as PaddleDecalId[];
  const unlockedPowers = sanitizeStringList(p.unlockedPowers, VALID_POWERS, 16) as ActivePowerId[];
  const unlockedPowerSet = new Set<string>(unlockedPowers);
  const equippedPowers = sanitizeStringList(p.equippedPowers, unlockedPowerSet, 3) as ActivePowerId[];
  const unlockedMedals = sanitizeStringList(p.unlockedMedals, VALID_MEDALS, 32) as MedalId[];
  const claimedAchievements = sanitizeStringList(
    p.claimedAchievements,
    VALID_ACHIEVEMENTS,
    32,
  ) as AchievementId[];

  const equippedSkin: SkinId = unlockedSkins.includes(p.equippedSkin) ? p.equippedSkin : 'prismCyan';
  const equippedDecal: PaddleDecalId = unlockedDecals.includes(p.equippedDecal)
    ? p.equippedDecal
    : 'none';

  return {
    userId,
    unlockedMaxStage: clampInt(p.unlockedMaxStage, 1, 10000, 1),
    bossRushUnlocked: Boolean(p.bossRushUnlocked),
    bossRushBestScore: clampInt(p.bossRushBestScore, 0, 1000000000, 0),
    bossRushBestWave: clampInt(p.bossRushBestWave, 0, 10000, 0),
    bestScoreEver: clampInt(p.bestScoreEver, 0, 1000000000, 0),
    totalBossesDefeated: clampInt(p.totalBossesDefeated, 0, 1000000, 0),
    dailyStreak: clampInt(p.dailyStreak, 0, 36500, 0),
    dailyBestScore: clampInt(p.dailyBestScore, 0, 1000000000, 0),
    dailyCompletedCount: clampInt(p.dailyCompletedCount, 0, 36500, 0),
    lastDailyDate: sanitizeDateKey(p.lastDailyDate),
    dailyBonusClaimedDate: sanitizeDateKey(p.dailyBonusClaimedDate),
    dailyAdCoinDate: sanitizeDateKey(p.dailyAdCoinDate),
    dailyAdCoinsClaimed: clampInt(p.dailyAdCoinsClaimed, 0, 100, 0),
    coins: clampInt(p.coins, 0, 1000000000, 0),
    totalCoinsEarned: clampInt(p.totalCoinsEarned, 0, 1000000000, 0),
    totalBricksBroken: clampInt(p.totalBricksBroken, 0, 1000000000, 0),
    totalPrismSplits: clampInt(p.totalPrismSplits, 0, 1000000000, 0),
    totalFeverTriggers: clampInt(p.totalFeverTriggers, 0, 1000000000, 0),
    maxMultiplierEver: clampInt(p.maxMultiplierEver, 1, 100, 1),
    equippedSkin,
    equippedDecal,
    unlockedSkins,
    unlockedPowers,
    equippedPowers,
    unlockedMedals,
    claimedAchievements,
    unlockedDecals,
  };
}

export function cloudDataToProgression(data: Record<string, unknown>): ProgressionData {
  const unlockedSkins = sanitizeStringList(data.unlockedSkins, VALID_SKINS, 16, 'prismCyan') as SkinId[];
  const unlockedDecals = sanitizeStringList(data.unlockedDecals, VALID_DECALS, 16, 'none') as PaddleDecalId[];
  const unlockedPowers = sanitizeStringList(data.unlockedPowers, VALID_POWERS, 16) as ActivePowerId[];
  const unlockedPowerSet = new Set<string>(unlockedPowers);
  const equippedPowers = sanitizeStringList(data.equippedPowers, unlockedPowerSet, 3) as ActivePowerId[];

  const rawSkin = typeof data.equippedSkin === 'string' ? (data.equippedSkin as SkinId) : 'prismCyan';
  const rawDecal = typeof data.equippedDecal === 'string' ? (data.equippedDecal as PaddleDecalId) : 'none';
  const lastDailyDate = sanitizeDateKey(data.lastDailyDate);
  const dailyBonusClaimedDate = sanitizeDateKey(data.dailyBonusClaimedDate);
  const dailyAdCoinDate = sanitizeDateKey(data.dailyAdCoinDate);

  return {
    unlockedMaxStage: clampInt(data.unlockedMaxStage, 1, 10000, 1),
    bossRushUnlocked: Boolean(data.bossRushUnlocked),
    bossRushBestScore: clampInt(data.bossRushBestScore, 0, 1000000000, 0),
    bossRushBestWave: clampInt(data.bossRushBestWave, 0, 10000, 0),
    bestScoreEver: clampInt(data.bestScoreEver, 0, 1000000000, 0),
    totalBossesDefeated: clampInt(data.totalBossesDefeated, 0, 1000000, 0),
    dailyStreak: clampInt(data.dailyStreak, 0, 36500, 0),
    dailyBestScore: clampInt(data.dailyBestScore, 0, 1000000000, 0),
    dailyCompletedCount: clampInt(data.dailyCompletedCount, 0, 36500, 0),
    lastDailyDate: lastDailyDate || null,
    dailyBonusClaimedDate: dailyBonusClaimedDate || null,
    dailyAdCoinDate: dailyAdCoinDate || null,
    dailyAdCoinsClaimed: clampInt(data.dailyAdCoinsClaimed, 0, 100, 0),
    coins: clampInt(data.coins, 0, 1000000000, 0),
    totalCoinsEarned: clampInt(data.totalCoinsEarned, 0, 1000000000, 0),
    totalBricksBroken: clampInt(data.totalBricksBroken, 0, 1000000000, 0),
    totalPrismSplits: clampInt(data.totalPrismSplits, 0, 1000000000, 0),
    totalFeverTriggers: clampInt(data.totalFeverTriggers, 0, 1000000000, 0),
    maxMultiplierEver: clampInt(data.maxMultiplierEver, 1, 100, 1),
    equippedSkin: unlockedSkins.includes(rawSkin) ? rawSkin : 'prismCyan',
    equippedDecal: unlockedDecals.includes(rawDecal) ? rawDecal : 'none',
    unlockedSkins,
    unlockedPowers,
    equippedPowers,
    unlockedMedals: sanitizeStringList(data.unlockedMedals, VALID_MEDALS, 32) as MedalId[],
    claimedAchievements: sanitizeStringList(
      data.claimedAchievements,
      VALID_ACHIEVEMENTS,
      32,
    ) as AchievementId[],
    unlockedDecals,
  };
}

export function mergeProgressions(
  local: ProgressionData,
  remote: ProgressionData,
): ProgressionData {
  const unlockedSkins = Array.from(
    new Set<SkinId>(['prismCyan', ...remote.unlockedSkins, ...local.unlockedSkins]),
  ).slice(0, 16);
  const unlockedDecals = Array.from(
    new Set<PaddleDecalId>(['none', ...remote.unlockedDecals, ...local.unlockedDecals]),
  ).slice(0, 16);
  const unlockedPowers = Array.from(
    new Set<ActivePowerId>([...remote.unlockedPowers, ...local.unlockedPowers]),
  ).slice(0, 16);
  const unlockedPowerSet = new Set<ActivePowerId>(unlockedPowers);
  const equippedPowers = Array.from(
    new Set<ActivePowerId>([
      ...local.equippedPowers.filter((p) => unlockedPowerSet.has(p)),
      ...remote.equippedPowers.filter((p) => unlockedPowerSet.has(p)),
    ]),
  ).slice(0, 3);

  const pickLaterDate = (a: string | null, b: string | null): string | null => {
    if (!a) return b;
    if (!b) return a;
    return a >= b ? a : b;
  };

  const dailyAdCoinDate = pickLaterDate(local.dailyAdCoinDate, remote.dailyAdCoinDate);
  const dailyAdCoinsClaimed =
    local.dailyAdCoinDate && remote.dailyAdCoinDate && local.dailyAdCoinDate === remote.dailyAdCoinDate
      ? Math.max(local.dailyAdCoinsClaimed, remote.dailyAdCoinsClaimed)
      : dailyAdCoinDate === local.dailyAdCoinDate
        ? local.dailyAdCoinsClaimed
        : remote.dailyAdCoinsClaimed;

  return {
    unlockedMaxStage: Math.max(local.unlockedMaxStage, remote.unlockedMaxStage),
    bossRushUnlocked: local.bossRushUnlocked || remote.bossRushUnlocked,
    bossRushBestScore: Math.max(local.bossRushBestScore, remote.bossRushBestScore),
    bossRushBestWave: Math.max(local.bossRushBestWave, remote.bossRushBestWave),
    bestScoreEver: Math.max(local.bestScoreEver, remote.bestScoreEver),
    totalBossesDefeated: Math.max(local.totalBossesDefeated, remote.totalBossesDefeated),
    dailyStreak: Math.max(local.dailyStreak, remote.dailyStreak),
    dailyBestScore: Math.max(local.dailyBestScore, remote.dailyBestScore),
    dailyCompletedCount: Math.max(local.dailyCompletedCount, remote.dailyCompletedCount),
    lastDailyDate: pickLaterDate(local.lastDailyDate, remote.lastDailyDate),
    dailyBonusClaimedDate: pickLaterDate(
      local.dailyBonusClaimedDate,
      remote.dailyBonusClaimedDate,
    ),
    dailyAdCoinDate,
    dailyAdCoinsClaimed,
    coins: Math.max(local.coins, remote.coins),
    totalCoinsEarned: Math.max(local.totalCoinsEarned, remote.totalCoinsEarned),
    totalBricksBroken: Math.max(local.totalBricksBroken, remote.totalBricksBroken),
    totalPrismSplits: Math.max(local.totalPrismSplits, remote.totalPrismSplits),
    totalFeverTriggers: Math.max(local.totalFeverTriggers, remote.totalFeverTriggers),
    maxMultiplierEver: Math.max(local.maxMultiplierEver, remote.maxMultiplierEver),
    equippedSkin: unlockedSkins.includes(local.equippedSkin)
      ? local.equippedSkin
      : remote.equippedSkin,
    equippedDecal: unlockedDecals.includes(local.equippedDecal)
      ? local.equippedDecal
      : remote.equippedDecal,
    unlockedSkins,
    unlockedPowers,
    equippedPowers,
    unlockedMedals: Array.from(
      new Set<MedalId>([...remote.unlockedMedals, ...local.unlockedMedals]),
    ).slice(0, 32),
    claimedAchievements: Array.from(
      new Set<AchievementId>([
        ...remote.claimedAchievements,
        ...local.claimedAchievements,
      ]),
    ).slice(0, 32),
    unlockedDecals,
  };
}

export async function loadCloudSave(uid: string): Promise<ProgressionData | null> {
  if (!VALID_ID_RE.test(uid)) return null;
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return cloudDataToProgression(snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudProgression(
  uid: string,
  progression: ProgressionData,
  knownExists?: boolean,
): Promise<void> {
  if (!VALID_ID_RE.test(uid)) return;
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const payload = buildProgressionPayload(uid, progression);
  let exists = knownExists;

  if (exists === undefined) {
    try {
      const snap = await getDoc(ref);
      exists = snap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  try {
    if (exists) {
      const { userId: _immutableOwner, ...updatable } = payload;
      void _immutableOwner;
      await updateDoc(ref, {
        ...updatable,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function recordPaymentReceipt(
  uid: string,
  claim: PaymentClaimResult,
  currentProgression: ProgressionData,
): Promise<void> {
  if (!VALID_ID_RE.test(uid) || !VALID_ID_RE.test(claim.orderId)) return;

  // Master Gate invariant: parent /users/{uid} must exist before creating a receipt
  await saveCloudProgression(uid, currentProgression);

  const safeOrderId = claim.orderId.slice(0, 128);
  const path = `users/${uid}/receipts/${safeOrderId}`;
  const ref = doc(db, 'users', uid, 'receipts', safeOrderId);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) return;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const packId =
    claim.packId && VALID_PACKS.has(claim.packId) ? claim.packId : '';
  const bonusPowerId =
    claim.bonusPowerId && VALID_POWERS.has(claim.bonusPowerId)
      ? claim.bonusPowerId
      : '';
  const currencyCandidate = (claim.currency || 'ARS').toUpperCase().slice(0, 8);
  const currency = CURRENCY_RE.test(currencyCandidate) ? currencyCandidate : 'ARS';
  const amount =
    typeof claim.amount === 'number' && Number.isFinite(claim.amount)
      ? Math.max(0, Math.min(10000000, claim.amount))
      : 0;

  try {
    await setDoc(ref, {
      orderId: safeOrderId,
      ownerId: uid,
      kind: claim.kind === 'pack' ? 'pack' : 'tip',
      packId,
      coins: clampInt(claim.coins, 0, 100000, 0),
      bonusPowerId,
      amount,
      currency,
      status: 'claimed',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listPaymentReceipts(uid: string): Promise<CloudReceiptRecord[]> {
  if (!VALID_ID_RE.test(uid)) return [];
  const path = `users/${uid}/receipts`;
  try {
    const q = query(
      collection(db, 'users', uid, 'receipts'),
      where('ownerId', '==', uid),
      limit(25),
    );
    const snap = await getDocs(q);
    const items: CloudReceiptRecord[] = [];
    for (const docSnap of snap.docs) {
      const d = docSnap.data() as Record<string, unknown>;
      const createdAtVal = d.createdAt;
      const createdAtMs =
        createdAtVal instanceof Timestamp ? createdAtVal.toMillis() : 0;
      items.push({
        orderId: typeof d.orderId === 'string' ? d.orderId : docSnap.id,
        ownerId: typeof d.ownerId === 'string' ? d.ownerId : uid,
        kind: d.kind === 'pack' ? 'pack' : 'tip',
        packId:
          typeof d.packId === 'string' && VALID_PACKS.has(d.packId)
            ? (d.packId as '' | CoinPackId)
            : '',
        coins: clampInt(d.coins, 0, 100000, 0),
        bonusPowerId:
          typeof d.bonusPowerId === 'string' && VALID_POWERS.has(d.bonusPowerId)
            ? (d.bonusPowerId as '' | ActivePowerId)
            : '',
        amount: typeof d.amount === 'number' && Number.isFinite(d.amount) ? d.amount : 0,
        currency: typeof d.currency === 'string' ? d.currency : 'ARS',
        status: 'claimed',
        createdAtMs,
      });
    }
    return items.sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
