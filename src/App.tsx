import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Award,
  CalendarDays,
  CheckCircle2,
  Coins,
  Flame,
  Gauge,
  Grid3x3,
  Heart,
  Lock,
  Minimize2,
  Music,
  Pause,
  Play,
  PlayCircle,
  RotateCcw,
  Settings,
  ShoppingBag,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { BrickBreakerEngine } from './game/engine';
import { useDeviceMode } from './game/useDeviceMode';
import {
  ACHIEVEMENT_LIST,
  ACHIEVEMENTS,
  ACTIVE_POWERS,
  MEDAL_LIST,
  PERKS,
  SKINS,
} from './game/catalog';
import {
  DAILY_MODIFIERS,
  getDailyChallenge,
  getTodayDateKey,
} from './game/daily';
import {
  WEEKLY_MUTATORS,
  getWeeklyMutatorMultiplier,
} from './game/weekly';
import {
  addLeaderboardEntry,
  claimAchievementReward,
  clearLeaderboard,
  filterLeaderboardByMode,
  getAchievementProgress,
  grantBundleReward,
  loadLeaderboard,
  loadProgression,
  loadSettings,
  purchasePower,
  purchaseSkin,
  qualifiesForLeaderboard,
  recordDailyAdCoinReward,
  saveProgression,
  saveSettings,
  setEquippedDecal,
  setEquippedSkin,
  toggleEquipPower,
} from './game/storage';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import {
  listPaymentReceipts,
  loadCloudSave,
  mergeProgressions,
  recordPaymentReceipt,
  saveCloudProgression,
  type CloudReceiptRecord,
} from './game/cloudSync';
import {
  COIN_PACK_LIST,
  DAILY_AD_COIN_REWARD,
  DAILY_AD_MAX_PER_DAY,
  claimApprovedPayment,
  createMercadoPagoOrder,
  fetchPaymentConfig,
  getPaymentOrderStatus,
  loadPendingMpOrderId,
  savePendingMpOrderId,
  simulatePaymentDecision,
  tryNativeRewardedAd,
  type CoinPackId,
  type PaymentConfig,
  type PaymentOrderSummary,
  type RewardedAdPlacement,
} from './game/monetization';
import {
  FEVER_DURATION,
  STARTING_LIVES,
  type AchievementId,
  type ActivePowerId,
  type HudSnapshot,
  type LeaderboardEntry,
  type PaddleDecalId,
  type PerkId,
  type ProgressionData,
  type RunMode,
  type SettingsData,
  type SkinId,
  type WeeklyMutatorId,
} from './game/types';
import {
  BossEmblemIcon,
  LifePipIcon,
  PrismLogoLockup,
  TrophyIcon,
} from './components/GameIcons';
import {
  CollectionModal,
  PowerIcon,
  type CollectionTab,
} from './components/CollectionModal';
import { DailyRunModal } from './components/DailyRunModal';
import { LanguageSelector } from './components/LanguageSelector';
import { LeaderboardModal } from './components/LeaderboardModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PerkDraftModal } from './components/PerkDraftModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RewardedAdModal } from './components/RewardedAdModal';
import { SettingsDrawer } from './components/SettingsDrawer';
import { SimulatedPaymentModal } from './components/SimulatedPaymentModal';
import { StageSelectModal } from './components/StageSelectModal';
import { TrophyRoomModal } from './components/TrophyRoomModal';
import { WeeklyMutatorsModal } from './components/WeeklyMutatorsModal';
import {
  DAILY_MOD_I18N,
  MEDAL_I18N,
  PERK_I18N,
  POWERUP_LABEL_I18N,
  POWER_I18N,
  WEEKLY_MUTATOR_I18N,
} from './game/i18n';
import { useI18n } from './game/i18nContext';

const BACKDROP_SRC = '/src/assets/images/prism_breaker_backdrop_1797923306750.jpg';

const INITIAL_HUD: HudSnapshot = {
  mode: 'TITLE_MENU',
  runMode: 'endless',
  score: 0,
  highScore: 0,
  stage: 1,
  lives: STARTING_LIVES,
  combo: 0,
  maxCombo: 1,
  bricksRemaining: 0,
  ballsInPlay: 0,
  ballStuck: true,
  isBossStage: false,
  bossName: null,
  bossHp: 0,
  bossMaxHp: 0,
  bossPhase: 1,
  feverMeter: 0,
  feverActive: false,
  feverRemaining: 0,
  feverDuration: FEVER_DURATION,
  dashReady: true,
  dashCooldownRatio: 1,
  killCamActive: false,
  activePerks: {},
  pendingPerkChoices: [],
  recentMedal: null,
  recentHazardDrop: null,
  activePowerUps: [],
  announcement: null,
  muted: false,
  musicMuted: false,
  dailyModifiers: [],
  dailyDateKey: null,
  dailyScoreMultiplier: 1,
  dailyRewardClaimed: false,
  dailyBonusPoints: 0,
  activeMutators: [],
  coinBonusMultiplier: 1,
  coins: 0,
  runCoinsEarned: 0,
  reviveAvailable: false,
  hasRevivedThisRun: false,
  doubleCoinsClaimed: false,
  chronoActive: false,
  equippedPowers: [],
  stageClear: null,
  stageClearCountdown: 0,
  runStats: {
    bricksBroken: 0,
    bossesDefeated: 0,
    powerUpsCollected: 0,
    prismSplitCount: 0,
    feverTriggers: 0,
    maxCombo: 1,
  },
};

export default function App() {
  const { locale, t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BrickBreakerEngine | null>(null);

  const [entries, setEntries] = useState<LeaderboardEntry[]>(() =>
    loadLeaderboard(),
  );
  const [progression, setProgression] = useState<ProgressionData>(() =>
    loadProgression(),
  );
  const { isTouchDevice, isPortrait } = useDeviceMode();
  const [settings, setSettings] = useState<SettingsData>(() => loadSettings());
  const [hud, setHud] = useState<HudSnapshot>(() => {
    const initialSettings = loadSettings();
    return {
      ...INITIAL_HUD,
      highScore:
        filterLeaderboardByMode(loadLeaderboard(), 'endless')[0]?.score ?? 0,
      muted: initialSettings.muted,
      musicMuted: initialSettings.musicMuted,
    };
  });

  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [leaderboardTab, setLeaderboardTab] = useState<RunMode>('endless');
  const [showStageSelect, setShowStageSelect] = useState(false);
  const [showDailyModal, setShowDailyModal] = useState(false);
  const [showMutatorsModal, setShowMutatorsModal] = useState(false);
  const [selectedMutators, setSelectedMutators] = useState<WeeklyMutatorId[]>([]);
  const [showTrophyRoom, setShowTrophyRoom] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showCollection, setShowCollection] = useState(false);
  const [collectionTab, setCollectionTab] = useState<CollectionTab>('powers');
  const [activeAdPlacement, setActiveAdPlacement] =
    useState<RewardedAdPlacement | null>(null);
  const [monetizationNotice, setMonetizationNotice] = useState<string | null>(
    null,
  );
  const [mpConfig, setMpConfig] = useState<PaymentConfig | null>(null);
  const [pendingOrder, setPendingOrder] =
    useState<PaymentOrderSummary | null>(null);
  const [creatingPaymentKey, setCreatingPaymentKey] = useState<string | null>(
    null,
  );
  const [checkingOrder, setCheckingOrder] = useState(false);
  const [showSimModal, setShowSimModal] = useState(false);
  const [resolvingSim, setResolvingSim] = useState<'approve' | 'reject' | null>(
    null,
  );
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudAuthReady, setCloudAuthReady] = useState(false);
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudLastSyncedAt, setCloudLastSyncedAt] = useState<number | null>(null);
  const [cloudReceipts, setCloudReceipts] = useState<CloudReceiptRecord[]>([]);
  const cloudUserRef = useRef<User | null>(null);
  const cloudSaveExistsRef = useRef<boolean | undefined>(undefined);
  const lastPushedJsonRef = useRef<string | null>(null);
  const skipNextAutoSyncRef = useRef(false);
  const progressionRef = useRef<ProgressionData>(progression);
  const noticeTimerRef = useRef<number | null>(null);
  const [backdropFailed, setBackdropFailed] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [qualifies, setQualifies] = useState(false);
  const [savedEntryId, setSavedEntryId] = useState<string | null>(null);
  const [lastRun, setLastRun] = useState<{
    score: number;
    stage: number;
    maxCombo: number;
    runMode: RunMode;
    dateKey?: string;
  }>({ score: 0, stage: 1, maxCombo: 1, runMode: 'endless' });

  const anyModalOpen =
    showLeaderboard ||
    showStageSelect ||
    showDailyModal ||
    showMutatorsModal ||
    showTrophyRoom ||
    showSettings ||
    showCollection ||
    showSimModal ||
    activeAdPlacement !== null;

  const handleGameOver = useCallback(
    (score: number, stage: number, maxCombo: number, runMode: RunMode) => {
      const current = loadLeaderboard();
      const dateKey = runMode === 'daily' ? getTodayDateKey() : undefined;
      setEntries(current);
      setLastRun({ score, stage, maxCombo, runMode, dateKey });
      setLeaderboardTab(runMode);
      setSavedEntryId(null);
      setQualifies(qualifiesForLeaderboard(score, current, runMode, dateKey));
    },
    [],
  );

  const handleProgressionChange = useCallback((data: ProgressionData) => {
    setProgression(data);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const initialEntries = loadLeaderboard();
    const initialSettings = loadSettings();
    const initialProgression = loadProgression();

    const engine = new BrickBreakerEngine(canvas, {
      initialHighScore:
        filterLeaderboardByMode(initialEntries, 'endless')[0]?.score ?? 0,
      initialSettings,
      initialSkin: initialProgression.equippedSkin,
      initialDecal: initialProgression.equippedDecal,
      initialCoins: initialProgression.coins,
      initialEquippedPowers: initialProgression.equippedPowers,
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onGameOver: handleGameOver,
      onProgressionChange: handleProgressionChange,
    });
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [handleGameOver, handleProgressionChange]);

  useEffect(() => {
    engineRef.current?.setLocale(locale);
  }, [locale]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (anyModalOpen) {
        if (e.code === 'Escape') {
          e.preventDefault();
          if (showSimModal) {
            if (!resolvingSim) setShowSimModal(false);
            return;
          }
          if (activeAdPlacement !== null) {
            setActiveAdPlacement(null);
            engineRef.current?.setAdMute(false);
            return;
          }
          setShowSettings(false);
          setShowCollection(false);
          setShowLeaderboard(false);
          setShowStageSelect(false);
          setShowDailyModal(false);
          setShowMutatorsModal(false);
          setShowTrophyRoom(false);
        }
        return;
      }
      if (
        hud.mode === 'TITLE_MENU' &&
        (e.code === 'Enter' || e.code === 'Space')
      ) {
        e.preventDefault();
        engineRef.current?.startNewGame({
          runMode: 'endless',
          startStage: 1,
          mutators: selectedMutators,
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.mode, anyModalOpen, activeAdPlacement, selectedMutators, showSimModal, resolvingSim]);

  const handleApplySettings = useCallback((next: SettingsData) => {
    const saved = saveSettings(next);
    setSettings(saved);
    engineRef.current?.applySettings(saved);
  }, []);

  const handleSelectSkin = useCallback((skinId: SkinId) => {
    const updated = setEquippedSkin(skinId);
    setProgression(updated);
    engineRef.current?.setSkin(updated.equippedSkin);
  }, []);

  const handleSelectDecal = useCallback((decalId: PaddleDecalId) => {
    const updated = setEquippedDecal(decalId);
    setProgression(updated);
    engineRef.current?.setDecal(updated.equippedDecal);
  }, []);

  const handleClaimAchievement = useCallback((achId: AchievementId) => {
    const def = ACHIEVEMENTS[achId];
    const res = claimAchievementReward(
      achId,
      def.target,
      def.coinReward,
      def.decalReward,
    );
    if (res.claimed) {
      setProgression(res.data);
      engineRef.current?.setCoins(res.data.coins);
      engineRef.current?.setDecal(res.data.equippedDecal);
      engineRef.current?.playSfxTest();
    }
  }, []);

  const handleBuySkin = useCallback((skinId: SkinId) => {
    const def = SKINS[skinId];
    const res = purchaseSkin(skinId, def.cost, def.requiredMedal);
    if (res.purchased) {
      setProgression(res.data);
      engineRef.current?.setCoins(res.data.coins);
      engineRef.current?.setSkin(res.data.equippedSkin);
    }
  }, []);

  const handleBuyPower = useCallback((powerId: ActivePowerId) => {
    const cost = ACTIVE_POWERS[powerId].cost;
    const res = purchasePower(powerId, cost);
    if (res.purchased) {
      setProgression(res.data);
      engineRef.current?.setCoins(res.data.coins);
      engineRef.current?.setEquippedPowers(res.data.equippedPowers);
    }
  }, []);

  const handleToggleEquipPower = useCallback((powerId: ActivePowerId) => {
    const res = toggleEquipPower(powerId);
    setProgression(res.data);
    engineRef.current?.setEquippedPowers(res.data.equippedPowers);
  }, []);

  const handleSelectPerk = useCallback((perkId: PerkId) => {
    engineRef.current?.selectPerk(perkId);
  }, []);

  const flashNotice = useCallback((message: string) => {
    setMonetizationNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setMonetizationNotice(null);
      noticeTimerRef.current = null;
    }, 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    progressionRef.current = progression;
  }, [progression]);

  const formatCloudError = useCallback(
    (error: unknown) => {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('Quota exceeded')) return t.cloudQuotaError;
      return t.cloudSyncError;
    },
    [t.cloudQuotaError, t.cloudSyncError],
  );

  const performCloudSync = useCallback(
    async (user: User) => {
      setCloudSyncing(true);
      setCloudError(null);
      try {
        const local = loadProgression();
        const remote = await loadCloudSave(user.uid);
        let finalProgression = local;
        if (remote) {
          cloudSaveExistsRef.current = true;
          finalProgression = mergeProgressions(local, remote);
          const mergedJson = JSON.stringify(finalProgression);
          if (mergedJson !== JSON.stringify(local)) {
            skipNextAutoSyncRef.current = true;
            saveProgression(finalProgression);
            setProgression(finalProgression);
            engineRef.current?.setCoins(finalProgression.coins);
            engineRef.current?.setSkin(finalProgression.equippedSkin);
            engineRef.current?.setDecal(finalProgression.equippedDecal);
            engineRef.current?.setEquippedPowers(finalProgression.equippedPowers);
          }
          if (mergedJson !== JSON.stringify(remote)) {
            await saveCloudProgression(user.uid, finalProgression, true);
          }
          lastPushedJsonRef.current = mergedJson;
        } else {
          await saveCloudProgression(user.uid, local, false);
          cloudSaveExistsRef.current = true;
          lastPushedJsonRef.current = JSON.stringify(local);
        }
        const receipts = await listPaymentReceipts(user.uid);
        setCloudReceipts(receipts);
        setCloudLastSyncedAt(Date.now());
      } catch (err) {
        setCloudError(formatCloudError(err));
      } finally {
        setCloudSyncing(false);
      }
    },
    [formatCloudError],
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      cloudUserRef.current = nextUser;
      setCloudUser(nextUser);
      setCloudAuthReady(true);
      if (nextUser) {
        void performCloudSync(nextUser);
      } else {
        cloudSaveExistsRef.current = undefined;
        lastPushedJsonRef.current = null;
        setCloudReceipts([]);
        setCloudLastSyncedAt(null);
        setCloudError(null);
      }
    });
    return unsubscribe;
  }, [performCloudSync]);

  // Debounced cloud backup when progression changes while signed in (never on game ticks)
  useEffect(() => {
    if (!cloudAuthReady || !cloudUser) return;
    if (skipNextAutoSyncRef.current) {
      skipNextAutoSyncRef.current = false;
      return;
    }
    const serialized = JSON.stringify(progression);
    if (serialized === lastPushedJsonRef.current) return;

    const uid = cloudUser.uid;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          await saveCloudProgression(uid, progression, cloudSaveExistsRef.current);
          cloudSaveExistsRef.current = true;
          lastPushedJsonRef.current = serialized;
          setCloudLastSyncedAt(Date.now());
          setCloudError(null);
        } catch (err) {
          setCloudError(formatCloudError(err));
        }
      })();
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [cloudAuthReady, cloudUser, progression, formatCloudError]);

  const handleCloudSignIn = useCallback(async () => {
    setCloudError(null);
    setCloudSyncing(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setCloudError(t.cloudPopupError);
      setCloudSyncing(false);
    }
  }, [t.cloudPopupError]);

  const handleCloudSignOut = useCallback(async () => {
    setCloudError(null);
    try {
      await signOut(auth);
    } catch (err) {
      setCloudError(formatCloudError(err));
    }
  }, [formatCloudError]);

  const handleCloudSyncNow = useCallback(() => {
    if (cloudUserRef.current) {
      void performCloudSync(cloudUserRef.current);
    }
  }, [performCloudSync]);

  const verifyOrderById = useCallback(
    async (orderId: string, silentIfPending = false) => {
      setCheckingOrder(true);
      try {
        const status = await getPaymentOrderStatus(orderId);
        if (!status) {
          if (!silentIfPending) {
            savePendingMpOrderId(null);
            setPendingOrder(null);
          }
          return;
        }
        if (status.status === 'approved') {
          const claim = await claimApprovedPayment(orderId);
          savePendingMpOrderId(null);
          setPendingOrder(null);
          if (claim?.claimed) {
            let latestProgression = progressionRef.current;
            if (claim.kind === 'pack') {
              const updated = grantBundleReward(
                claim.coins,
                claim.bonusPowerId,
              );
              latestProgression = updated;
              setProgression(updated);
              engineRef.current?.setCoins(updated.coins);
              engineRef.current?.setEquippedPowers(updated.equippedPowers);
              engineRef.current?.playSfxTest();
              flashNotice(`${t.mpApprovedPack} · +${claim.coins}`);
            } else {
              engineRef.current?.playSfxTest();
              flashNotice(t.mpApprovedTip);
            }
            const signedUser = cloudUserRef.current;
            if (signedUser) {
              void (async () => {
                try {
                  await recordPaymentReceipt(signedUser.uid, claim, latestProgression);
                  cloudSaveExistsRef.current = true;
                  lastPushedJsonRef.current = JSON.stringify(latestProgression);
                  const receipts = await listPaymentReceipts(signedUser.uid);
                  setCloudReceipts(receipts);
                  setCloudLastSyncedAt(Date.now());
                } catch (err) {
                  setCloudError(formatCloudError(err));
                }
              })();
            }
          }
          return;
        }
        if (status.status === 'claimed') {
          savePendingMpOrderId(null);
          setPendingOrder(null);
          return;
        }
        if (status.status === 'rejected') {
          savePendingMpOrderId(null);
          setPendingOrder(null);
          flashNotice(t.mpRejectedNotice);
          return;
        }
        setPendingOrder(status);
      } finally {
        setCheckingOrder(false);
      }
    },
    [
      flashNotice,
      formatCloudError,
      t.mpApprovedPack,
      t.mpApprovedTip,
      t.mpRejectedNotice,
    ],
  );

  // Load server Mercado Pago config and resume any returning/pending order
  useEffect(() => {
    let active = true;
    void fetchPaymentConfig().then((cfg) => {
      if (active && cfg) setMpConfig(cfg);
    });

    const params = new URLSearchParams(window.location.search);
    const urlOrderId = params.get('mp_order');
    const urlStatus = params.get('mp_status');
    const targetOrderId = urlOrderId || loadPendingMpOrderId();
    if (urlOrderId) {
      savePendingMpOrderId(urlOrderId);
      setCollectionTab('store');
      setShowCollection(true);
      params.delete('mp_order');
      params.delete('mp_status');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    }
    if (targetOrderId) {
      if (urlStatus === 'failure') {
        savePendingMpOrderId(null);
        setPendingOrder(null);
        flashNotice(t.mpRejectedNotice);
      } else {
        void verifyOrderById(targetOrderId, true);
      }
    }

    return () => {
      active = false;
    };
  }, [flashNotice, t.mpRejectedNotice, verifyOrderById]);

  // Poll pending order status automatically every 4 seconds
  useEffect(() => {
    if (!pendingOrder || pendingOrder.status !== 'pending') return;
    const id = window.setInterval(() => {
      void verifyOrderById(pendingOrder.orderId, true);
    }, 4000);
    return () => window.clearInterval(id);
  }, [pendingOrder, verifyOrderById]);

  const handleCreateMpOrder = useCallback(
    async (
      payload:
        | { kind: 'pack'; packId: CoinPackId }
        | { kind: 'tip'; amount: number },
    ) => {
      const key =
        payload.kind === 'pack'
          ? `pack:${payload.packId}`
          : `tip:${payload.amount}`;
      setCreatingPaymentKey(key);
      try {
        const res = await createMercadoPagoOrder(payload);
        if (!res.ok) {
          flashNotice(res.error);
          return;
        }
        savePendingMpOrderId(res.orderId);
        const createdOrder: PaymentOrderSummary = {
          orderId: res.orderId,
          kind: payload.kind,
          packId: payload.kind === 'pack' ? payload.packId : undefined,
          coins:
            payload.kind === 'pack'
              ? (mpConfig?.packs?.[payload.packId]?.coins ?? 0)
              : 0,
          bonusPowerId:
            payload.kind === 'pack'
              ? mpConfig?.packs?.[payload.packId]?.bonusPowerId
              : undefined,
          amount: res.amount,
          currency: res.currency,
          status: 'pending',
          simulated: res.simulated,
          initPoint: res.initPoint,
        };
        setPendingOrder(createdOrder);
        if (res.simulated) {
          setShowSimModal(true);
        }
      } finally {
        setCreatingPaymentKey(null);
      }
    },
    [flashNotice, mpConfig],
  );

  const handleSimulateDecision = useCallback(
    async (action: 'approve' | 'reject') => {
      if (!pendingOrder || !pendingOrder.simulated) return;
      setResolvingSim(action);
      try {
        const resolved = await simulatePaymentDecision(
          pendingOrder.orderId,
          action,
        );
        if (!resolved) {
          flashNotice(t.mpRejectedNotice);
          setShowSimModal(false);
          return;
        }
        setShowSimModal(false);
        await verifyOrderById(pendingOrder.orderId, false);
      } finally {
        setResolvingSim(null);
      }
    },
    [flashNotice, pendingOrder, t.mpRejectedNotice, verifyOrderById],
  );

  const handleDismissPendingOrder = useCallback(() => {
    savePendingMpOrderId(null);
    setPendingOrder(null);
    setShowSimModal(false);
  }, []);

  const applyRewardedAdOutcome = useCallback(
    (placement: RewardedAdPlacement) => {
      if (placement === 'revive') {
        engineRef.current?.reviveFromGameOver();
        return;
      }
      if (placement === 'doubleCoins') {
        engineRef.current?.claimDoubleCoins();
        return;
      }
      const res = recordDailyAdCoinReward(
        getTodayDateKey(),
        DAILY_AD_COIN_REWARD,
        DAILY_AD_MAX_PER_DAY,
      );
      if (res.granted) {
        setProgression(res.data);
        engineRef.current?.setCoins(res.data.coins);
        engineRef.current?.playSfxTest();
        flashNotice(`+${DAILY_AD_COIN_REWARD} ${t.coins.toLowerCase()}`);
      }
    },
    [flashNotice, t.coins],
  );

  const startRewardedAd = useCallback(
    async (placement: RewardedAdPlacement) => {
      engineRef.current?.setAdMute(true);
      const nativeResult = await tryNativeRewardedAd();
      if (nativeResult === null) {
        setActiveAdPlacement(placement);
        return;
      }
      engineRef.current?.setAdMute(false);
      if (nativeResult) {
        applyRewardedAdOutcome(placement);
      } else {
        flashNotice(t.adFailedNotice);
      }
    },
    [applyRewardedAdOutcome, flashNotice, t.adFailedNotice],
  );

  const handleCompleteDemoAd = useCallback(() => {
    const placement = activeAdPlacement;
    setActiveAdPlacement(null);
    engineRef.current?.setAdMute(false);
    if (placement) {
      applyRewardedAdOutcome(placement);
    }
  }, [activeAdPlacement, applyRewardedAdOutcome]);

  const handleCancelDemoAd = useCallback(() => {
    setActiveAdPlacement(null);
    engineRef.current?.setAdMute(false);
    flashNotice(t.adCancelledNotice);
  }, [flashNotice, t.adCancelledNotice]);

  const handleDemoBuyPack = useCallback(
    (packId: CoinPackId) => {
      const def = COIN_PACK_LIST.find((p) => p.id === packId);
      if (!def) return;
      const updated = grantBundleReward(def.coins, def.bonusPowerId);
      setProgression(updated);
      engineRef.current?.setCoins(updated.coins);
      engineRef.current?.setEquippedPowers(updated.equippedPowers);
      engineRef.current?.playSfxTest();
      flashNotice(`${t.bundleGrantedNotice} · +${def.coins}`);
    },
    [flashNotice, t.bundleGrantedNotice],
  );

  const handleToggleMutator = useCallback((id: WeeklyMutatorId) => {
    setSelectedMutators((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }, []);

  const handleStart = (options?: {
    runMode?: RunMode;
    startStage?: number;
    mutators?: WeeklyMutatorId[];
  }) => {
    setSavedEntryId(null);
    setQualifies(false);
    setShowLeaderboard(false);
    setShowStageSelect(false);
    setShowDailyModal(false);
    setShowMutatorsModal(false);
    setShowTrophyRoom(false);
    setShowCollection(false);
    setShowSettings(false);
    const mode = options?.runMode ?? 'endless';
    engineRef.current?.startNewGame({
      ...options,
      runMode: mode,
      mutators:
        mode === 'endless' ? (options?.mutators ?? selectedMutators) : [],
    });
  };

  const handleToggleMute = () => {
    handleApplySettings({ ...settings, muted: !hud.muted });
  };

  const handleToggleMusic = () => {
    handleApplySettings({ ...settings, musicMuted: !hud.musicMuted });
  };

  const handleSaveScore = (e: React.FormEvent) => {
    e.preventDefault();
    if (savedEntryId) return;
    const dateKey = lastRun.runMode === 'daily' ? lastRun.dateKey : undefined;
    const { entries: nextEntries, newEntry } = addLeaderboardEntry(
      playerName,
      lastRun.score,
      lastRun.stage,
      lastRun.maxCombo,
      lastRun.runMode,
      dateKey,
    );
    setEntries(nextEntries);
    setSavedEntryId(newEntry.id);
    setQualifies(false);
    setLeaderboardTab(lastRun.runMode);
    engineRef.current?.setHighScore(
      filterLeaderboardByMode(nextEntries, lastRun.runMode, dateKey)[0]?.score ?? 0,
    );
  };

  const handleClearScores = () => {
    clearLeaderboard();
    setEntries([]);
    setSavedEntryId(null);
    engineRef.current?.setHighScore(0);
  };

  const activePerkEntries = (Object.entries(hud.activePerks) as [PerkId, number][]).filter(
    ([, count]) => count > 0,
  );

  const todayChallenge = getDailyChallenge();
  const mutatorCoinMult = getWeeklyMutatorMultiplier(selectedMutators);
  const unclaimedTrophies = ACHIEVEMENT_LIST.filter(
    (ach) =>
      !progression.claimedAchievements.includes(ach.id) &&
      getAchievementProgress(progression, ach.id) >= ach.target,
  ).length;
  const todayDailyBest =
    filterLeaderboardByMode(entries, 'daily', todayChallenge.dateKey)[0]?.score ?? 0;

  const multiplier =
    Math.min(8, 1 + Math.floor(hud.combo / 4)) * (hud.feverActive ? 2 : 1);
  const endlessBest =
    filterLeaderboardByMode(entries, 'endless')[0]?.score ?? 0;
  const bestScore =
    hud.runMode === 'bossRush'
      ? Math.max(
          progression.bossRushBestScore,
          filterLeaderboardByMode(entries, 'bossRush')[0]?.score ?? 0,
        )
      : hud.runMode === 'daily'
        ? Math.max(hud.highScore, todayDailyBest)
        : Math.max(hud.highScore, endlessBest);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#060A14]">
      {/* Key-art backdrop visible behind live canvas on Title Screen */}
      {hud.mode === 'TITLE_MENU' && (
        <div className="pointer-events-none fixed inset-0 z-0">
          {!backdropFailed ? (
            <img
              src={BACKDROP_SRC}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setBackdropFailed(true)}
              className="h-full w-full object-cover opacity-80"
            />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(ellipse_at_top,#0f2042_0%,#060A14_65%)]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-[#060A14]/65 via-[#060A14]/45 to-[#060A14]/90" />
        </div>
      )}

      {/* Isolated 60fps Canvas Container */}
      <div className="fixed inset-0 z-10">
        <canvas
          ref={canvasRef}
          className="block h-full w-full cursor-crosshair touch-none"
          aria-label="Arena de Prism Breaker"
        />
      </div>

      {/* Subtle slow-motion kill cam letterbox bars */}
      {hud.killCamActive && (
        <div
          className="pointer-events-none fixed inset-0 z-[22] flex flex-col justify-between"
          aria-hidden="true"
        >
          <div className="h-8 w-full bg-[#060A14]/85" />
          <div className="h-8 w-full bg-[#060A14]/85" />
        </div>
      )}

      {/* Subtle optional CRT scanlines overlay */}
      {settings.scanlines && (
        <div
          className="pointer-events-none fixed inset-0 z-[25] crt-scanlines opacity-55"
          aria-hidden="true"
        />
      )}

      {/* Medal unlocked live toast */}
      {hud.recentMedal && (
        <div
          key={hud.recentMedal.id}
          className="pointer-events-none fixed bottom-12 left-1/2 z-30 -translate-x-1/2 animate-hud-flash"
          role="status"
          aria-live="polite"
        >
          <div
            className="flex items-center gap-2.5 rounded-xl border bg-[#0B1221]/95 px-4 py-2.5 shadow-2xl"
            style={{ borderColor: hud.recentMedal.accent }}
          >
            <Award
              className="h-4 w-4 shrink-0"
              style={{ color: hud.recentMedal.accent }}
            />
            <span className="text-xs font-medium text-slate-400">
              {t.earned}:
            </span>
            <span
              className="text-sm font-bold"
              style={{ color: hud.recentMedal.accent }}
            >
              {MEDAL_I18N[locale][hud.recentMedal.medalId]?.name ??
                hud.recentMedal.name}
            </span>
          </div>
        </div>
      )}

      {/* Floating hazard drop warning notification */}
      {hud.recentHazardDrop && hud.mode === 'PLAYING' && (
        <div
          key={hud.recentHazardDrop.id}
          className="pointer-events-none fixed top-[calc(env(safe-area-inset-top)+62px)] left-1/2 z-30 -translate-x-1/2 animate-hud-flash"
          role="alert"
          aria-live="assertive"
        >
          <div
            className="flex items-center gap-2 rounded-xl border bg-[#1D0712]/95 px-3.5 py-2 shadow-[0_0_20px_rgba(255,77,109,0.28)] whitespace-nowrap"
            style={{ borderColor: hud.recentHazardDrop.color }}
          >
            <AlertTriangle
              className="h-4 w-4 shrink-0"
              style={{ color: hud.recentHazardDrop.color }}
            />
            {hud.recentHazardDrop.type === 'shrink' && (
              <Minimize2
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: hud.recentHazardDrop.color }}
              />
            )}
            {hud.recentHazardDrop.type === 'freeze' && (
              <Lock
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: hud.recentHazardDrop.color }}
              />
            )}
            {hud.recentHazardDrop.type === 'invert' && (
              <ArrowLeftRight
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: hud.recentHazardDrop.color }}
              />
            )}
            {hud.recentHazardDrop.type === 'turbo' && (
              <Gauge
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: hud.recentHazardDrop.color }}
              />
            )}
            <span
              className="text-xs font-bold tracking-wide"
              style={{ color: hud.recentHazardDrop.color }}
            >
              {POWERUP_LABEL_I18N[locale][hud.recentHazardDrop.type] ??
                hud.recentHazardDrop.label}
            </span>
            <span className="text-[11px] font-medium text-rose-200/80">
              · {t.dodge}
            </span>
          </div>
        </div>
      )}

      {/* Perimeter HUD during active play & pause */}
      {hud.mode !== 'TITLE_MENU' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-5 sm:py-2.5">
          <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-1.5">
            <div className="flex items-center justify-between gap-4">
              {/* Left stats cluster */}
              <div className="flex items-baseline gap-4 sm:gap-6">
                <div className="flex flex-col">
                  <span className="text-[11px] font-medium text-slate-400">
                    {t.score}
                  </span>
                  <span className="font-mono-nums text-lg sm:text-xl font-bold leading-tight text-slate-50">
                    {hud.score.toLocaleString()}
                  </span>
                </div>

                <div className="hidden sm:flex flex-col">
                  <span className="text-[11px] font-medium text-slate-400">
                    {t.best}
                  </span>
                  <span className="font-mono-nums text-base font-bold leading-tight text-[#FDE68A]">
                    {bestScore.toLocaleString()}
                  </span>
                </div>

                <div className="flex flex-col">
                  <span className="text-[11px] font-medium text-slate-400">
                    {t.coins}
                  </span>
                  <span className="flex items-center gap-1 font-mono-nums text-base font-bold leading-tight text-[#FDE68A]">
                    <Coins className="h-3.5 w-3.5 text-[#FBBF24]" />
                    {hud.coins}
                  </span>
                </div>

                <div className="flex flex-col">
                  <span className="text-[11px] font-medium text-slate-400">
                    {hud.runMode === 'bossRush'
                      ? t.wave
                      : hud.runMode === 'daily'
                        ? `${t.daily} ${hud.dailyScoreMultiplier.toFixed(2)}×`
                        : hud.coinBonusMultiplier > 1
                          ? `${t.stage} · ${hud.coinBonusMultiplier.toFixed(2)}× ${t.coins}`
                          : t.stage}
                  </span>
                  <span
                    className={`font-mono-nums text-lg sm:text-xl font-bold leading-tight ${
                      hud.runMode === 'bossRush'
                        ? 'text-[#FF94A8]'
                        : hud.runMode === 'daily'
                          ? 'text-[#34D399]'
                          : 'text-[#22D3EE]'
                    }`}
                  >
                    {hud.stage}
                  </span>
                </div>

                {(hud.combo >= 4 || hud.feverActive) && (
                  <div className="flex flex-col">
                    <span className="text-[11px] font-medium text-[#FBBF24]">
                      {hud.feverActive ? t.fever : t.combo}
                    </span>
                    <span className="font-mono-nums text-base sm:text-lg font-bold leading-tight text-[#FDE68A]">
                      x{multiplier}
                    </span>
                  </div>
                )}

                {/* Fever Overdrive Charge Bar */}
                <div className="hidden md:flex flex-col gap-1 min-w-[88px]">
                  <span
                    className={`text-[11px] font-medium ${
                      hud.feverActive ? 'text-[#FDE68A]' : 'text-slate-400'
                    }`}
                  >
                    {hud.feverActive ? t.overdrive : t.fever}
                  </span>
                  <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#19233A]">
                    <div
                      className="h-full transition-[width] duration-75"
                      style={{
                        width: `${Math.min(100, Math.max(0, hud.feverMeter))}%`,
                        backgroundColor: hud.feverActive ? '#FBBF24' : '#22D3EE',
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Right lives + action icons */}
              <div className="flex items-center gap-2.5 sm:gap-3.5">
                <div
                  className="flex items-center gap-1"
                  aria-label={`${hud.lives} ${t.livesRemaining}`}
                >
                  {Array.from({ length: Math.max(STARTING_LIVES, hud.lives) }).map(
                    (_, i) => (
                      <LifePipIcon key={i} active={i < hud.lives} />
                    ),
                  )}
                </div>

                <div className="pointer-events-auto flex items-center gap-1.5">
                  <LanguageSelector compact />
                  <button
                    type="button"
                    onClick={() => setShowSettings(true)}
                    className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg border border-[#1E3156] bg-[#0B1221]/90 text-slate-300 transition-colors hover:border-[#22D3EE]/50 hover:text-slate-50 cursor-pointer"
                    aria-label={t.settings}
                    title={t.settings}
                  >
                    <Settings className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleMusic}
                    className={`hidden sm:flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                      !hud.musicMuted && !hud.muted
                        ? 'border-[#1E3156] bg-[#0B1221]/90 text-[#22D3EE] hover:border-[#22D3EE]/50'
                        : 'border-[#1E3156] bg-[#0B1221]/90 text-slate-500 hover:text-slate-200'
                    }`}
                    aria-label={hud.musicMuted ? t.enableMusic : t.muteMusic}
                    title={`${t.music} (N)`}
                  >
                    <Music className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg border border-[#1E3156] bg-[#0B1221]/90 text-slate-300 transition-colors hover:border-[#22D3EE]/50 hover:text-slate-50 cursor-pointer"
                    aria-label={hud.muted ? t.unmuteAudio : t.muteAudio}
                    title={`${t.audio} (M)`}
                  >
                    {hud.muted ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.togglePause()}
                    className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg border border-[#1E3156] bg-[#0B1221]/90 text-slate-300 transition-colors hover:border-[#22D3EE]/50 hover:text-slate-50 cursor-pointer"
                    aria-label={hud.mode === 'PAUSED' ? t.resume : t.pause}
                    title={`${t.pause} (Esc)`}
                  >
                    {hud.mode === 'PAUSED' ? (
                      <Play className="h-4 w-4" />
                    ) : (
                      <Pause className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Boss health bar */}
            {hud.isBossStage && hud.bossName && (
              <div className="mx-auto flex w-full max-w-md flex-col gap-1 pt-0.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-[#FF94A8]">
                    <BossEmblemIcon />
                    <span>{hud.bossName}</span>
                  </span>
                  <span className="font-mono-nums text-[11px] text-slate-300">
                    {hud.bossPhase === 2 ? `${t.phase} 2 · ` : ''}
                    {hud.bossHp}/{hud.bossMaxHp}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#191F33]">
                  <div
                    className="h-full transition-[width] duration-150"
                    style={{
                      width: `${Math.max(0, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%`,
                      backgroundColor:
                        hud.bossPhase === 2 ? '#FBBF24' : '#FF4D6D',
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Center-top transient announcement */}
          {hud.announcement && hud.mode === 'PLAYING' && (
            <div className="flex flex-1 items-start justify-center pt-10">
              <div
                key={hud.announcement.id}
                className="animate-hud-flash font-display text-3xl sm:text-4xl font-extrabold tracking-wide drop-shadow-[0_2px_16px_rgba(6,10,20,0.9)]"
                style={{ color: hud.announcement.color }}
              >
                {hud.announcement.text}
              </div>
            </div>
          )}

          {/* Bottom active power-up & perk strip */}
          <div className="mx-auto flex w-full max-w-[1040px] items-end justify-between gap-4 pb-1">
            <div className="flex flex-wrap items-center gap-4">
              {hud.activePowerUps.map((pw) => (
                <div key={pw.type} className="flex items-center gap-2">
                  <span
                    className="flex items-center gap-1 text-xs font-semibold tracking-wide"
                    style={{ color: pw.color }}
                  >
                    {pw.isHazard && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
                    <span>{POWERUP_LABEL_I18N[locale][pw.type] ?? pw.label}</span>
                  </span>
                  {pw.charges !== undefined ? (
                    <span className="font-mono-nums text-xs font-bold text-slate-100">
                      x{pw.charges}
                    </span>
                  ) : (
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-800/90">
                      <div
                        className="h-full transition-[width] duration-75"
                        style={{
                          width: `${Math.min(100, (pw.remaining / Math.max(0.1, pw.duration)) * 100)}%`,
                          backgroundColor: pw.color,
                        }}
                      />
                    </div>
                  )}
                </div>
              ))}

              {hud.runMode === 'daily' && hud.dailyModifiers.length > 0 && (
                <div className="hidden lg:flex items-center gap-2 text-xs text-slate-400">
                  {hud.dailyModifiers.map((modId, i) => (
                    <span key={modId} className="flex items-center gap-1.5">
                      {i > 0 && <span aria-hidden="true">·</span>}
                      <span
                        className="font-medium"
                        style={{ color: DAILY_MODIFIERS[modId].accent }}
                      >
                        {DAILY_MOD_I18N[locale][modId]?.name ??
                          DAILY_MODIFIERS[modId].name}
                      </span>
                    </span>
                  ))}
                </div>
              )}

              {hud.runMode === 'endless' && hud.activeMutators.length > 0 && (
                <div className="hidden lg:flex items-center gap-2 text-xs text-slate-400">
                  {hud.activeMutators.map((mutId, i) => (
                    <span key={mutId} className="flex items-center gap-1.5">
                      {i > 0 && <span aria-hidden="true">·</span>}
                      <span
                        className="font-medium"
                        style={{ color: WEEKLY_MUTATORS[mutId].accent }}
                      >
                        {WEEKLY_MUTATOR_I18N[locale][mutId].name}
                      </span>
                    </span>
                  ))}
                </div>
              )}

              {activePerkEntries.length > 0 && (
                <div className="hidden lg:flex items-center gap-2.5 text-xs text-slate-400">
                  {activePerkEntries.map(([id, count], i) => (
                    <span key={id} className="flex items-center gap-1.5">
                      {i > 0 && <span aria-hidden="true">·</span>}
                      <span
                        className="font-medium"
                        style={{ color: PERKS[id].accent }}
                      >
                        {PERK_I18N[locale][id].name}
                        {count > 1 ? ` ×${count}` : ''}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {!isTouchDevice && hud.equippedPowers.length > 0 && (
                <div className="pointer-events-auto flex items-center gap-1.5">
                  {hud.equippedPowers.map((pw) => {
                    const pct = pw.ready
                      ? 100
                      : Math.max(
                          0,
                          Math.min(100, ((pw.cooldown - pw.remaining) / Math.max(1, pw.cooldown)) * 100),
                        );
                    const localizedName = POWER_I18N[locale][pw.id].name;
                    return (
                      <button
                        key={pw.id}
                        type="button"
                        onClick={() => engineRef.current?.triggerPowerSlot(pw.slot)}
                        className={`relative flex h-10 min-w-[84px] flex-col justify-between overflow-hidden rounded-lg border px-2.5 py-1.5 text-left transition-transform cursor-pointer ${
                          pw.ready
                            ? 'bg-[#0B1221]/95 hover:scale-[1.03]'
                            : 'border-[#1E3156] bg-[#080F1E]/90 opacity-80'
                        }`}
                        style={{
                          borderColor: pw.ready ? pw.accent : undefined,
                        }}
                        title={`${localizedName} (${t.key} ${pw.slot + 1})`}
                      >
                        <div className="flex w-full items-center justify-between gap-2 text-[11px] leading-none">
                          <span
                            className="flex items-center gap-1 font-bold"
                            style={{ color: pw.ready ? pw.accent : '#94A3B8' }}
                          >
                            <PowerIcon id={pw.id} className="h-3 w-3" />
                            <span>{pw.slot + 1}</span>
                          </span>
                          <span className="font-mono-nums text-[10px] font-semibold text-slate-200">
                            {pw.ready ? t.ready : `${Math.ceil(pw.remaining)}s`}
                          </span>
                        </div>
                        <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800/90">
                          <div
                            className="h-full transition-[width] duration-75"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: pw.accent,
                            }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {hud.ballsInPlay > 1 && (
                <span className="font-mono-nums text-slate-400">
                  {hud.ballsInPlay} {t.balls}
                </span>
              )}
              {!isTouchDevice && (
                <span
                  className={`hidden sm:inline font-medium ${
                    hud.dashReady ? 'text-[#22D3EE]' : 'text-slate-500'
                  }`}
                >
                  {hud.dashReady ? t.dashReady : t.dashCharging}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MOBILE THUMB CLUSTER: Large corner buttons for Powers (1, 2, 3) & Dash */}
      {isTouchDevice && hud.mode === 'PLAYING' && !anyModalOpen && (
        <div
          className={`pointer-events-none fixed bottom-[calc(env(safe-area-inset-bottom)+14px)] right-[calc(env(safe-area-inset-right)+12px)] z-20 flex items-end gap-2.5 ${
            isPortrait ? 'flex-col' : 'flex-row'
          }`}
          aria-label={t.controlsPowers}
        >
          {hud.equippedPowers.length > 0 && (
            <div
              className={`pointer-events-auto flex items-center gap-2 ${
                isPortrait ? 'flex-row' : 'flex-col'
              }`}
            >
              {hud.equippedPowers.map((pw) => {
                const pct = pw.ready
                  ? 100
                  : Math.max(
                      0,
                      Math.min(
                        100,
                        ((pw.cooldown - pw.remaining) /
                          Math.max(1, pw.cooldown)) *
                          100,
                      ),
                    );
                return (
                  <button
                    key={pw.id}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      engineRef.current?.triggerPowerSlot(pw.slot);
                    }}
                    className={`relative flex flex-col items-center justify-center gap-0.5 overflow-hidden rounded-2xl border-2 transition-transform active:scale-95 touch-none ${
                      isPortrait ? 'h-14 w-14' : 'h-[52px] w-[52px]'
                    } ${
                      pw.ready
                        ? 'bg-[#0B1221]/92 shadow-[0_0_16px_rgba(34,211,238,0.2)]'
                        : 'border-[#1E3156] bg-[#080F1E]/85 opacity-80'
                    }`}
                    style={{
                      borderColor: pw.ready ? pw.accent : undefined,
                    }}
                    aria-label={`${POWER_I18N[locale][pw.id].name} ${t.slot} ${pw.slot + 1}${pw.ready ? ` ${t.ready}` : ` ${Math.ceil(pw.remaining)}s`}`}
                  >
                    {!pw.ready && (
                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 opacity-30 transition-[height] duration-75"
                        style={{
                          height: `${pct}%`,
                          backgroundColor: pw.accent,
                        }}
                      />
                    )}
                    {pw.ready && (
                      <span
                        className="pointer-events-none absolute inset-x-2.5 top-1 h-0.5 rounded-full"
                        style={{ backgroundColor: pw.accent }}
                      />
                    )}
                    <span
                      className="relative z-10 flex items-center gap-0.5 text-[11px] font-bold leading-none"
                      style={{ color: pw.ready ? pw.accent : '#94A3B8' }}
                    >
                      <PowerIcon id={pw.id} className="h-4 w-4" />
                      <span className="font-mono-nums">{pw.slot + 1}</span>
                    </span>
                    <span className="relative z-10 font-mono-nums text-[10px] font-bold leading-none text-slate-100">
                      {pw.ready ? t.ready : `${Math.ceil(pw.remaining)}s`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              engineRef.current?.triggerDash();
            }}
            className={`pointer-events-auto relative flex flex-col items-center justify-center gap-0.5 overflow-hidden rounded-2xl border-2 transition-transform active:scale-95 touch-none ${
              isPortrait ? 'h-[60px] w-[60px]' : 'h-[58px] w-[58px]'
            } ${
              hud.dashReady
                ? 'border-[#22D3EE] bg-[#0C1D36]/95 text-[#8CF0FF] shadow-[0_0_18px_rgba(34,211,238,0.28)]'
                : 'border-[#1E3156] bg-[#080F1E]/85 text-slate-400 opacity-85'
            }`}
            aria-label={hud.dashReady ? t.dashReady : t.dashCharging}
          >
            {!hud.dashReady && (
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#22D3EE]/25 transition-[height] duration-75"
                style={{
                  height: `${Math.round(hud.dashCooldownRatio * 100)}%`,
                }}
              />
            )}
            <Wind className="relative z-10 h-5 w-5" />
            <span className="relative z-10 text-[10px] font-bold leading-none">
              {t.controlsDash}
            </span>
          </button>
        </div>
      )}

      {/* TITLE SCREEN */}
      {hud.mode === 'TITLE_MENU' && !anyModalOpen && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-between overflow-y-auto pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] sm:py-10">
          {/* Top corner utility buttons */}
          <div className="flex w-full max-w-5xl items-center justify-end gap-2">
            <LanguageSelector />
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#1E3156] bg-[#0B1221]/85 text-slate-300 transition-colors hover:border-[#22D3EE]/60 hover:text-slate-50 cursor-pointer"
              aria-label={t.settings}
              title={t.settings}
            >
              <Settings className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleToggleMusic}
              className={`flex h-11 w-11 items-center justify-center rounded-lg border bg-[#0B1221]/85 transition-colors cursor-pointer ${
                !hud.musicMuted && !hud.muted
                  ? 'border-[#1E3156] text-[#22D3EE] hover:border-[#22D3EE]/60'
                  : 'border-[#1E3156] text-slate-500 hover:text-slate-200'
              }`}
              aria-label={hud.musicMuted ? t.enableMusic : t.muteMusic}
              title={`${t.music} (N)`}
            >
              <Music className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleToggleMute}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#1E3156] bg-[#0B1221]/85 text-slate-300 transition-colors hover:border-[#22D3EE]/60 hover:text-slate-50 cursor-pointer"
              aria-label={hud.muted ? t.unmuteAudio : t.muteAudio}
              title={`${t.audio} (M)`}
            >
              {hud.muted ? (
                <VolumeX className="h-5 w-5" />
              ) : (
                <Volume2 className="h-5 w-5" />
              )}
            </button>
          </div>

          {/* Center focal anchor */}
          <div className="flex flex-col items-center text-center gap-6">
            <PrismLogoLockup />

            {/* Device-adaptive controls indicator directly below title */}
            {isTouchDevice ? (
              <div
                className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-300"
                aria-label={t.controlsMove}
              >
                <div className="flex items-center gap-1.5">
                  <span className="rounded border border-[#243963] bg-[#0B1221]/95 px-2 py-1 text-[11px] font-bold leading-none text-slate-100">
                    {t.controlsDrag}
                  </span>
                  <span className="font-medium text-slate-400">{t.controlsMove}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="rounded border border-[#22D3EE]/55 bg-[#0B1221]/95 px-2 py-1 text-[11px] font-bold leading-none text-[#8CF0FF]">
                    {t.controlsTap}
                  </span>
                  <span className="font-medium text-slate-400">
                    {t.controlsLaunchFire}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="rounded border border-[#FBBF24]/55 bg-[#0B1221]/95 px-1.5 py-1 font-mono-nums text-[11px] font-bold leading-none text-[#FDE68A]">
                    1
                  </span>
                  <span className="rounded border border-[#FBBF24]/55 bg-[#0B1221]/95 px-1.5 py-1 font-mono-nums text-[11px] font-bold leading-none text-[#FDE68A]">
                    2
                  </span>
                  <span className="rounded border border-[#FBBF24]/55 bg-[#0B1221]/95 px-1.5 py-1 font-mono-nums text-[11px] font-bold leading-none text-[#FDE68A]">
                    3
                  </span>
                  <span className="font-medium text-slate-400">
                    {t.controlsCornerButtons}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="rounded border border-[#243963] bg-[#0B1221]/95 px-2 py-1 text-[11px] font-bold leading-none text-slate-100">
                    {t.controlsDash}
                  </span>
                  <span className="font-medium text-slate-400">
                    {t.controlsDoubleTap}
                  </span>
                </div>
              </div>
            ) : (
              <div
                className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 text-xs text-slate-300"
                aria-label={t.controlsMove}
              >
                <div className="flex items-center gap-1.5">
                  <kbd className="rounded border border-[#243963] bg-[#0B1221]/95 px-1.5 py-1 font-mono-nums text-[11px] font-bold leading-none text-slate-100">
                    A
                  </kbd>
                  <kbd className="rounded border border-[#243963] bg-[#0B1221]/95 px-1.5 py-1 font-mono-nums text-[11px] font-bold leading-none text-slate-100">
                    D
                  </kbd>
                  <span className="text-slate-500">/</span>
                  <kbd className="rounded border border-[#243963] bg-[#0B1221]/95 px-1.5 py-1 font-mono-nums text-[11px] font-bold leading-none text-slate-100">
                    ←
                  </kbd>
                  <kbd className="rounded border border-[#243963] bg-[#0B1221]/95 px-1.5 py-1 font-mono-nums text-[11px] font-bold leading-none text-slate-100">
                    →
                  </kbd>
                  <span className="ml-0.5 font-medium text-slate-400">{t.controlsMove}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <kbd className="rounded border border-[#22D3EE]/55 bg-[#0B1221]/95 px-2 py-1 font-mono-nums text-[11px] font-bold leading-none text-[#8CF0FF]">
                    {t.controlsSpace}
                  </kbd>
                  <span className="text-slate-500">/</span>
                  <kbd className="rounded border border-[#243963] bg-[#0B1221]/95 px-1.5 py-1 font-mono-nums text-[11px] font-bold leading-none text-slate-100">
                    W
                  </kbd>
                  <span className="text-slate-500">/</span>
                  <kbd className="rounded border border-[#243963] bg-[#0B1221]/95 px-1.5 py-1 font-mono-nums text-[11px] font-bold leading-none text-slate-100">
                    {t.controlsClick}
                  </kbd>
                  <span className="ml-0.5 font-medium text-slate-400">
                    {t.controlsStartLaunch}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <kbd className="rounded border border-[#FBBF24]/55 bg-[#0B1221]/95 px-1.5 py-1 font-mono-nums text-[11px] font-bold leading-none text-[#FDE68A]">
                    1
                  </kbd>
                  <kbd className="rounded border border-[#FBBF24]/55 bg-[#0B1221]/95 px-1.5 py-1 font-mono-nums text-[11px] font-bold leading-none text-[#FDE68A]">
                    2
                  </kbd>
                  <kbd className="rounded border border-[#FBBF24]/55 bg-[#0B1221]/95 px-1.5 py-1 font-mono-nums text-[11px] font-bold leading-none text-[#FDE68A]">
                    3
                  </kbd>
                  <span className="ml-0.5 font-medium text-slate-400">
                    {t.controlsPowers}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <kbd className="rounded border border-[#243963] bg-[#0B1221]/95 px-1.5 py-1 font-mono-nums text-[11px] font-bold leading-none text-slate-100">
                    Shift
                  </kbd>
                  <span className="ml-0.5 font-medium text-slate-400">{t.controlsDash}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <kbd className="rounded border border-[#243963] bg-[#0B1221]/95 px-1.5 py-1 font-mono-nums text-[11px] font-bold leading-none text-slate-100">
                    Esc
                  </kbd>
                  <span className="ml-0.5 font-medium text-slate-400">{t.controlsPause}</span>
                </div>
              </div>
            )}

            <p className="max-w-md text-sm sm:text-base text-slate-300">
              {t.tagline}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleStart({ runMode: 'endless', startStage: 1 })}
                className="min-h-[48px] rounded-lg bg-[#22D3EE] px-9 py-3 text-base font-bold text-[#060A14] shadow-[0_0_28px_rgba(34,211,238,0.35)] transition-transform duration-150 hover:scale-[1.03] hover:bg-[#67e8f9] active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0"
              >
                {t.playGame}
              </button>

              <button
                type="button"
                onClick={() => setShowDailyModal(true)}
                className="flex min-h-[48px] items-center gap-2 rounded-lg border border-[#34D399]/55 bg-[#0A1F1B]/90 px-5 py-3 text-sm font-semibold text-[#A7F3D0] transition-colors hover:border-[#34D399] hover:text-white cursor-pointer whitespace-nowrap shrink-0"
              >
                <CalendarDays className="h-4 w-4 text-[#34D399]" />
                <span>
                  {t.dailyRun} ({todayChallenge.scoreMultiplier.toFixed(2)}×)
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowMutatorsModal(true)}
                className={`flex min-h-[48px] items-center gap-2 rounded-lg border px-5 py-3 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedMutators.length > 0
                    ? 'border-[#A78BFA] bg-[#1D1538]/95 text-[#EDE9FE] hover:border-[#C4B5FD]'
                    : 'border-[#A78BFA]/45 bg-[#0B1221]/90 text-slate-100 hover:border-[#A78BFA]'
                }`}
              >
                <Flame className="h-4 w-4 text-[#A78BFA]" />
                <span>
                  {selectedMutators.length > 0
                    ? `${t.mutators} (${mutatorCoinMult.toFixed(2)}×)`
                    : t.mutators}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowStageSelect(true)}
                className="flex min-h-[48px] items-center gap-2 rounded-lg border border-[#243963] bg-[#0B1221]/90 px-5 py-3 text-sm font-semibold text-slate-100 transition-colors hover:border-[#22D3EE]/60 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Grid3x3 className="h-4 w-4 text-[#22D3EE]" />
                <span>{t.stages}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCollectionTab('powers');
                  setShowCollection(true);
                }}
                className="flex min-h-[48px] items-center gap-2 rounded-lg border border-[#FBBF24]/50 bg-[#0B1221]/90 px-5 py-3 text-sm font-semibold text-slate-100 transition-colors hover:border-[#FBBF24] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Coins className="h-4 w-4 text-[#FBBF24]" />
                <span>
                  {t.powers} ({progression.coins})
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCollectionTab('store');
                  setShowCollection(true);
                }}
                className="flex min-h-[48px] items-center gap-2 rounded-lg border border-[#34D399]/55 bg-[#0A1F1B]/90 px-5 py-3 text-sm font-semibold text-[#A7F3D0] transition-colors hover:border-[#34D399] hover:text-white cursor-pointer whitespace-nowrap shrink-0"
              >
                <ShoppingBag className="h-4 w-4 text-[#34D399]" />
                <span>{t.store}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowTrophyRoom(true)}
                className={`flex min-h-[48px] items-center gap-2 rounded-lg border px-5 py-3 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  unclaimedTrophies > 0
                    ? 'border-[#34D399] bg-[#0A1F1B]/95 text-[#A7F3D0] hover:border-[#6EE7B7]'
                    : 'border-[#FBBF24]/45 bg-[#0B1221]/90 text-slate-100 hover:border-[#FBBF24]'
                }`}
              >
                <Award className="h-4 w-4 text-[#FBBF24]" />
                <span>
                  {unclaimedTrophies > 0
                    ? `${t.trophies} (${unclaimedTrophies} ${t.ready})`
                    : t.trophies}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setLeaderboardTab('endless');
                  setShowLeaderboard(true);
                }}
                className="flex min-h-[48px] items-center gap-2 rounded-lg border border-[#243963] bg-[#0B1221]/90 px-5 py-3 text-sm font-semibold text-slate-100 transition-colors hover:border-[#FBBF24]/60 hover:text-[#FDE68A] cursor-pointer whitespace-nowrap shrink-0"
              >
                <TrophyIcon />
                <span>{t.leaderboard}</span>
              </button>

              <PWAInstallButton />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
              {endlessBest > 0 && (
                <>
                  <span>{t.best}</span>
                  <span className="font-mono-nums font-bold text-[#FDE68A]">
                    {endlessBest.toLocaleString()}
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>
                {t.stageUnlocked}{' '}
                <span className="font-mono-nums text-slate-200">
                  {progression.unlockedMaxStage}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  progression.bossRushUnlocked
                    ? 'text-[#FF94A8]'
                    : 'text-slate-500'
                }
              >
                {progression.bossRushUnlocked
                  ? t.bossRushReady
                  : t.reachStage5BossRush}
              </span>
              {progression.dailyStreak > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#34D399]">
                    <span className="font-mono-nums font-bold">
                      {progression.dailyStreak}
                    </span>{' '}
                    {t.dayStreak}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Subtle secondary input note */}
          <p className="pt-4 text-xs text-slate-500 text-center">
            {isTouchDevice ? t.touchNote : t.desktopNote}
          </p>
        </div>
      )}

      {/* PERK DRAFT MODAL */}
      {hud.mode === 'PERK_DRAFT' && hud.pendingPerkChoices.length > 0 && (
        <PerkDraftModal
          choices={hud.pendingPerkChoices}
          activePerks={hud.activePerks}
          stage={hud.stage}
          runMode={hud.runMode}
          onSelectPerk={handleSelectPerk}
        />
      )}

      {/* PAUSE MODAL */}
      {hud.mode === 'PAUSED' && !anyModalOpen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#060A14]/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.paused}
        >
          <div className="w-full max-w-sm rounded-xl border border-[#1E3156] bg-[#0B1221] p-6 text-center shadow-2xl">
            <h2 className="font-display text-4xl font-bold tracking-wide text-slate-50">
              {t.paused}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {hud.runMode === 'bossRush'
                ? `${t.bossWave} `
                : hud.runMode === 'daily'
                  ? `${t.dailyStage} `
                  : `${t.stage} `}
              <span className="font-mono-nums text-slate-200">{hud.stage}</span>
              {' · '}
              <span className="font-mono-nums text-[#FDE68A]">
                {hud.score.toLocaleString()}
              </span>
            </p>

            {hud.runMode === 'daily' && hud.dailyModifiers.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs">
                {hud.dailyModifiers.map((modId) => (
                  <span
                    key={modId}
                    style={{ color: DAILY_MODIFIERS[modId].accent }}
                  >
                    {DAILY_MOD_I18N[locale][modId]?.name ??
                      DAILY_MODIFIERS[modId].name}
                  </span>
                ))}
              </div>
            )}

            {activePerkEntries.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-y border-[#182745] py-3 text-xs">
                {activePerkEntries.map(([id, count]) => (
                  <span key={id} style={{ color: PERKS[id].accent }}>
                    {PERK_I18N[locale][id].name}
                    {count > 1 ? ` ×${count}` : ''}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="min-h-[44px] w-full rounded-lg bg-[#22D3EE] px-5 py-2.5 text-sm font-bold text-[#060A14] transition-colors hover:bg-[#67e8f9] cursor-pointer"
              >
                {t.resume}
              </button>
              <button
                type="button"
                onClick={() =>
                  handleStart({
                    runMode: hud.runMode,
                    startStage: 1,
                  })
                }
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#243963] bg-[#13203A] px-5 py-2.5 text-sm font-semibold text-slate-100 transition-colors hover:border-[#22D3EE]/50 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{t.restartRun}</span>
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#1E3156] px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:border-[#22D3EE]/50 hover:text-slate-100 cursor-pointer"
                >
                  <Settings className="h-3.5 w-3.5" />
                  <span>{t.settings}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCollectionTab('powers');
                    setShowCollection(true);
                  }}
                  className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#1E3156] px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:border-[#FBBF24]/50 hover:text-slate-100 cursor-pointer"
                >
                  <Coins className="h-3.5 w-3.5 text-[#FBBF24]" />
                  <span>{t.powers}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLeaderboardTab(hud.runMode);
                  setShowLeaderboard(true);
                }}
                className="min-h-[42px] w-full rounded-lg border border-[#1E3156] px-5 py-2 text-sm font-medium text-slate-300 transition-colors hover:border-[#FBBF24]/50 hover:text-[#FDE68A] cursor-pointer"
              >
                {t.leaderboard}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="min-h-[40px] w-full rounded-lg px-5 py-2 text-sm font-medium text-slate-400 transition-colors hover:text-slate-100 cursor-pointer"
              >
                {t.mainMenu}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAGE CLEAR OVERLAY */}
      {hud.mode === 'STAGE_CLEAR' && hud.stageClear && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#060A14]/72 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.stageComplete}
        >
          <div className="w-full max-w-md rounded-xl border border-[#22D3EE]/40 bg-[#0B1221] p-7 text-center shadow-2xl">
            <p className="text-xs font-semibold text-[#22D3EE]">
              {hud.stageClear.isBoss ? t.bossDefeated : t.stageComplete}
            </p>
            <h2 className="mt-1 font-display text-5xl font-extrabold tracking-wide text-slate-50">
              {hud.stageClear.runMode === 'bossRush' ? t.wave : t.stage}{' '}
              {hud.stageClear.stage} {t.clear}
            </h2>

            {hud.stageClear.newlyUnlockedBossRush && (
              <p className="mt-2 text-sm font-semibold text-[#FF94A8]">
                {t.bossRushUnlocked}
              </p>
            )}

            {hud.stageClear.dailyRewardClaimed && (
              <p className="mt-2 text-sm font-semibold text-[#34D399]">
                {t.dailyBountyClaimed} · +{(hud.stageClear.dailyRewardBonus ?? 0).toLocaleString()}
                {hud.stageClear.dailyUnlockedBonusStage
                  ? ` · ${t.stageUnlockedPlus1}`
                  : ''}
              </p>
            )}

            <div className="mt-6 space-y-2.5 border-y border-[#182745] py-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">{t.clearBonus}</span>
                <span className="font-mono-nums font-bold text-slate-100">
                  +{hud.stageClear.stageBonus.toLocaleString()}
                </span>
              </div>
              {hud.stageClear.bossBonus > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-[#FF94A8]">{t.bossBounty}</span>
                  <span className="font-mono-nums font-bold text-[#FDE68A]">
                    +{hud.stageClear.bossBonus.toLocaleString()}
                  </span>
                </div>
              )}
              {(hud.stageClear.dailyRewardBonus ?? 0) > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-[#34D399]">{t.dailyBonus}</span>
                  <span className="font-mono-nums font-bold text-[#34D399]">
                    +{(hud.stageClear.dailyRewardBonus ?? 0).toLocaleString()}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-slate-400">{t.peakCombo}</span>
                <span className="font-mono-nums font-bold text-[#22D3EE]">
                  {hud.stageClear.comboPeak} {t.hits}
                </span>
              </div>
              {hud.stageClear.extraLifeAwarded && (
                <div className="flex items-center justify-between">
                  <span className="text-[#FBBF24]">{t.reward}</span>
                  <span className="font-semibold text-[#FDE68A]">
                    {t.extraLife}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => engineRef.current?.advanceNextStage()}
              className="mt-6 min-h-[46px] w-full rounded-lg bg-[#22D3EE] px-6 py-2.5 text-sm font-bold text-[#060A14] transition-colors hover:bg-[#67e8f9] cursor-pointer"
            >
              {t.next} {hud.stageClear.runMode === 'bossRush' ? t.wave : t.stage} (
              {Math.max(1, Math.ceil(hud.stageClearCountdown))})
            </button>
          </div>
        </div>
      )}

      {/* GAME OVER MODAL */}
      {hud.mode === 'GAME_OVER' && !anyModalOpen && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#060A14]/82 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={t.gameOver}
        >
          <div className="w-full max-w-md rounded-xl border border-[#1E3156] bg-[#0B1221] p-7 text-center shadow-2xl">
            <p className="text-xs font-medium text-slate-400">
              {lastRun.runMode === 'bossRush'
                ? t.bossRush
                : lastRun.runMode === 'daily'
                  ? `${t.dailyModifierRun} · ${hud.dailyScoreMultiplier.toFixed(2)}×`
                  : t.endlessMode}
            </p>
            <h2 className="mt-0.5 font-display text-5xl font-extrabold tracking-wide text-[#FF4D6D]">
              {t.gameOver}
            </h2>
            {lastRun.runMode === 'daily' && hud.dailyRewardClaimed && (
              <p className="mt-2 text-xs font-semibold text-[#34D399]">
                {t.dailyBountyEarned} (+{hud.dailyBonusPoints.toLocaleString()} &amp; {t.stageUnlockedPlus1})
              </p>
            )}

            <div className="mt-4 flex flex-col items-center">
              <span className="text-xs text-slate-400">{t.finalScore}</span>
              <span className="font-mono-nums text-4xl font-bold text-[#FDE68A]">
                {lastRun.score.toLocaleString()}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-4 gap-2 border-y border-[#182745] py-4 text-center">
              <div>
                <div className="text-[11px] text-slate-400">
                  {lastRun.runMode === 'bossRush' ? t.wave : t.stage}
                </div>
                <div className="font-mono-nums text-lg font-bold text-[#22D3EE]">
                  {lastRun.stage}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">{t.bricks}</div>
                <div className="font-mono-nums text-lg font-bold text-slate-100">
                  {hud.runStats.bricksBroken}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">{t.bosses}</div>
                <div className="font-mono-nums text-lg font-bold text-[#FF94A8]">
                  {hud.runStats.bossesDefeated}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">{t.coins}</div>
                <div className="font-mono-nums text-lg font-bold text-[#FDE68A]">
                  +{hud.runCoinsEarned}
                </div>
              </div>
            </div>

            {qualifies && !savedEntryId && (
              <form
                onSubmit={handleSaveScore}
                className="mt-5 flex flex-col gap-2 text-left"
              >
                <label
                  htmlFor="player-tag-input"
                  className="text-xs font-semibold text-[#FBBF24]"
                >
                  {t.newHighScore}
                </label>
                <div className="flex gap-2">
                  <input
                    id="player-tag-input"
                    type="text"
                    maxLength={12}
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="ACE"
                    autoFocus
                    className="min-h-[42px] flex-1 rounded-lg border border-[#243963] bg-[#060A14] px-3 text-sm font-semibold uppercase tracking-wider text-slate-100 placeholder:text-slate-600 focus:border-[#22D3EE] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="min-h-[42px] rounded-lg bg-[#FBBF24] px-4 text-sm font-bold text-[#060A14] transition-colors hover:bg-[#fcd34d] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {t.saveScore}
                  </button>
                </div>
              </form>
            )}

            {savedEntryId && (
              <p className="mt-4 text-sm font-medium text-[#22D3EE]">
                {t.scoreSaved}
              </p>
            )}

            {monetizationNotice && (
              <p
                role="status"
                aria-live="polite"
                className="mt-3 text-xs font-medium text-slate-300"
              >
                {monetizationNotice}
              </p>
            )}

            {/* Rewarded Ad Hooks (Revive & 2x Coins) */}
            {(hud.reviveAvailable ||
              hud.runCoinsEarned > 0) && (
              <div className="mt-5 flex flex-col gap-2">
                {hud.reviveAvailable && (
                  <button
                    type="button"
                    onClick={() => void startRewardedAd('revive')}
                    className="flex min-h-[46px] w-full flex-col items-center justify-center rounded-lg bg-[#34D399] px-5 py-2 text-[#060A14] transition-colors hover:bg-[#6EE7B7] cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 text-sm font-bold whitespace-nowrap">
                      <Heart className="h-4 w-4 shrink-0" />
                      {t.reviveWithAd}
                    </span>
                    <span className="text-[11px] font-medium text-[#064E3B]">
                      {t.reviveDesc}
                    </span>
                  </button>
                )}

                {hud.runCoinsEarned > 0 && !hud.doubleCoinsClaimed && (
                  <button
                    type="button"
                    onClick={() => void startRewardedAd('doubleCoins')}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#FBBF24]/70 bg-[#241C0A] px-5 py-2 text-sm font-bold text-[#FDE68A] transition-colors hover:border-[#FBBF24] hover:bg-[#2F240D] cursor-pointer whitespace-nowrap"
                  >
                    <PlayCircle className="h-4 w-4 shrink-0 text-[#FBBF24]" />
                    <span>
                      {t.doubleCoinsWithAd} (+{hud.runCoinsEarned})
                    </span>
                  </button>
                )}

                {hud.runCoinsEarned > 0 && hud.doubleCoinsClaimed && (
                  <div className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#FBBF24]/35 bg-[#1B1609] px-4 py-1.5 text-xs font-semibold text-[#FDE68A]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FBBF24]" />
                    <span>
                      {t.coinsDoubled} · +{hud.runCoinsEarned * 2}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() =>
                  handleStart({ runMode: lastRun.runMode, startStage: 1 })
                }
                className="min-h-[46px] w-full rounded-lg bg-[#22D3EE] px-6 py-2.5 text-sm font-bold text-[#060A14] transition-colors hover:bg-[#67e8f9] cursor-pointer"
              >
                {t.playAgain}
              </button>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setLeaderboardTab(lastRun.runMode);
                    setShowLeaderboard(true);
                  }}
                  className="flex min-h-[42px] items-center justify-center gap-1 rounded-lg border border-[#243963] bg-[#13203A] px-3 py-2 text-xs sm:text-sm font-semibold text-slate-100 transition-colors hover:border-[#FBBF24]/50 cursor-pointer"
                >
                  <TrophyIcon />
                  <span>{t.scores}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCollectionTab('medals');
                    setShowCollection(true);
                  }}
                  className="flex min-h-[42px] items-center justify-center gap-1 rounded-lg border border-[#243963] bg-[#13203A] px-3 py-2 text-xs sm:text-sm font-semibold text-slate-100 transition-colors hover:border-[#A78BFA]/50 cursor-pointer"
                >
                  <Award className="h-4 w-4 text-[#DDD6FE]" />
                  <span>{t.medals}</span>
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToTitle()}
                  className="min-h-[42px] rounded-lg border border-[#1E3156] px-3 py-2 text-xs sm:text-sm font-medium text-slate-300 transition-colors hover:text-slate-50 cursor-pointer"
                >
                  {t.menu}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DAILY MODIFIER RUN MODAL */}
      {showDailyModal && (
        <DailyRunModal
          progression={progression}
          todayBest={todayDailyBest}
          onStartDaily={() => handleStart({ runMode: 'daily', startStage: 1 })}
          onOpenLeaderboard={() => {
            setShowDailyModal(false);
            setLeaderboardTab('daily');
            setShowLeaderboard(true);
          }}
          onClose={() => setShowDailyModal(false)}
        />
      )}

      {/* WEEKLY MUTATORS MODAL (ENDLESS MODE) */}
      {showMutatorsModal && (
        <WeeklyMutatorsModal
          selectedMutators={selectedMutators}
          onToggleMutator={handleToggleMutator}
          onClearMutators={() => setSelectedMutators([])}
          onStartEndless={() =>
            handleStart({
              runMode: 'endless',
              startStage: 1,
              mutators: selectedMutators,
            })
          }
          onClose={() => setShowMutatorsModal(false)}
        />
      )}

      {/* STAGE SELECT & BOSS RUSH MODAL */}
      {showStageSelect && (
        <StageSelectModal
          progression={progression}
          onSelectStage={(stage) =>
            handleStart({ runMode: 'endless', startStage: stage })
          }
          onStartBossRush={() =>
            handleStart({ runMode: 'bossRush', startStage: 1 })
          }
          onClose={() => setShowStageSelect(false)}
        />
      )}

      {/* COLLECTION (POWERS, SKINS, MEDALS & STORE) MODAL */}
      {showCollection && (
        <CollectionModal
          progression={progression}
          initialTab={collectionTab}
          notice={monetizationNotice}
          mpConfig={mpConfig}
          pendingOrder={pendingOrder}
          creatingPaymentKey={creatingPaymentKey}
          checkingOrder={checkingOrder}
          onSelectSkin={handleSelectSkin}
          onBuySkin={handleBuySkin}
          onBuyPower={handleBuyPower}
          onToggleEquipPower={handleToggleEquipPower}
          onWatchDailyCoinAd={() => void startRewardedAd('dailyCoins')}
          onDemoBuyPack={handleDemoBuyPack}
          onCreateMpOrder={(payload) => void handleCreateMpOrder(payload)}
          onCheckPendingOrder={() => {
            if (pendingOrder) void verifyOrderById(pendingOrder.orderId, false);
          }}
          onOpenSimulator={() => setShowSimModal(true)}
          onDismissPendingOrder={handleDismissPendingOrder}
          onClose={() => setShowCollection(false)}
        />
      )}

      {/* TROPHY ROOM & PADDLE DECALS MODAL */}
      {showTrophyRoom && (
        <TrophyRoomModal
          progression={progression}
          onClaimAchievement={handleClaimAchievement}
          onSelectDecal={handleSelectDecal}
          onClose={() => setShowTrophyRoom(false)}
        />
      )}

      {/* SETTINGS DRAWER */}
      {showSettings && (
        <SettingsDrawer
          settings={{
            ...settings,
            muted: hud.muted,
            musicMuted: hud.musicMuted,
          }}
          mpConfig={mpConfig}
          cloudUser={cloudUser}
          cloudAuthReady={cloudAuthReady}
          cloudSyncing={cloudSyncing}
          cloudError={cloudError}
          cloudLastSyncedAt={cloudLastSyncedAt}
          cloudReceipts={cloudReceipts}
          onCloudSignIn={() => void handleCloudSignIn()}
          onCloudSignOut={() => void handleCloudSignOut()}
          onCloudSyncNow={handleCloudSyncNow}
          onChange={handleApplySettings}
          onTestSfx={() => engineRef.current?.playSfxTest()}
          onOpenStore={() => {
            setCollectionTab('store');
            setShowCollection(true);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* LEADERBOARD MODAL */}
      {showLeaderboard && (
        <LeaderboardModal
          entries={entries}
          initialTab={leaderboardTab}
          highlightId={savedEntryId}
          onClose={() => setShowLeaderboard(false)}
          onClear={handleClearScores}
        />
      )}

      {/* DEMO REWARDED AD OVERLAY */}
      {activeAdPlacement && (
        <RewardedAdModal
          placement={activeAdPlacement}
          rewardLabel={
            activeAdPlacement === 'revive'
              ? t.reviveWithAd
              : activeAdPlacement === 'doubleCoins'
                ? `${t.doubleCoinsWithAd} (+${hud.runCoinsEarned})`
                : `+${DAILY_AD_COIN_REWARD} ${t.coins.toLowerCase()}`
          }
          onComplete={handleCompleteDemoAd}
          onCancel={handleCancelDemoAd}
        />
      )}
      {/* SIMULATED MERCADO PAGO CHECKOUT MODAL (only while real keys are unset) */}
      {showSimModal &&
        pendingOrder &&
        pendingOrder.simulated &&
        pendingOrder.status === 'pending' && (
          <SimulatedPaymentModal
            order={pendingOrder}
            resolving={resolvingSim}
            onApprove={() => void handleSimulateDecision('approve')}
            onReject={() => void handleSimulateDecision('reject')}
            onLeavePending={() => setShowSimModal(false)}
          />
        )}
      <OfflineIndicator />
    </div>
  );
}
