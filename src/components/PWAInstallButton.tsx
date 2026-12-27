import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { useI18n } from '../game/i18nContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  fullWidth?: boolean;
}

export function PWAInstallButton({
  compact = false,
  fullWidth = false,
}: PWAInstallButtonProps) {
  const { t } = useI18n();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#22D3EE]/60 bg-[#0B2235]/90 px-4 py-2 text-xs font-bold text-[#8CF0FF] transition-colors hover:border-[#22D3EE] hover:text-white cursor-pointer whitespace-nowrap shrink-0 ${
          fullWidth ? 'w-full' : ''
        } ${compact ? 'px-3 py-1.5 min-h-[38px]' : ''}`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{t.installApp}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#22D3EE]/60 bg-[#0B2235]/90 px-4 py-2 text-xs font-bold text-[#8CF0FF] transition-colors hover:border-[#22D3EE] hover:text-white cursor-pointer whitespace-nowrap shrink-0 ${
            fullWidth ? 'w-full' : ''
          } ${compact ? 'px-3 py-1.5 min-h-[38px]' : ''}`}
        >
          <Share className="h-4 w-4 shrink-0" />
          <span>{t.installOnIOS}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#060A14]/85 p-4"
            role="dialog"
            aria-modal="true"
            aria-label={t.iosGuideTitle}
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-xl border border-[#1E3156] bg-[#0B1221] p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-2xl font-bold tracking-wide text-slate-50">
                  {t.iosGuideTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#1E3156] text-slate-300 hover:border-[#22D3EE]/60 hover:text-white cursor-pointer"
                  aria-label={t.close}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-slate-300">
                <li>1. {t.iosGuideStep1}</li>
                <li>2. {t.iosGuideStep2}</li>
                <li>3. {t.iosGuideStep3}</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[42px] w-full rounded-lg bg-[#22D3EE] px-4 py-2 text-sm font-bold text-[#060A14] transition-colors hover:bg-[#67e8f9] cursor-pointer"
              >
                {t.done}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
