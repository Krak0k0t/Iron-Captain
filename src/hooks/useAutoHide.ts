import { useCallback, useEffect, useRef, useState } from 'react';

export interface UseAutoHideResult {
  isVisible: boolean;
  reveal: () => void;
  holdOpen: () => void;
  releaseHold: () => void;
}

export function useAutoHide(delayMs = 1500, startVisible = true): UseAutoHideResult {
  const [isVisible, setIsVisible] = useState<boolean>(startVisible);
  const timerRef = useRef<number | null>(null);
  const pinnedRef = useRef<boolean>(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const scheduleHide = useCallback(() => {
    clearTimer();
    if (pinnedRef.current) return;
    timerRef.current = window.setTimeout(() => {
      setIsVisible(false);
      timerRef.current = null;
    }, delayMs);
  }, [clearTimer, delayMs]);

  const reveal = useCallback(() => {
    setIsVisible(true);
    scheduleHide();
  }, [scheduleHide]);

  const holdOpen = useCallback(() => {
    pinnedRef.current = true;
    clearTimer();
    setIsVisible(true);
  }, [clearTimer]);

  const releaseHold = useCallback(() => {
    pinnedRef.current = false;
    scheduleHide();
  }, [scheduleHide]);

  useEffect(() => {
    if (startVisible) {
      scheduleHide();
    }
    return () => clearTimer();
  }, [clearTimer, scheduleHide, startVisible]);

  return { isVisible, reveal, holdOpen, releaseHold };
}
