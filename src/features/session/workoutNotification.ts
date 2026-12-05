import type { ActiveSessionSummaryRecord } from '@/src/db/gymRepository';

/** Native side (modules/workout-notification, Android only). Null where the module does not exist. */
export type WorkoutNotificationNative = {
  show: (sessionId: number, title: string, body: string, startedAtMs: number) => void;
  hide: () => void;
};

export type SetProgress = { done: number; total: number };

export type WorkoutNotificationContent = {
  sessionId: number;
  title: string;
  body: string;
  /** The notification chronometer counts up from here (Android does the ticking). */
  startedAtMs: number;
};

export const buildWorkoutNotification = (
  session: ActiveSessionSummaryRecord,
  progress: SetProgress | null
): WorkoutNotificationContent => {
  const total = progress?.total ?? 0;
  return {
    sessionId: session.id,
    title: session.routineName ?? 'Sesión sin rutina',
    body: total === 0 ? 'Sin series todavía' : `${progress?.done ?? 0} de ${total} ${total === 1 ? 'serie' : 'series'}`,
    startedAtMs: Date.parse(session.startedAt)
  };
};

/** Mirrors the active session in the ongoing notification: shown (or updated) while one runs, removed otherwise. */
export const syncWorkoutNotification = (
  native: WorkoutNotificationNative | null,
  session: ActiveSessionSummaryRecord | null,
  progress: SetProgress | null
): void => {
  if (native == null) return;
  if (session == null) {
    native.hide();
    return;
  }
  const content = buildWorkoutNotification(session, progress);
  native.show(content.sessionId, content.title, content.body, content.startedAtMs);
};
