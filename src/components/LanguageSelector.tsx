import { useEffect, useRef, useState } from 'react';
import { Check, Globe } from 'lucide-react';
import { LOCALE_OPTIONS } from '../game/i18n';
import { useI18n } from '../game/i18nContext';

interface LanguageSelectorProps {
  compact?: boolean;
}

export function LanguageSelector({ compact = false }: LanguageSelectorProps) {
  const { locale, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const current =
    LOCALE_OPTIONS.find((opt) => opt.id === locale) ?? LOCALE_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t.chooseLanguage}: ${current.label}`}
        title={t.language}
        className={`flex items-center justify-center gap-1.5 rounded-lg border border-[#1E3156] bg-[#0B1221]/90 font-semibold text-slate-200 transition-colors hover:border-[#22D3EE]/60 hover:text-slate-50 cursor-pointer ${
          compact ? 'h-9 sm:h-10 px-2.5 text-xs' : 'h-11 px-3 text-xs sm:text-sm'
        }`}
      >
        <Globe className={compact ? 'h-3.5 w-3.5 text-[#22D3EE]' : 'h-4 w-4 text-[#22D3EE]'} />
        <span className="font-mono-nums">{current.code}</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t.chooseLanguage}
          className="absolute right-0 top-[calc(100%+6px)] z-50 min-w-[152px] overflow-hidden rounded-xl border border-[#243963] bg-[#0B1221] p-1 shadow-2xl"
        >
          {LOCALE_OPTIONS.map((opt) => {
            const active = opt.id === locale;
            return (
              <button
                key={opt.id}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setLocale(opt.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#13203A] text-[#8CF0FF]'
                    : 'text-slate-300 hover:bg-[#111C33] hover:text-slate-50'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="font-mono-nums text-[11px] text-slate-400">
                    {opt.code}
                  </span>
                  <span>{opt.label}</span>
                </span>
                {active && <Check className="h-3.5 w-3.5 text-[#22D3EE]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
