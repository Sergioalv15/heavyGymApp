/** Pure state helpers for the routine editor (app/routines/[routineId].tsx). */

/** One exercise block of a routine; `key` is stable across reorders (the same exercise may repeat). */
export type RoutineBlock = {
  key: string;
  exerciseId: number;
  exerciseName: string;
};

export type RoutineDraft = {
  name: string;
  notes: string;
  exerciseIds: readonly number[];
};

export type RoutineValidation = {
  nameError: string | null;
  exercisesError: string | null;
};

/** Returns a key generator; keys are unique for the factory's lifetime. */
export const createBlockKeyFactory = (): ((exerciseId: number) => string) => {
  let counter = 0;
  return (exerciseId) => {
    counter += 1;
    return `${exerciseId}-${counter}`;
  };
};

/** Moves the block at `fromIndex` to `toIndex`; returns the same array when the move is invalid or a no-op. */
export const moveBlock = <T>(items: readonly T[], fromIndex: number, toIndex: number): T[] => {
  const inRange = (index: number) => index >= 0 && index < items.length;
  if (!inRange(fromIndex) || !inRange(toIndex) || fromIndex === toIndex) {
    return items as T[];
  }
  const copy = [...items];
  const [item] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, item as T);
  return copy;
};

/** Removes the block at `index`, reporting the removed block (for undo). */
export const removeBlockAt = (
  items: readonly RoutineBlock[],
  index: number
): { items: RoutineBlock[]; removed: RoutineBlock | null } => {
  const removed = items[index];
  if (removed == null) {
    return { items: items as RoutineBlock[], removed: null };
  }
  return { items: items.filter((_, current) => current !== index), removed };
};

/** Inserts `block` at `index` (clamped to the end); a block whose key is already present is ignored. */
export const insertBlockAt = (items: readonly RoutineBlock[], index: number, block: RoutineBlock): RoutineBlock[] => {
  if (items.some((item) => item.key === block.key)) {
    return items as RoutineBlock[];
  }
  const copy = [...items];
  copy.splice(Math.max(0, Math.min(index, copy.length)), 0, block);
  return copy;
};

/** Appends one block per exercise, in the given order. */
export const appendExercises = (
  items: readonly RoutineBlock[],
  exercises: readonly { id: number; name: string }[],
  nextKey: (exerciseId: number) => string
): RoutineBlock[] => [
  ...items,
  ...exercises.map((exercise) => ({ key: nextKey(exercise.id), exerciseId: exercise.id, exerciseName: exercise.name }))
];

/** Adds a missing id at the end or removes a present one (multi-select keeps tap order). */
export const toggleSelection = (selected: readonly number[], id: number): number[] =>
  selected.includes(id) ? selected.filter((current) => current !== id) : [...selected, id];

export const toRoutineDraft = (name: string, notes: string, blocks: readonly RoutineBlock[]): RoutineDraft => ({
  name,
  notes,
  exerciseIds: blocks.map((block) => block.exerciseId)
});

/** True when the draft would save something different (surrounding whitespace is ignored, order matters). */
export const isRoutineDraftDirty = (initial: RoutineDraft, current: RoutineDraft): boolean =>
  initial.name.trim() !== current.name.trim() ||
  initial.notes.trim() !== current.notes.trim() ||
  initial.exerciseIds.length !== current.exerciseIds.length ||
  initial.exerciseIds.some((id, index) => current.exerciseIds[index] !== id);

export const validateRoutineDraft = (name: string, blocks: readonly RoutineBlock[]): RoutineValidation => ({
  nameError: name.trim().length === 0 ? 'El nombre de la rutina es obligatorio.' : null,
  exercisesError: blocks.length === 0 ? 'Agregá al menos un ejercicio para poder guardar la rutina.' : null
});
