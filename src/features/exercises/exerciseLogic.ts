/** Pure helpers for the exercise library, browser, editor and the routine "Añadir ejercicios" sheet. */
import type { MuscleGroupValue } from '@/src/constants/muscleGroups';

export type GroupFilter = MuscleGroupValue | 'all';
export type ReturnTo = 'tab' | 'browser';

export type ExerciseDraft = {
  name: string;
  notes: string;
  muscleGroup: MuscleGroupValue | null;
};

export type ExerciseValidation = {
  nameError: string | null;
  muscleGroupError: string | null;
};

/** Case- and accent-insensitive search key. */
export const searchKey = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/** Filters by muscle group and accent-insensitive name match; returns the input array when nothing filters. */
export const filterExercises = <T extends { name: string; muscleGroup: string | null }>(
  exercises: readonly T[],
  query: string,
  group: GroupFilter
): T[] => {
  const needle = searchKey(query);
  if (needle.length === 0 && group === 'all') {
    return exercises as T[];
  }
  return exercises.filter(
    (exercise) =>
      (group === 'all' || exercise.muscleGroup === group) &&
      (needle.length === 0 || searchKey(exercise.name).includes(needle))
  );
};

export const hasActiveFilters = (query: string, group: GroupFilter): boolean =>
  query.trim().length > 0 || group !== 'all';

/** True when saving would change the exercise (surrounding whitespace is ignored). */
export const isExerciseDraftDirty = (initial: ExerciseDraft, current: ExerciseDraft): boolean =>
  initial.name.trim() !== current.name.trim() ||
  initial.notes.trim() !== current.notes.trim() ||
  initial.muscleGroup !== current.muscleGroup;

export const validateExerciseDraft = (draft: ExerciseDraft): ExerciseValidation => ({
  nameError: draft.name.trim().length === 0 ? 'El nombre es obligatorio.' : null,
  muscleGroupError: draft.muscleGroup == null ? 'El grupo muscular principal es obligatorio.' : null
});

export const resolveReturnTo = (value: string | string[] | undefined): ReturnTo =>
  value === 'browser' ? 'browser' : 'tab';

export const resolveExerciseBackPath = (returnTo: ReturnTo): '/(tabs)/exercises' | '/exercises/browser?returnTo=tab' =>
  returnTo === 'browser' ? '/exercises/browser?returnTo=tab' : '/(tabs)/exercises';
