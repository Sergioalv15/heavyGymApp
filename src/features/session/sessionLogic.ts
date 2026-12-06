/**
 * Pure workout-session logic for the session logger: draft parsing/validation, completion state, immutable record
 * updates (optimistic UI + revert) and the finish summary. No React, no database.
 */
import type { SessionExerciseRecord, WorkoutSessionRecord, WorkoutSetRecord } from '@/src/db/gymRepository';

/** Raw text of a set row's inputs. */
export type SetDraft = {
  weight: string;
  reps: string;
  rir: string;
};

export type SetValues = {
  weight: number | null;
  reps: number | null;
  rir: number | null;
};

export type ParsedSetDraft = { ok: true; values: SetValues } | { ok: false; message: string };

export type SessionSummary = {
  totalSets: number;
  completedSets: number;
  /** Σ weight × reps over completed sets that have both. */
  volumeKg: number;
};

const normalizeNumberInput = (value: string): string => value.replace(',', '.').trim();

const parseOptionalDecimal = (value: string): number | null | 'invalid' => {
  const normalized = normalizeNumberInput(value);
  if (normalized.length === 0) {
    return null;
  }
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    return 'invalid';
  }
  return parsed;
};

const parseOptionalInteger = (value: string): number | null | 'invalid' => {
  const normalized = normalizeNumberInput(value);
  if (normalized.length === 0) {
    return null;
  }
  const parsed = Number(normalized);
  if (!Number.isInteger(parsed)) {
    return 'invalid';
  }
  return parsed;
};

/** Input text for a stored set (null → empty field). */
export const draftFromSet = (set: Pick<WorkoutSetRecord, 'weight' | 'reps' | 'rir'>): SetDraft => ({
  weight: set.weight?.toString() ?? '',
  reps: set.reps?.toString() ?? '',
  rir: set.rir?.toString() ?? ''
});

/** Validates a draft with the screen's existing rules and copy (weight → reps → RIR). */
export const parseSetDraft = (draft: SetDraft): ParsedSetDraft => {
  const weight = parseOptionalDecimal(draft.weight);
  if (weight === 'invalid') {
    return { ok: false, message: 'El peso debe ser un número válido.' };
  }
  const reps = parseOptionalInteger(draft.reps);
  if (reps === 'invalid') {
    return { ok: false, message: 'Las repeticiones deben ser un número entero.' };
  }
  const rir = parseOptionalDecimal(draft.rir);
  if (rir === 'invalid') {
    return { ok: false, message: 'El RIR debe ser un número válido.' };
  }
  return { ok: true, values: { weight, reps, rir } };
};

/** True when saving the draft would change the stored set (an invalid draft counts as a change). */
export const isDraftDirty = (draft: SetDraft, set: SetValues): boolean => {
  const parsed = parseSetDraft(draft);
  if (!parsed.ok) {
    return true;
  }
  const { weight, reps, rir } = parsed.values;
  return weight !== set.weight || reps !== set.reps || rir !== set.rir;
};

/**
 * A set counts as completed once it was saved from the logger: the repository moves `updated_at` on every
 * updateSet (creation writes created_at = updated_at), and `completed_at` is honoured if it is ever set.
 */
export const isSetCompleted = (set: Pick<WorkoutSetRecord, 'completedAt' | 'createdAt' | 'updatedAt'>): boolean =>
  set.completedAt != null || set.updatedAt !== set.createdAt;

const mapSets = (
  session: WorkoutSessionRecord,
  setId: number,
  update: (sets: WorkoutSetRecord[], index: number) => WorkoutSetRecord[]
): WorkoutSessionRecord => {
  let changed = false;
  const exercises = session.exercises.map((exercise) => {
    const index = exercise.sets.findIndex((set) => set.id === setId);
    if (index === -1) {
      return exercise;
    }
    changed = true;
    return { ...exercise, sets: update(exercise.sets, index) };
  });
  return changed ? { ...session, exercises } : session;
};

/** New session with the set's values (and updatedAt) replaced; untouched exercises/sets keep their identity. */
export const withSetValues = (
  session: WorkoutSessionRecord,
  setId: number,
  values: SetValues,
  updatedAt: string
): WorkoutSessionRecord =>
  mapSets(session, setId, (sets, index) =>
    sets.map((set, i) => (i === index ? { ...set, ...values, updatedAt } : set))
  );

/** New session with a set record put back as it was (optimistic revert). */
export const replaceSetRecord = (session: WorkoutSessionRecord, record: WorkoutSetRecord): WorkoutSessionRecord =>
  mapSets(session, record.id, (sets, index) => sets.map((set, i) => (i === index ? record : set)));

/** New session without the set; the exercise's remaining sets are renumbered 1…n like repository.deleteSet. */
export const removeSetAndReindex = (session: WorkoutSessionRecord, setId: number): WorkoutSessionRecord =>
  mapSets(session, setId, (sets, index) =>
    sets.filter((_, i) => i !== index).map((set, i) => (set.setIndex === i + 1 ? set : { ...set, setIndex: i + 1 }))
  );

const sameSet = (a: WorkoutSetRecord, b: WorkoutSetRecord): boolean =>
  a.id === b.id &&
  a.setIndex === b.setIndex &&
  a.weight === b.weight &&
  a.reps === b.reps &&
  a.rir === b.rir &&
  a.completedAt === b.completedAt &&
  a.createdAt === b.createdAt &&
  a.updatedAt === b.updatedAt;

const mergeExercise = (prev: SessionExerciseRecord | undefined, next: SessionExerciseRecord): SessionExerciseRecord => {
  if (prev == null || prev.id !== next.id) {
    return next;
  }
  const prevSets = new Map(prev.sets.map((set) => [set.id, set]));
  let reused = 0;
  const sets = next.sets.map((set) => {
    const old = prevSets.get(set.id);
    if (old != null && sameSet(old, set)) {
      reused += 1;
      return old;
    }
    return set;
  });
  const unchanged =
    reused === sets.length &&
    sets.length === prev.sets.length &&
    sets.every((set, i) => set === prev.sets[i]) &&
    prev.exerciseNameSnapshot === next.exerciseNameSnapshot &&
    prev.position === next.position &&
    prev.exerciseId === next.exerciseId;
  return unchanged ? prev : { ...next, sets };
};

/**
 * Structural sharing for a reloaded session: unchanged exercises and sets keep their previous object identity so
 * memoized rows skip re-rendering. Returns `prev` itself when nothing changed.
 */
export const mergeSessionRecords = (
  prev: WorkoutSessionRecord | null,
  next: WorkoutSessionRecord
): WorkoutSessionRecord => {
  if (prev == null || prev.id !== next.id) {
    return next;
  }
  const prevExercises = new Map(prev.exercises.map((exercise) => [exercise.id, exercise]));
  const exercises = next.exercises.map((exercise) => mergeExercise(prevExercises.get(exercise.id), exercise));
  const sameExercises =
    exercises.length === prev.exercises.length && exercises.every((exercise, i) => exercise === prev.exercises[i]);
  const sameFields =
    prev.status === next.status &&
    prev.routineId === next.routineId &&
    prev.routineNameSnapshot === next.routineNameSnapshot &&
    prev.startedAt === next.startedAt &&
    prev.completedAt === next.completedAt &&
    prev.createdAt === next.createdAt &&
    prev.updatedAt === next.updatedAt;
  if (sameExercises && sameFields) {
    return prev;
  }
  return { ...next, exercises };
};

/** Sets done and volume, from completed sets only (nothing is estimated). */
export const summarizeSession = (session: Pick<WorkoutSessionRecord, 'exercises'>): SessionSummary => {
  let totalSets = 0;
  let completedSets = 0;
  let volumeKg = 0;
  for (const exercise of session.exercises) {
    for (const set of exercise.sets) {
      totalSets += 1;
      if (!isSetCompleted(set)) {
        continue;
      }
      completedSets += 1;
      if (set.weight != null && set.reps != null) {
        volumeKg += set.weight * set.reps;
      }
    }
  }
  return { totalSets, completedSets, volumeKg };
};

/** Whole kilograms with '.' thousands separators: 4320.4 → "4.320 kg". */
export const formatVolumeKg = (volumeKg: number): string => {
  const rounded = Math.round(Math.max(0, volumeKg));
  return `${String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} kg`;
};

/** Toast copy after finishing: "Entrenamiento finalizado · 8 series · 4.320 kg". */
export const formatFinishSummary = (summary: SessionSummary): string => {
  const parts = ['Entrenamiento finalizado'];
  if (summary.completedSets > 0) {
    parts.push(`${summary.completedSets} ${summary.completedSets === 1 ? 'serie' : 'series'}`);
    if (summary.volumeKg > 0) {
      parts.push(formatVolumeKg(summary.volumeKg));
    }
  }
  return parts.join(' · ');
};

/**
 * True while any part of a list header of height `headerBottom` is on screen at scroll `offset`. Runs on the UI
 * thread (scroll reaction), hence the worklet directive. An unmeasured header (Infinity) counts as visible.
 */
export const isHeaderInView = (offset: number, headerBottom: number): boolean => {
  'worklet';
  return offset < headerBottom;
};

export type DirtyDraftUpdate = { setId: number; values: SetValues };

/**
 * Typed but unconfirmed (no ✓) row edits that would change a stored set, parsed for saving. Drafts of sets no
 * longer in the session are ignored; the first invalid draft fails the whole batch so nothing half-saves.
 */
export const collectDirtyDrafts = (
  session: Pick<WorkoutSessionRecord, 'exercises'>,
  drafts: ReadonlyMap<number, SetDraft>
): { ok: true; updates: DirtyDraftUpdate[] } | { ok: false; message: string } => {
  const updates: DirtyDraftUpdate[] = [];
  for (const exercise of session.exercises) {
    for (const set of exercise.sets) {
      const draft = drafts.get(set.id);
      if (draft == null || !isDraftDirty(draft, set)) continue;
      const parsed = parseSetDraft(draft);
      if (!parsed.ok) return { ok: false, message: parsed.message };
      updates.push({ setId: set.id, values: parsed.values });
    }
  }
  return { ok: true, updates };
};
