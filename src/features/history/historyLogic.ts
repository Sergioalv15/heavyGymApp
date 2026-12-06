import type { CompletedSessionSummaryRecord, WorkoutSetRecord } from '@/src/db/gymRepository';
import { addDays, startOfWeek, toLocalDateKey } from '@/src/utils/date';
import { getSpainNationalHoliday } from '@/src/utils/spainHolidays';

export const FORTNIGHT_DAYS = 14;

type Completed = Pick<CompletedSessionSummaryRecord, 'completedAt'>;

/** One day of the two-week calendar grid. */
export type FortnightCell = {
  dateKey: string;
  dayNumber: number;
  sessionCount: number;
  isToday: boolean;
  holiday: string | null;
};

export type MonthSection<T> = { key: string; title: string; data: T[] };

const capitalize = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

const dateKeyOf = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/**
 * First Monday of the fortnight that shows `anchor` in its second week, so the anchor's week and the one before
 * it are visible together (today + last week, or a session + the week leading to it).
 */
export const fortnightStartFor = (anchor: Date): Date => addDays(startOfWeek(anchor), -7);

/** The fortnight `count` steps before (negative) or after (positive) `start`. */
export const shiftFortnight = (start: Date, count: number): Date => addDays(start, count * FORTNIGHT_DAYS);

/** True when `date` falls on one of the 14 local days starting at `start`. */
export const isInFortnight = (start: Date, date: Date): boolean => {
  const time = date.getTime();
  return !Number.isNaN(time) && time >= start.getTime() && time < addDays(start, FORTNIGHT_DAYS).getTime();
};

export const fortnightHasSessions = (start: Date, sessions: readonly Completed[]): boolean =>
  sessions.some((session) => isInFortnight(start, new Date(session.completedAt)));

/** Newest completion among `sessions` (the list is not assumed to be sorted). */
const latestCompletion = (sessions: readonly Completed[]): Date | null => {
  let latest: Date | null = null;
  for (const session of sessions) {
    const date = new Date(session.completedAt);
    if (!Number.isNaN(date.getTime()) && (latest == null || date > latest)) {
      latest = date;
    }
  }
  return latest;
};

type ResolveFortnightInput = {
  /** Fortnight currently shown, or null before the first load. */
  current: Date | null;
  /** Sessions the current fortnight was showing. */
  previousSessions: readonly Completed[];
  /** Sessions just loaded. */
  nextSessions: readonly Completed[];
  today: Date;
};

/**
 * Which fortnight to show after (re)loading the history. The user's navigation survives refocus: only the first
 * load, or a fortnight that had sessions and no longer has any, re-anchors to the latest session (or today).
 * Returns `current` itself when it is kept, so a state setter can bail out.
 */
export const resolveFortnightStart = ({
  current,
  previousSessions,
  nextSessions,
  today
}: ResolveFortnightInput): Date => {
  const anchored = () => fortnightStartFor(latestCompletion(nextSessions) ?? today);
  if (current == null) {
    return anchored();
  }
  const lostItsData = fortnightHasSessions(current, previousSessions) && !fortnightHasSessions(current, nextSessions);
  return lostItsData ? anchored() : current;
};

/** Completed sessions by local date key; each day ordered oldest first. */
export const groupSessionsByDay = <T extends Completed>(sessions: readonly T[]): Map<string, T[]> => {
  const map = new Map<string, T[]>();
  for (const session of sessions) {
    const key = toLocalDateKey(session.completedAt);
    const list = map.get(key);
    if (list == null) {
      map.set(key, [session]);
    } else {
      list.push(session);
    }
  }
  for (const list of map.values()) {
    list.sort((a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime());
  }
  return map;
};

/** The 14 cells of the fortnight starting at `start`. */
export const buildFortnightCells = (
  start: Date,
  sessionsByDay: ReadonlyMap<string, readonly unknown[]>,
  todayKey: string
): FortnightCell[] =>
  Array.from({ length: FORTNIGHT_DAYS }, (_, index) => {
    const date = addDays(start, index);
    const dateKey = dateKeyOf(date);
    return {
      dateKey,
      dayNumber: date.getDate(),
      sessionCount: sessionsByDay.get(dateKey)?.length ?? 0,
      isToday: dateKey === todayKey,
      holiday: getSpainNationalHoliday(date)
    };
  });

/** Sessions (already newest first) split into month sections titled "Diciembre de 2026". */
export const groupSessionsByMonth = <T extends Completed>(sessions: readonly T[]): MonthSection<T>[] => {
  const sections: MonthSection<T>[] = [];
  const monthFormat = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' });
  for (const session of sessions) {
    const date = new Date(session.completedAt);
    if (Number.isNaN(date.getTime())) {
      continue;
    }
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    const last = sections.at(-1);
    if (last != null && last.key === key) {
      last.data.push(session);
    } else {
      sections.push({ key, title: capitalize(monthFormat.format(date)), data: [session] });
    }
  }
  return sections;
};

/** "23 nov — 6 dic". */
export const formatFortnightTitle = (start: Date): string => {
  const format = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });
  const strip = (value: string) => value.replace(/\./g, '');
  return `${strip(format.format(start))} — ${strip(format.format(addDays(start, FORTNIGHT_DAYS - 1)))}`;
};

export const formatSessionCount = (count: number): string => `${count} entrenamiento${count === 1 ? '' : 's'}`;

const metric = (value: number | null, suffix: string): string => (value == null ? `— ${suffix}` : `${value} ${suffix}`);

/** "80 kg · 8 reps · 2 RIR" with dashes for missing values. */
export const formatSetLine = (set: Pick<WorkoutSetRecord, 'weight' | 'reps' | 'rir'>): string =>
  `${metric(set.weight, 'kg')} · ${metric(set.reps, 'reps')} · ${metric(set.rir, 'RIR')}`;

/** Session row meta: "jue 3 dic · 18:30". */
export const formatSessionRowDate = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return 'Fecha no disponible';
  }
  const day = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })
    .format(date)
    .replace(/[.,]/g, '');
  const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  return `${day} · ${time}`;
};

/** Local date key for today. */
export const todayDateKey = (now: Date = new Date()): string => dateKeyOf(now);
