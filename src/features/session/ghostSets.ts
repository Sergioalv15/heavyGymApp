/** Weight, reps and RIR of one set as stored (any may be missing). */
export type SetMark = { weight: number | null; reps: number | null; rir: number | null };

/** What a session exercise's past looks like, read by repository.getExerciseHistoryForSession. */
export type ExerciseHistory = {
  /** Finish time of the last completed session with this exercise (any routine); null when never done. */
  lastCompletedAt: string | null;
  /** That session's sets for the exercise, in order. */
  lastSets: SetMark[];
  /** Heaviest set ever logged for the exercise in a completed session. */
  best: SetMark | null;
};

/** An informative "ghost" row: what to beat at that position. Never stored, never counted. */
export type GhostSet = SetMark & { setIndex: number; source: 'last' | 'best' };

const isIncomplete = (mark: SetMark): boolean => mark.weight == null || mark.reps == null;

/**
 * Set N of the last session at position N; a set missing weight or reps takes the best mark instead.
 * No sets last time but a best mark exists → one ghost with it. No history → no ghosts.
 */
export const buildGhostSets = (history: ExerciseHistory): GhostSet[] => {
  const { lastSets, best } = history;
  if (lastSets.length === 0) {
    return best == null ? [] : [{ setIndex: 1, ...best, source: 'best' }];
  }
  return lastSets.map((mark, index) =>
    isIncomplete(mark) && best != null
      ? { setIndex: index + 1, ...best, source: 'best' }
      : { setIndex: index + 1, ...mark, source: 'last' }
  );
};

/** A ghost disappears once its position holds a real set. */
export const visibleGhostSets = (ghosts: readonly GhostSet[], realSetCount: number): GhostSet[] =>
  ghosts.filter((ghost) => ghost.setIndex > realSetCount);

/** "28 nov" in local time. */
export const formatGhostDate = (iso: string): string =>
  new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' }).format(new Date(iso)).replace('.', '');

/** Caption above the table: where the ghosts come from. */
export const ghostSourceLabel = (history: ExerciseHistory, ghosts: readonly GhostSet[]): string =>
  history.lastCompletedAt != null && ghosts.some((ghost) => ghost.source === 'last')
    ? `Última sesión · ${formatGhostDate(history.lastCompletedAt)}`
    : 'Mejor marca';
