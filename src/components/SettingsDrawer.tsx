import {
  CreditCard,
  ExternalLink,
  Globe,
  Heart,
  RotateCcw,
  ShoppingBag,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { LOCALE_OPTIONS } from '../game/i18n';
import { useI18n } from '../game/i18nContext';
import {
  getMonetizationCapabilities,
  type PaymentConfig,
} from '../game/monetization';
import type { User } from 'firebase/auth';
import type { CloudReceiptRecord } from '../game/cloudSync';
import { DEFAULT_SETTINGS } from '../game/storage';
import type { SettingsData } from '../game/types';
import { CloudSaveSection } from './CloudSaveSection';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsDrawerProps {
  settings: SettingsData;
  mpConfig?: PaymentConfig | null;
  cloudUser: User | null;
  cloudAuthReady: boolean;
  cloudSyncing: boolean;
  cloudError: string | null;
  cloudLastSyncedAt: number | null;
  cloudReceipts: CloudReceiptRecord[];
  onCloudSignIn: () => void;
  onCloudSignOut: () => void;
  onCloudSyncNow: () => void;
  onChange: (next: SettingsData) => void;
  onTestSfx?: () => void;
  onOpenStore?: () => void;
  onClose: () => void;
}

export function SettingsDrawer({
  settings,
  mpConfig,
  cloudUser,
  cloudAuthReady,
  cloudSyncing,
  cloudError,
  cloudLastSyncedAt,
  cloudReceipts,
  onCloudSignIn,
  onCloudSignOut,
  onCloudSyncNow,
  onChange,
  onTestSfx,
  onOpenStore,
  onClose,
}: SettingsDrawerProps) {
  const { locale, setLocale, t } = useI18n();
  const monetization = getMonetizationCapabilities();
  const sfxPct = Math.round(settings.sfxVolume * 100);
  const musicPct = Math.round(settings.musicVolume * 100);
  const shakePct = Math.round(settings.shakeIntensity * 100);

  const update = (patch: Partial<SettingsData>) => {
    onChange({ ...settings, ...patch });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-stretch justify-end bg-[#060A14]/70"
      role="dialog"
      aria-modal="true"
      aria-label={t.settings}
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-sm flex-col border-l border-[#1E3156] bg-[#0B1221] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#182745] px-6 py-4">
          <h2 className="font-display text-3xl font-bold tracking-wide text-slate-50">
            {t.settings}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1E3156] text-slate-300 transition-colors hover:border-[#22D3EE]/60 hover:text-slate-50 cursor-pointer"
            aria-label={t.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Language section */}
          <section className="space-y-3">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Globe className="h-3.5 w-3.5 text-[#22D3EE]" />
              <span>{t.language}</span>
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {LOCALE_OPTIONS.map((opt) => {
                const active = opt.id === locale;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setLocale(opt.id)}
                    className={`flex min-h-[40px] items-center justify-between rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-[#22D3EE] bg-[#13203A] text-[#8CF0FF]'
                        : 'border-[#1E3156] bg-[#080F1E] text-slate-300 hover:border-[#22D3EE]/50'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className="font-mono-nums text-[10px] text-slate-400">
                      {opt.code}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <div className="border-t border-[#182745]" />

          {/* Audio section */}
          <section className="space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t.audioSection}
            </h3>

            {/* SFX Volume */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="sfx-volume-slider"
                  className="text-sm font-medium text-slate-100"
                >
                  {t.soundEffects}
                </label>
                <div className="flex items-center gap-2">
                  {onTestSfx && (
                    <button
                      type="button"
                      onClick={onTestSfx}
                      className="min-h-[28px] rounded-md border border-[#1E3156] bg-[#111C33] px-2 text-[11px] font-semibold text-slate-200 transition-colors hover:border-[#22D3EE]/60 hover:text-[#8CF0FF] cursor-pointer"
                    >
                      {t.test}
                    </button>
                  )}
                  <span className="font-mono-nums text-xs font-semibold text-[#22D3EE]">
                    {settings.muted ? t.muted : `${sfxPct}%`}
                  </span>
                  <button
                    type="button"
                    onClick={() => update({ muted: !settings.muted })}
                    className={`flex h-7 w-7 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                      settings.muted
                        ? 'border-[#FF4D6D]/50 bg-[#25131E] text-[#FF94A8]'
                        : 'border-[#1E3156] bg-[#111C33] text-slate-300 hover:border-[#22D3EE]/50'
                    }`}
                    aria-label={settings.muted ? t.unmuteAudio : t.muteAudio}
                  >
                    {settings.muted ? (
                      <VolumeX className="h-3.5 w-3.5" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
              <input
                id="sfx-volume-slider"
                type="range"
                min={0}
                max={100}
                step={1}
                value={sfxPct}
                onChange={(e) => {
                  const val = Number(e.target.value) / 100;
                  update({
                    sfxVolume: val,
                    muted: val === 0 ? true : false,
                  });
                }}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#19233A] accent-[#22D3EE]"
              />
            </div>

            {/* Music Volume */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="music-volume-slider"
                  className="text-sm font-medium text-slate-100"
                >
                  {t.synthwaveMusic}
                </label>
                <div className="flex items-center gap-2">
                  <span className="font-mono-nums text-xs font-semibold text-[#FDE68A]">
                    {settings.musicMuted ? t.muted : `${musicPct}%`}
                  </span>
                  <button
                    type="button"
                    onClick={() => update({ musicMuted: !settings.musicMuted })}
                    className={`flex h-7 w-7 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                      settings.musicMuted
                        ? 'border-[#FF4D6D]/50 bg-[#25131E] text-[#FF94A8]'
                        : 'border-[#1E3156] bg-[#111C33] text-slate-300 hover:border-[#FBBF24]/50'
                    }`}
                    aria-label={settings.musicMuted ? t.enableMusic : t.muteMusic}
                  >
                    {settings.musicMuted ? (
                      <VolumeX className="h-3.5 w-3.5" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
              <input
                id="music-volume-slider"
                type="range"
                min={0}
                max={100}
                step={1}
                value={musicPct}
                onChange={(e) => {
                  const val = Number(e.target.value) / 100;
                  update({
                    musicVolume: val,
                    musicMuted: val === 0 ? true : false,
                  });
                }}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#19233A] accent-[#FBBF24]"
              />
            </div>
          </section>

          <div className="border-t border-[#182745]" />

          {/* Visuals & Accessibility */}
          <section className="space-y-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t.visualsSection}
            </h3>

            {/* Screen Shake */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="shake-intensity-slider"
                  className="text-sm font-medium text-slate-100"
                >
                  {t.screenShake}
                </label>
                <span className="font-mono-nums text-xs font-semibold text-[#FF94A8]">
                  {shakePct === 0 ? t.off : `${shakePct}%`}
                </span>
              </div>
              <input
                id="shake-intensity-slider"
                type="range"
                min={0}
                max={100}
                step={5}
                value={shakePct}
                onChange={(e) =>
                  update({ shakeIntensity: Number(e.target.value) / 100 })
                }
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#19233A] accent-[#FF4D6D]"
              />
            </div>

            {/* Colorblind Shapes Toggle */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-slate-100">
                  {t.colorblindShapes}
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  {t.colorblindDesc}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.colorblindMode}
                onClick={() => update({ colorblindMode: !settings.colorblindMode })}
                className={`relative mt-0.5 flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                  settings.colorblindMode
                    ? 'border-[#22D3EE] bg-[#13324D]'
                    : 'border-[#243963] bg-[#060A14]'
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full transition-transform ${
                    settings.colorblindMode
                      ? 'translate-x-6 bg-[#22D3EE]'
                      : 'translate-x-1 bg-slate-500'
                  }`}
                />
                <span className="sr-only">
                  {settings.colorblindMode ? 'On' : 'Off'}
                </span>
              </button>
            </div>

            {/* CRT Scanlines Toggle */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-sm font-medium text-slate-100">
                  {t.crtScanlines}
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  {t.scanlinesDesc}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.scanlines}
                onClick={() => update({ scanlines: !settings.scanlines })}
                className={`relative mt-0.5 flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                  settings.scanlines
                    ? 'border-[#22D3EE] bg-[#13324D]'
                    : 'border-[#243963] bg-[#060A14]'
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full transition-transform ${
                    settings.scanlines
                      ? 'translate-x-6 bg-[#22D3EE]'
                      : 'translate-x-1 bg-slate-500'
                  }`}
                />
                <span className="sr-only">
                  {settings.scanlines ? 'On' : 'Off'}
                </span>
              </button>
            </div>
          </section>

          {(monetization.allowExternalLinks || onOpenStore) && (
            <>
              <div className="border-t border-[#182745]" />
              <section className="space-y-3">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  <Heart className="h-3.5 w-3.5 text-[#FF94A8]" />
                  <span>{t.supportGame}</span>
                </h3>
                <p className="text-xs leading-relaxed text-slate-400">
                  {t.supportGameDesc}
                </p>
                <div className="flex flex-col gap-2">
                  {monetization.allowExternalLinks &&
                    (mpConfig?.enabled || mpConfig?.simulationMode) &&
                    onOpenStore && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenStore();
                        }}
                        className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#009EE3] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0088C6] cursor-pointer whitespace-nowrap"
                      >
                        <CreditCard className="h-3.5 w-3.5 shrink-0" />
                        <span>{t.collaborateWithMp}</span>
                      </button>
                    )}
                  {monetization.allowExternalLinks && monetization.supportUrl ? (
                    <a
                      href={monetization.supportUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-[#FF4D6D]/55 bg-[#25131E] px-4 py-2 text-xs font-bold text-[#FF94A8] transition-colors hover:border-[#FF4D6D] hover:text-white whitespace-nowrap"
                    >
                      <Heart className="h-3.5 w-3.5 shrink-0" />
                      <span>{t.supportGame}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  ) : (
                    monetization.allowExternalLinks &&
                    !mpConfig?.enabled &&
                    !mpConfig?.simulationMode && (
                      <p className="text-[11px] text-slate-400">
                        {t.mpNotConfiguredHint}
                      </p>
                    )
                  )}
                  {onOpenStore && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenStore();
                      }}
                      className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-[#34D399]/50 bg-[#0A1F1B] px-4 py-2 text-xs font-bold text-[#A7F3D0] transition-colors hover:border-[#34D399] hover:text-white cursor-pointer whitespace-nowrap"
                    >
                      <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                      <span>{t.store}</span>
                    </button>
                  )}
                  <PWAInstallButton fullWidth />
                </div>
              </section>
            </>
          )}
          <div className="border-t border-[#182745]" />
          <CloudSaveSection
            user={cloudUser}
            authReady={cloudAuthReady}
            syncing={cloudSyncing}
            cloudError={cloudError}
            lastSyncedAt={cloudLastSyncedAt}
            receipts={cloudReceipts}
            onSignIn={onCloudSignIn}
            onSignOut={onCloudSignOut}
            onSyncNow={onCloudSyncNow}
          />
        </div>

        {/* Footer */}
        <div className="flex items-center gap-3 border-t border-[#182745] px-6 py-4">
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_SETTINGS })}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#243963] px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:border-[#22D3EE]/50 hover:text-slate-100 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t.resetDefaults}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] flex-1 rounded-lg bg-[#22D3EE] px-4 py-2 text-sm font-bold text-[#060A14] transition-colors hover:bg-[#67e8f9] cursor-pointer"
          >
            {t.done}
          </button>
        </div>
      </div>
    </div>
  );
}
