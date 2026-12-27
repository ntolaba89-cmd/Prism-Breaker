import { useState } from 'react';
import {
  Award,
  Check,
  Clock,
  Coins,
  CreditCard,
  ExternalLink,
  Flame,
  Gift,
  Heart,
  Lock,
  Orbit,
  Palette,
  PlayCircle,
  RefreshCw,
  Shield,
  ShoppingBag,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import {
  ACTIVE_POWER_LIST,
  ACTIVE_POWERS,
  MAX_EQUIPPED_POWERS,
  MEDAL_LIST,
  SKIN_LIST,
} from '../game/catalog';
import {
  COIN_PACK_I18N,
  MEDAL_I18N,
  POWER_I18N,
  SKIN_I18N,
} from '../game/i18n';
import { useI18n } from '../game/i18nContext';
import { getTodayDateKey } from '../game/daily';
import {
  COIN_PACK_LIST,
  DAILY_AD_COIN_REWARD,
  DAILY_AD_MAX_PER_DAY,
  formatCurrencyAmount,
  getMonetizationCapabilities,
  getPackCheckoutUrl,
  sanitizeExternalUrl,
  type CoinPackId,
  type PaymentConfig,
  type PaymentOrderSummary,
} from '../game/monetization';
import { getDailyAdClaimsRemaining } from '../game/storage';
import type { ActivePowerId, ProgressionData, SkinId } from '../game/types';

export type CollectionTab = 'powers' | 'skins' | 'medals' | 'store';

interface CollectionModalProps {
  progression: ProgressionData;
  initialTab?: CollectionTab;
  notice?: string | null;
  mpConfig: PaymentConfig | null;
  pendingOrder: PaymentOrderSummary | null;
  creatingPaymentKey: string | null;
  checkingOrder: boolean;
  onSelectSkin: (skinId: SkinId) => void;
  onBuySkin: (skinId: SkinId) => void;
  onBuyPower: (powerId: ActivePowerId) => void;
  onToggleEquipPower: (powerId: ActivePowerId) => void;
  onWatchDailyCoinAd: () => void;
  onDemoBuyPack: (packId: CoinPackId) => void;
  onCreateMpOrder: (
    payload:
      | { kind: 'pack'; packId: CoinPackId }
      | { kind: 'tip'; amount: number },
  ) => void;
  onCheckPendingOrder: () => void;
  onOpenSimulator: () => void;
  onDismissPendingOrder: () => void;
  onClose: () => void;
}

export function PowerIcon({
  id,
  className = 'h-4 w-4',
}: {
  id: ActivePowerId;
  className?: string;
}) {
  switch (id) {
    case 'cometVolley':
      return <Flame className={className} />;
    case 'aegisDome':
      return <Shield className={className} />;
    case 'prismBolt':
      return <Zap className={className} />;
    case 'chronoFreeze':
      return <Clock className={className} />;
    case 'singularity':
      return <Orbit className={className} />;
    case 'solarBarrage':
      return <Sparkles className={className} />;
  }
}

export function CollectionModal({
  progression,
  initialTab = 'powers',
  notice,
  mpConfig,
  pendingOrder,
  creatingPaymentKey,
  checkingOrder,
  onSelectSkin,
  onBuySkin,
  onBuyPower,
  onToggleEquipPower,
  onWatchDailyCoinAd,
  onDemoBuyPack,
  onCreateMpOrder,
  onCheckPendingOrder,
  onOpenSimulator,
  onDismissPendingOrder,
  onClose,
}: CollectionModalProps) {
  const { locale, t } = useI18n();
  const [tab, setTab] = useState<CollectionTab>(initialTab);
  const tipOptions = mpConfig?.tipAmounts?.length
    ? mpConfig.tipAmounts
    : [1000, 2500, 5000];
  const [selectedTip, setSelectedTip] = useState<number>(
    tipOptions[1] ?? tipOptions[0] ?? 1000,
  );
  const effectiveTip = tipOptions.includes(selectedTip)
    ? selectedTip
    : (tipOptions[1] ?? tipOptions[0] ?? 1000);
  const mpCurrency = mpConfig?.currency || 'ARS';
  const mpActive = Boolean(mpConfig?.enabled || mpConfig?.simulationMode);
  const safePendingUrl = sanitizeExternalUrl(pendingOrder?.initPoint);
  const unlockedSet = new Set(progression.unlockedMedals);
  const unlockedSkinsSet = new Set(progression.unlockedSkins);
  const unlockedPowersSet = new Set(progression.unlockedPowers);
  const slotsFull = progression.equippedPowers.length >= MAX_EQUIPPED_POWERS;
  const monetization = getMonetizationCapabilities();
  const dailyAdRemaining = getDailyAdClaimsRemaining(
    progression,
    getTodayDateKey(),
    DAILY_AD_MAX_PER_DAY,
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#060A14]/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.powersCollection}
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-xl border border-[#1E3156] bg-[#0B1221] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#182745] px-6 py-4">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-wide text-slate-50">
              {t.powersCollection}
            </h2>
            <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="flex items-center gap-1 font-mono-nums font-bold text-[#FDE68A]">
                <Coins className="h-3.5 w-3.5 text-[#FBBF24]" />
                {progression.coins} {t.coins.toLowerCase()}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <span className="font-mono-nums text-[#22D3EE]">
                  {progression.equippedPowers.length}/{MAX_EQUIPPED_POWERS}
                </span>{' '}
                {t.powersEquipped}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <span className="font-mono-nums text-slate-200">
                  {progression.unlockedMedals.length}/{MEDAL_LIST.length}
                </span>{' '}
                {t.medals.toLowerCase()}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#1E3156] text-slate-300 transition-colors hover:border-[#22D3EE]/60 hover:text-slate-50 cursor-pointer"
            aria-label={t.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#182745] px-6 overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('powers')}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'powers'
                ? 'border-[#FB923C] text-[#FDE68A]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Zap className="h-4 w-4" />
            <span>{t.powers}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('skins')}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'skins'
                ? 'border-[#22D3EE] text-[#8CF0FF]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Palette className="h-4 w-4" />
            <span>{t.skins}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('medals')}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'medals'
                ? 'border-[#FBBF24] text-[#FDE68A]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Award className="h-4 w-4" />
            <span>
              {t.medals} ({progression.unlockedMedals.length}/{MEDAL_LIST.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab('store')}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'store'
                ? 'border-[#34D399] text-[#A7F3D0]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span>{t.store}</span>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'powers' ? (
            <div className="space-y-5">
              {/* Equipped Loadout (Slots 1-3) */}
              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                  <span>{t.activeLoadout}</span>
                  <span>{t.combosSpeedUp}</span>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {[0, 1, 2].map((slotIdx) => {
                    const id = progression.equippedPowers[slotIdx];
                    const def = id ? ACTIVE_POWERS[id] : null;
                    return (
                      <button
                        key={slotIdx}
                        type="button"
                        disabled={!def}
                        onClick={() => {
                          if (id) onToggleEquipPower(id);
                        }}
                        className={`flex min-h-[60px] flex-col items-start justify-center rounded-lg border px-3 py-2 text-left transition-colors ${
                          def
                            ? 'border-[#243963] bg-[#0F1B33] hover:border-[#FF4D6D]/60 cursor-pointer'
                            : 'border-[#16233D] bg-[#070C18] cursor-default'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between text-[11px] font-mono-nums text-slate-400">
                          <span>{t.key} {slotIdx + 1}</span>
                          {def && (
                            <span className="font-sans text-[10px] text-slate-400">
                              {t.remove}
                            </span>
                          )}
                        </div>
                        {def ? (
                          <div
                            className="mt-1 flex items-center gap-1.5 text-xs font-bold truncate max-w-full"
                            style={{ color: def.accent }}
                          >
                            <PowerIcon id={def.id} className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{POWER_I18N[locale][def.id].name}</span>
                          </div>
                        ) : (
                          <span className="mt-1 text-xs text-slate-500">
                            {t.emptySlot}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Power Shop Grid */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {ACTIVE_POWER_LIST.map((power) => {
                  const owned = unlockedPowersSet.has(power.id);
                  const slotIdx = progression.equippedPowers.indexOf(power.id);
                  const equipped = slotIdx !== -1;
                  const canAfford = progression.coins >= power.cost;

                  return (
                    <div
                      key={power.id}
                      className={`flex flex-col rounded-xl border p-4 ${
                        equipped
                          ? 'border-[#22D3EE]/70 bg-[#10203A]'
                          : 'border-[#1E3156] bg-[#080F1E]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
                            style={{
                              borderColor: `${power.accent}66`,
                              backgroundColor: `${power.accent}18`,
                              color: power.accent,
                            }}
                          >
                            <PowerIcon id={power.id} className="h-4 w-4" />
                          </span>
                          <div>
                            <div
                              className="text-sm font-bold leading-tight"
                              style={{ color: power.accent }}
                            >
                              {POWER_I18N[locale][power.id].name}
                            </div>
                            <div className="font-mono-nums text-[11px] text-slate-400">
                              {power.cooldown}s {t.cooldown}
                            </div>
                          </div>
                        </div>

                        {equipped ? (
                          <span className="font-mono-nums text-[11px] font-semibold text-[#22D3EE]">
                            {t.slot} {slotIdx + 1}
                          </span>
                        ) : owned ? (
                          <span className="text-[11px] font-medium text-slate-400">
                            {t.owned}
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 font-mono-nums text-xs font-bold text-[#FDE68A]">
                            <Coins className="h-3.5 w-3.5 text-[#FBBF24]" />
                            {power.cost}
                          </span>
                        )}
                      </div>

                      <p className="mt-2.5 flex-1 text-xs leading-relaxed text-slate-300">
                        {POWER_I18N[locale][power.id].description}
                      </p>

                      <div className="mt-3.5">
                        {!owned ? (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyPower(power.id)}
                            className={`flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                              canAfford
                                ? 'bg-[#FBBF24] text-[#060A14] hover:bg-[#fcd34d] cursor-pointer'
                                : 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            <Coins className="h-3.5 w-3.5" />
                            <span>
                              {canAfford
                                ? `${t.buy} (${power.cost})`
                                : `${t.needMore} ${power.cost - progression.coins}`}
                            </span>
                          </button>
                        ) : equipped ? (
                          <button
                            type="button"
                            onClick={() => onToggleEquipPower(power.id)}
                            className="min-h-[40px] w-full rounded-lg border border-[#243963] bg-[#0B1221] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-[#FF4D6D]/60 hover:text-[#FF94A8] cursor-pointer"
                          >
                            {t.unequip}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={slotsFull}
                            onClick={() => onToggleEquipPower(power.id)}
                            className={`min-h-[40px] w-full rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                              slotsFull
                                ? 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                                : 'bg-[#22D3EE] text-[#060A14] hover:bg-[#67e8f9] cursor-pointer'
                            }`}
                          >
                            {slotsFull ? t.slotsFull : t.equip}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : tab === 'skins' ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SKIN_LIST.map((skin) => {
                const medalUnlocked =
                  !skin.requiredMedal || unlockedSet.has(skin.requiredMedal);
                const isOwned =
                  skin.cost === 0 || unlockedSkinsSet.has(skin.id);
                const isEquipped = progression.equippedSkin === skin.id;
                const canAfford = progression.coins >= skin.cost;

                return (
                  <div
                    key={skin.id}
                    className={`flex flex-col gap-3 rounded-xl border p-4 text-left transition-colors ${
                      isEquipped
                        ? 'border-[#22D3EE] bg-[#10203A]'
                        : isOwned
                          ? 'border-[#243963] bg-[#080F1E]'
                          : medalUnlocked
                            ? 'border-[#FBBF24]/50 bg-[#080F1E]'
                            : 'border-[#16233D] bg-[#070C18] opacity-75'
                    }`}
                  >
                    {/* Live paddle + ball swatch */}
                    <div
                      className="flex h-16 w-full items-center justify-center gap-4 rounded-lg border border-[#182745] bg-[#060A14]"
                      style={{
                        boxShadow: `inset 0 0 24px ${skin.railAccent.replace(
                          /[\d.]+\)$/,
                          '0.18)',
                        )}`,
                      }}
                    >
                      <span
                        className="h-4 w-4 rounded-full"
                        style={{
                          backgroundColor: skin.ballFill,
                          boxShadow: `0 0 12px ${skin.ballTrail}`,
                        }}
                      />
                      <span
                        className="flex h-4 w-24 items-center overflow-hidden rounded-full border-2"
                        style={{
                          borderColor: skin.paddleStroke,
                          backgroundColor: '#0B1221',
                          boxShadow: `0 0 12px ${skin.paddleStroke}55`,
                        }}
                      >
                        <span
                          className="h-full w-3 shrink-0"
                          style={{ backgroundColor: skin.paddleCap }}
                        />
                        <span
                          className="mx-auto h-1.5 w-12 rounded-full"
                          style={{ backgroundColor: skin.paddleCore }}
                        />
                        <span
                          className="h-full w-3 shrink-0"
                          style={{ backgroundColor: skin.paddleCap }}
                        />
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-slate-50">
                          {SKIN_I18N[locale][skin.id].name}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {isEquipped
                            ? t.equipped
                            : isOwned
                              ? t.owned
                              : SKIN_I18N[locale][skin.id].unlockHint}
                        </div>
                      </div>
                      <div className="mt-0.5 shrink-0">
                        {isEquipped ? (
                          <span className="flex items-center gap-1 text-xs font-semibold text-[#22D3EE]">
                            <Check className="h-4 w-4" />
                            <span>{t.active}</span>
                          </span>
                        ) : !isOwned ? (
                          <span className="flex items-center gap-1 font-mono-nums text-xs font-bold text-[#FDE68A]">
                            <Coins className="h-3.5 w-3.5 text-[#FBBF24]" />
                            {skin.cost}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-auto pt-1">
                      {isEquipped ? (
                        <div className="flex min-h-[38px] w-full items-center justify-center rounded-lg border border-[#22D3EE]/40 bg-[#0B1221]/60 text-xs font-semibold text-[#8CF0FF]">
                          {t.equipped}
                        </div>
                      ) : isOwned ? (
                        <button
                          type="button"
                          onClick={() => onSelectSkin(skin.id)}
                          className="min-h-[38px] w-full rounded-lg bg-[#22D3EE] px-4 py-2 text-xs font-bold text-[#060A14] transition-colors hover:bg-[#67e8f9] cursor-pointer"
                        >
                          {t.equip}
                        </button>
                      ) : !medalUnlocked ? (
                        <div className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg bg-slate-800/60 px-3 py-2 text-xs font-medium text-slate-400">
                          <Lock className="h-3.5 w-3.5" />
                          <span>{t.earnMedalFirst}</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuySkin(skin.id)}
                          className={`flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                            canAfford
                              ? 'bg-[#FBBF24] text-[#060A14] hover:bg-[#fcd34d] cursor-pointer'
                              : 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <Coins className="h-3.5 w-3.5" />
                          <span>
                            {canAfford
                              ? `${t.buy} (${skin.cost})`
                              : `${t.needMore} ${skin.cost - progression.coins}`}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : tab === 'store' ? (
            <div className="space-y-5">
              {notice && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-lg border border-[#34D399]/50 bg-[#0A1F1B] px-4 py-2.5 text-xs font-semibold text-[#A7F3D0]"
                >
                  {notice}
                </div>
              )}

              {/* Active Pending Mercado Pago Order Banner */}
              {monetization.allowExternalLinks &&
                pendingOrder &&
                pendingOrder.status === 'pending' && (
                  <div className="flex flex-col gap-3 rounded-xl border border-[#38BDF8]/55 bg-[#081C2E] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-[#7DD3FC]">
                          {t.mpWaitingTitle}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          {t.mpWaitingDesc}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={onDismissPendingOrder}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#1E3156] text-slate-400 transition-colors hover:border-[#38BDF8]/50 hover:text-slate-100 cursor-pointer"
                        aria-label={t.close}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {pendingOrder.simulated ? (
                        <button
                          type="button"
                          onClick={onOpenSimulator}
                          className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#009EE3] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0088C6] cursor-pointer whitespace-nowrap"
                        >
                          <CreditCard className="h-3.5 w-3.5 shrink-0" />
                          <span>{t.simOpenBtn}</span>
                        </button>
                      ) : safePendingUrl ? (
                        <a
                          href={safePendingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#009EE3] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0088C6] whitespace-nowrap"
                        >
                          <CreditCard className="h-3.5 w-3.5 shrink-0" />
                          <span>{t.openMercadoPago}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        </a>
                      ) : null}
                      <button
                        type="button"
                        disabled={checkingOrder}
                        onClick={onCheckPendingOrder}
                        className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#38BDF8]/50 bg-[#0F2A44] px-4 py-2 text-xs font-semibold text-[#BAE6FD] transition-colors hover:border-[#38BDF8] cursor-pointer whitespace-nowrap disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 shrink-0 ${
                            checkingOrder ? 'animate-spin' : ''
                          }`}
                        />
                        <span>{t.checkPaymentNow}</span>
                      </button>
                    </div>
                  </div>
                )}

              {/* Daily Free Rewarded Ad Chest */}
              <div className="flex flex-col gap-4 rounded-xl border border-[#34D399]/50 bg-[#081918] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#34D399]/50 bg-[#0F2A26] text-[#34D399]">
                    <Gift className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-50">
                        {t.dailyAdChest}
                      </h3>
                      <span className="font-mono-nums text-xs font-bold text-[#FDE68A]">
                        +{DAILY_AD_COIN_REWARD}
                      </span>
                      <span className="text-slate-500" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono-nums text-xs text-[#6EE7B7]">
                        {dailyAdRemaining}/{DAILY_AD_MAX_PER_DAY}{' '}
                        {t.claimsLeftToday}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {t.dailyAdChestDesc}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={dailyAdRemaining <= 0}
                  onClick={onWatchDailyCoinAd}
                  className={`flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition-colors whitespace-nowrap ${
                    dailyAdRemaining > 0
                      ? 'bg-[#34D399] text-[#060A14] hover:bg-[#6EE7B7] cursor-pointer'
                      : 'bg-slate-800/70 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <PlayCircle className="h-4 w-4 shrink-0" />
                  <span>
                    {dailyAdRemaining > 0 ? t.watchAd : t.dailyLimitReached}
                  </span>
                </button>
              </div>

              {/* Optional Coin & Power Packs */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-semibold uppercase tracking-wider">
                    {t.coinPacks}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {COIN_PACK_LIST.map((pack) => {
                    const packCopy = COIN_PACK_I18N[locale][pack.id];
                    const checkoutUrl = monetization.allowExternalLinks
                      ? getPackCheckoutUrl(pack.id)
                      : null;
                    const serverPrice = mpConfig?.packs?.[pack.id];
                    const displayPrice =
                      mpConfig?.enabled && serverPrice
                        ? formatCurrencyAmount(
                            serverPrice.amount,
                            mpCurrency,
                            locale,
                          )
                        : serverPrice
                          ? formatCurrencyAmount(
                              serverPrice.amount,
                              mpCurrency,
                              locale,
                            )
                          : pack.priceUsd;
                    const isCreatingThis =
                      creatingPaymentKey === `pack:${pack.id}`;
                    const powerAlreadyOwned = pack.bonusPowerId
                      ? unlockedPowersSet.has(pack.bonusPowerId)
                      : false;

                    return (
                      <div
                        key={pack.id}
                        className={`flex flex-col rounded-xl border p-4 ${
                          pack.highlighted
                            ? 'border-[#FBBF24]/70 bg-[#141926]'
                            : 'border-[#1E3156] bg-[#080F1E]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="flex items-center gap-1 font-mono-nums text-base font-bold"
                            style={{ color: pack.accent }}
                          >
                            <Coins className="h-4 w-4 shrink-0" />
                            +{pack.coins}
                          </span>
                          <span className="font-mono-nums text-xs font-bold text-slate-200">
                            {displayPrice}
                          </span>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <h4 className="text-sm font-bold text-slate-50">
                            {packCopy.name}
                          </h4>
                          {pack.highlighted && (
                            <span className="text-[11px] font-semibold text-[#FDE68A]">
                              · {t.bestValue}
                            </span>
                          )}
                        </div>

                        <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-400">
                          {packCopy.description}
                        </p>

                        {pack.bonusPowerId && (
                          <div className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-[#FDBA74]">
                            <Flame className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">
                              {t.includesPower}:{' '}
                              {POWER_I18N[locale][pack.bonusPowerId].name}
                              {powerAlreadyOwned ? ` (${t.owned})` : ''}
                            </span>
                          </div>
                        )}

                        <div className="mt-4">
                          {monetization.allowExternalLinks && mpActive ? (
                            <button
                              type="button"
                              disabled={creatingPaymentKey !== null}
                              onClick={() =>
                                onCreateMpOrder({
                                  kind: 'pack',
                                  packId: pack.id,
                                })
                              }
                              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#009EE3] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0088C6] cursor-pointer whitespace-nowrap disabled:opacity-60"
                            >
                              <CreditCard className="h-3.5 w-3.5 shrink-0" />
                              <span>
                                {isCreatingThis
                                  ? t.creatingPayment
                                  : t.payWithMercadoPago}
                              </span>
                            </button>
                          ) : checkoutUrl ? (
                            <a
                              href={checkoutUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#FBBF24] px-3 py-2 text-xs font-bold text-[#060A14] transition-colors hover:bg-[#fcd34d] whitespace-nowrap"
                            >
                              <span>{t.buyPack}</span>
                              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onDemoBuyPack(pack.id)}
                              className={`min-h-[42px] w-full rounded-lg px-3 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                                pack.highlighted
                                  ? 'bg-[#FBBF24] text-[#060A14] hover:bg-[#fcd34d]'
                                  : 'border border-[#243963] bg-[#13203A] text-slate-100 hover:border-[#22D3EE]/60'
                              }`}
                            >
                              {t.demoPurchase}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Optional Support / Tip Card via Mercado Pago (hidden on Poki/CrazyGames) */}
              {monetization.allowExternalLinks && (
                <div className="space-y-4 rounded-xl border border-[#FF4D6D]/35 bg-[#160D1A] p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#FF4D6D]/40 bg-[#25131E] text-[#FF94A8]">
                        <Heart className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-50">
                          {t.supportGame}
                        </h3>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                          {t.supportGameDesc}
                        </p>
                      </div>
                    </div>
                    {monetization.supportUrl && (
                      <a
                        href={monetization.supportUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#FF4D6D]/60 bg-[#25131E] px-4 py-2 text-xs font-bold text-[#FF94A8] transition-colors hover:border-[#FF4D6D] hover:text-white whitespace-nowrap"
                      >
                        <span>{t.supportGame}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    )}
                  </div>

                  {/* Mercado Pago Quick Tip Selector */}
                  {mpActive && (
                    <div className="space-y-2.5 border-t border-[#321A2B] pt-3">
                      <div className="text-xs font-medium text-slate-300">
                        {t.tipAmountLabel}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {tipOptions.map((amt) => {
                          const active = effectiveTip === amt;
                          return (
                            <button
                              key={amt}
                              type="button"
                              onClick={() => setSelectedTip(amt)}
                              className={`min-h-[42px] rounded-lg border px-3.5 py-2 font-mono-nums text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                                active
                                  ? 'border-[#38BDF8] bg-[#0B2A42] text-[#BAE6FD]'
                                  : 'border-[#243963] bg-[#0B1221] text-slate-300 hover:border-[#38BDF8]/50'
                              }`}
                            >
                              {formatCurrencyAmount(amt, mpCurrency, locale)}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          disabled={creatingPaymentKey !== null}
                          onClick={() =>
                            onCreateMpOrder({
                              kind: 'tip',
                              amount: effectiveTip,
                            })
                          }
                          className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#009EE3] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0088C6] cursor-pointer whitespace-nowrap disabled:opacity-60"
                        >
                          <CreditCard className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {creatingPaymentKey === `tip:${effectiveTip}`
                              ? t.creatingPayment
                              : t.collaborateWithMp}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {mpConfig?.simulationMode && !mpConfig?.enabled && (
                    <p className="text-[11px] leading-relaxed text-[#7DD3FC]">
                      {t.simBadgeNote}
                    </p>
                  )}

                  {!mpActive && !monetization.supportUrl && (
                    <p className="text-[11px] leading-relaxed text-slate-400">
                      {t.mpNotConfiguredHint}
                    </p>
                  )}
                </div>
              )}

              {(!mpActive && !monetization.hasRealCheckout) && (
                <p className="text-center text-xs leading-relaxed text-slate-500">
                  {t.demoStoreNote}
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {MEDAL_LIST.map((medal) => {
                const earned = unlockedSet.has(medal.id);
                return (
                  <div
                    key={medal.id}
                    className={`flex items-start gap-3.5 rounded-xl border p-4 ${
                      earned
                        ? 'border-[#243963] bg-[#080F1E]'
                        : 'border-[#16233D] bg-[#070C18] opacity-75'
                    }`}
                  >
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
                      style={
                        earned
                          ? {
                              borderColor: medal.accent,
                              color: medal.accent,
                              backgroundColor: `${medal.accent}18`,
                            }
                          : {
                              borderColor: '#1E3156',
                              color: '#64748B',
                              backgroundColor: '#0B1221',
                            }
                      }
                    >
                      {earned ? (
                        <Award className="h-5 w-5" />
                      ) : (
                        <Lock className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="text-sm font-bold"
                          style={{ color: earned ? medal.accent : '#CBD5E1' }}
                        >
                          {MEDAL_I18N[locale][medal.id].name}
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            earned ? 'text-[#22D3EE]' : 'text-slate-500'
                          }`}
                        >
                          {earned ? t.earned : t.locked}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        {MEDAL_I18N[locale][medal.id].description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#182745] px-6 py-3.5">
          <span className="text-xs text-slate-400">
            {t.collectionFooter}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg bg-[#22D3EE] px-6 py-2 text-sm font-bold text-[#060A14] transition-colors hover:bg-[#67e8f9] cursor-pointer"
          >
            {t.done}
          </button>
        </div>
      </div>
    </div>
  );
}
