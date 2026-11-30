import { useEffect, useRef, useState } from 'react';
import { computeIsMobileDevice } from '../game/rules';

export type DeviceType = 'mobile' | 'desktop';

function readHasTouch(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    Boolean(window.matchMedia?.('(pointer: coarse)').matches)
  );
}

export function detectDeviceType(lastInput: 'touch' | 'mouse_kb' | null = null): DeviceType {
  if (typeof window === 'undefined') return 'desktop';
  return computeIsMobileDevice(
    window.innerWidth,
    readHasTouch(),
    window.innerHeight,
    lastInput,
  )
    ? 'mobile'
    : 'desktop';
}

export const useDeviceType = (): DeviceType => {
  const lastInputRef = useRef<'touch' | 'mouse_kb' | null>(null);
  const [device, setDevice] = useState<DeviceType>(() => detectDeviceType(null));

  useEffect(() => {
    const checkDevice = () => {
      const next = detectDeviceType(lastInputRef.current);
      setDevice((prev) => (prev === next ? prev : next));
    };

    const onTouchStart = () => {
      lastInputRef.current = 'touch';
      checkDevice();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        lastInputRef.current = 'touch';
      } else if (e.pointerType === 'mouse') {
        lastInputRef.current = 'mouse_kb';
      }
      checkDevice();
    };

    const onKeyDown = () => {
      lastInputRef.current = 'mouse_kb';
      checkDevice();
    };

    const mqCoarse = window.matchMedia?.('(pointer: coarse)');
    checkDevice();

    window.addEventListener('resize', checkDevice);
    window.addEventListener('orientationchange', checkDevice);
    window.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true, capture: true });
    window.addEventListener('keydown', onKeyDown, { passive: true, capture: true });
    mqCoarse?.addEventListener?.('change', checkDevice);

    return () => {
      window.removeEventListener('resize', checkDevice);
      window.removeEventListener('orientationchange', checkDevice);
      window.removeEventListener('touchstart', onTouchStart, true);
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
      mqCoarse?.removeEventListener?.('change', checkDevice);
    };
  }, []);

  return device;
};
