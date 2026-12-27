import { useEffect, useState } from 'react';

export interface DeviceMode {
  isTouchDevice: boolean;
  isPortrait: boolean;
}

function detectTouch(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const noHover = window.matchMedia?.('(hover: none)').matches ?? false;
  const touchPoints =
    typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
  return coarse || (noHover && touchPoints);
}

function detectPortrait(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerHeight > window.innerWidth;
}

export function useDeviceMode(): DeviceMode {
  const [mode, setMode] = useState<DeviceMode>(() => ({
    isTouchDevice: detectTouch(),
    isPortrait: detectPortrait(),
  }));

  useEffect(() => {
    const update = () => {
      const nextTouch = detectTouch();
      const nextPortrait = detectPortrait();
      setMode((prev) =>
        prev.isTouchDevice === nextTouch && prev.isPortrait === nextPortrait
          ? prev
          : { isTouchDevice: nextTouch, isPortrait: nextPortrait },
      );
    };

    const coarseMq = window.matchMedia?.('(pointer: coarse)');
    const hoverMq = window.matchMedia?.('(hover: none)');
    coarseMq?.addEventListener?.('change', update);
    hoverMq?.addEventListener?.('change', update);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);

    return () => {
      coarseMq?.removeEventListener?.('change', update);
      hoverMq?.removeEventListener?.('change', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return mode;
}
