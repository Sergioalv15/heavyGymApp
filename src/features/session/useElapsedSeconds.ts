import { useEffect, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { elapsedSecondsSince } from '@/src/utils/date';

/** True while the app is in the foreground. */
export const useAppActive = (): boolean => {
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next: AppStateStatus) => {
      setActive(next === 'active');
    });
    return () => subscription.remove();
  }, []);
  return active;
};

/**
 * Seconds elapsed since `startedAt`, ticking once per second only while `visible` and the app is in the
 * foreground. Returns 0 without a start.
 */
export const useElapsedSeconds = (startedAt: string | null | undefined, visible: boolean): number => {
  const appActive = useAppActive();
  const [now, setNow] = useState(() => Date.now());
  const ticking = startedAt != null && visible && appActive;

  useEffect(() => {
    if (!ticking) return;
    // Catch up immediately after becoming visible again, then tick every second.
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [ticking]);

  return startedAt != null ? elapsedSecondsSince(startedAt, now) : 0;
};
