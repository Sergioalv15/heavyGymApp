import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { createGymRepository, type ActiveSessionSummaryRecord } from '@/src/db/gymRepository';

/** The fields the session bar needs from the running workout. */
export type ActiveSessionSummary = ActiveSessionSummaryRecord;

const sameSession = (a: ActiveSessionSummary | null, b: ActiveSessionSummary | null): boolean =>
  a === b ||
  (a != null && b != null && a.id === b.id && a.routineName === b.routineName && a.startedAt === b.startedAt);

const changeListeners = new Set<() => void>();

/** Call after starting, finishing or discarding a session outside a navigation change, so every bar re-reads it. */
export const notifyActiveSessionChanged = (): void => {
  for (const listener of changeListeners) listener();
};

/** For listeners outside a screen (no navigation focus), e.g. the workout notification. Returns the unsubscribe. */
export const subscribeActiveSessionChanged = (listener: () => void): (() => void) => {
  changeListeners.add(listener);
  return () => {
    changeListeners.delete(listener);
  };
};

/**
 * The running workout session (or null), read through repository.getActiveSessionSummary (one query, no sets).
 * Refreshes when the hosting navigator gains focus, when `refreshKey` changes (e.g. the focused tab) and when the
 * app returns to the foreground, and on notifyActiveSessionChanged(). A failed read keeps the last known value.
 */
export const useActiveSession = (
  refreshKey?: unknown
): { session: ActiveSessionSummary | null; refresh: () => Promise<void> } => {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);
  const [session, setSession] = useState<ActiveSessionSummary | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    try {
      const next = await repository.getActiveSessionSummary();
      if (!mounted.current) return;
      setSession((previous) => (sameSession(previous, next) ? previous : next));
    } catch {
      // Keep the last known session; the next focus or foreground retries.
    }
  }, [repository]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh])
  );

  useEffect(() => {
    void refresh();
  }, [refresh, refreshKey]);

  useEffect(() => {
    const listener = (): void => void refresh();
    changeListeners.add(listener);
    return () => {
      changeListeners.delete(listener);
    };
  }, [refresh]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next: AppStateStatus) => {
      if (next === 'active') void refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  return { session, refresh };
};
