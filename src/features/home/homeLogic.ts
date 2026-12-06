import type { DashboardSummary, TopBestMarkRecord } from '@/src/db/gymRepository';
import { addDays, startOfWeek } from '@/src/utils/date';

/** Sessions completed in the Monday-to-Sunday local week that contains `now`. */
export const countSessionsInWeek = (sessions: readonly { completedAt: string }[], now: Date): number => {
  const start = startOfWeek(now).getTime();
  const end = addDays(startOfWeek(now), 7).getTime();
  let count = 0;
  for (const session of sessions) {
    const time = new Date(session.completedAt).getTime();
    if (!Number.isNaN(time) && time >= start && time < end) {
      count += 1;
    }
  }
  return count;
};

/** Whole number with '.' thousands separators: 12345 → "12.345". */
export const formatCount = (value: number): string => String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Steps figure: "…" while loading, "—" without data. */
export const formatStepsValue = (steps: number | null, isLoading: boolean): string =>
  isLoading ? '…' : steps == null ? '—' : formatCount(steps);

export const formatBestMarkValue = (mark: Pick<TopBestMarkRecord, 'weight'>): string => `${mark.weight} kg`;

const metric = (value: number | null, unit: string): string => (value == null ? `— ${unit}` : `${value} ${unit}`);

/** "8 reps · 2 RIR". */
export const formatBestMarkDetail = (mark: Pick<TopBestMarkRecord, 'reps' | 'rir'>): string =>
  `${metric(mark.reps, 'reps')} · ${metric(mark.rir, 'RIR')}`;

/** Nothing created yet: no exercises, routines, completed or active sessions. */
export const isFreshInstall = (
  summary: Pick<DashboardSummary, 'exercisesCount' | 'routinesCount' | 'completedSessionsCount' | 'activeSessionId'>
): boolean =>
  summary.exercisesCount === 0 &&
  summary.routinesCount === 0 &&
  summary.completedSessionsCount === 0 &&
  summary.activeSessionId == null;

/** "Jueves, 3 de diciembre". */
export const formatTodayLabel = (now: Date): string => {
  const label = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
  return label.charAt(0).toUpperCase() + label.slice(1);
};
