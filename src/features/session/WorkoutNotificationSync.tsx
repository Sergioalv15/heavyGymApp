import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useMemo } from 'react';
import { AppState } from 'react-native';

import { WorkoutNotification } from '@/modules/workout-notification';
import { createGymRepository } from '@/src/db/gymRepository';

import { subscribeActiveSessionChanged } from './useActiveSession';
import { syncWorkoutNotification } from './workoutNotification';

/**
 * Keeps the ongoing workout notification (Android) in step with the database: on launch, when the app returns to the
 * foreground (Android 14 lets the user swipe it away) and on every notifyActiveSessionChanged(). Renders nothing.
 */
export const WorkoutNotificationSync = (): null => {
  const db = useSQLiteContext();
  const repository = useMemo(() => createGymRepository(db), [db]);

  const sync = useCallback(async () => {
    if (WorkoutNotification == null) return;
    try {
      const session = await repository.getActiveSessionSummary();
      const progress = session == null ? null : await repository.getSessionSetProgress(session.id);
      syncWorkoutNotification(WorkoutNotification, session, progress);
    } catch {
      // Informative only: a failed read leaves the last notification until the next change or foreground.
    }
  }, [repository]);

  useEffect(() => {
    void sync();
    const unsubscribe = subscribeActiveSessionChanged(() => void sync());
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') void sync();
    });
    return () => {
      unsubscribe();
      subscription.remove();
    };
  }, [sync]);

  return null;
};
