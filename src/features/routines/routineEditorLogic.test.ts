import {
  appendExercises,
  createBlockKeyFactory,
  insertBlockAt,
  isRoutineDraftDirty,
  moveBlock,
  removeBlockAt,
  toggleSelection,
  toRoutineDraft,
  validateRoutineDraft,
  type RoutineBlock
} from './routineEditorLogic';

const block = (key: string, exerciseId: number, exerciseName = `Ejercicio ${exerciseId}`): RoutineBlock => ({
  key,
  exerciseId,
  exerciseName
});

const A = block('a', 1);
const B = block('b', 2);
const C = block('c', 3);

describe('moveBlock', () => {
  it('moves a block up and down by index', () => {
    expect(moveBlock([A, B, C], 2, 1).map((b) => b.key)).toEqual(['a', 'c', 'b']);
    expect(moveBlock([A, B, C], 0, 1).map((b) => b.key)).toEqual(['b', 'a', 'c']);
  });

  it('returns the same array for out-of-range or no-op moves', () => {
    const items = [A, B, C];
    expect(moveBlock(items, 0, -1)).toBe(items);
    expect(moveBlock(items, 2, 3)).toBe(items);
    expect(moveBlock(items, 5, 0)).toBe(items);
    expect(moveBlock(items, 1, 1)).toBe(items);
  });
});

describe('removeBlockAt / insertBlockAt', () => {
  it('removes the block at the index and reports it', () => {
    const result = removeBlockAt([A, B, C], 1);
    expect(result.items.map((b) => b.key)).toEqual(['a', 'c']);
    expect(result.removed).toBe(B);
  });

  it('returns the same array and no block for an invalid index', () => {
    const items = [A, B];
    expect(removeBlockAt(items, 4)).toEqual({ items, removed: null });
  });

  it('re-inserts a removed block at its original position (undo)', () => {
    const { items, removed } = removeBlockAt([A, B, C], 1);
    expect(insertBlockAt(items, 1, removed as RoutineBlock).map((b) => b.key)).toEqual(['a', 'b', 'c']);
  });

  it('clamps the insert index to the list end and ignores a block already present', () => {
    expect(insertBlockAt([A], 9, B).map((b) => b.key)).toEqual(['a', 'b']);
    const items = [A, B];
    expect(insertBlockAt(items, 0, B)).toBe(items);
  });
});

describe('appendExercises', () => {
  it('appends one block per exercise in the given order with unique keys', () => {
    const nextKey = createBlockKeyFactory();
    const result = appendExercises(
      [A],
      [
        { id: 7, name: 'Press banca' },
        { id: 7, name: 'Press banca' },
        { id: 3, name: 'Remo' }
      ],
      nextKey
    );
    expect(result.map((b) => [b.exerciseId, b.exerciseName])).toEqual([
      [1, 'Ejercicio 1'],
      [7, 'Press banca'],
      [7, 'Press banca'],
      [3, 'Remo']
    ]);
    expect(new Set(result.map((b) => b.key)).size).toBe(4);
  });
});

describe('createBlockKeyFactory', () => {
  it('never repeats a key', () => {
    const nextKey = createBlockKeyFactory();
    expect(nextKey(1)).not.toBe(nextKey(1));
  });
});

describe('toggleSelection', () => {
  it('adds a missing id at the end and removes a present one, keeping tap order', () => {
    expect(toggleSelection([], 4)).toEqual([4]);
    expect(toggleSelection([4, 2], 9)).toEqual([4, 2, 9]);
    expect(toggleSelection([4, 2, 9], 2)).toEqual([4, 9]);
  });
});

describe('isRoutineDraftDirty', () => {
  const initial = toRoutineDraft('Push A', 'Notas', [A, B]);

  it('is clean when nothing changed or only surrounding whitespace changed', () => {
    expect(isRoutineDraftDirty(initial, toRoutineDraft('Push A', 'Notas', [A, B]))).toBe(false);
    expect(isRoutineDraftDirty(initial, toRoutineDraft(' Push A ', 'Notas  ', [block('x', 1), block('y', 2)]))).toBe(
      false
    );
  });

  it('is dirty when the name, notes, exercises or their order change', () => {
    expect(isRoutineDraftDirty(initial, toRoutineDraft('Push B', 'Notas', [A, B]))).toBe(true);
    expect(isRoutineDraftDirty(initial, toRoutineDraft('Push A', '', [A, B]))).toBe(true);
    expect(isRoutineDraftDirty(initial, toRoutineDraft('Push A', 'Notas', [B, A]))).toBe(true);
    expect(isRoutineDraftDirty(initial, toRoutineDraft('Push A', 'Notas', [A]))).toBe(true);
    expect(isRoutineDraftDirty(initial, toRoutineDraft('Push A', 'Notas', [A, B, C]))).toBe(true);
  });
});

describe('validateRoutineDraft', () => {
  it('requires a name and at least one exercise with the existing copy', () => {
    expect(validateRoutineDraft('  ', [])).toEqual({
      nameError: 'El nombre de la rutina es obligatorio.',
      exercisesError: 'Agregá al menos un ejercicio para poder guardar la rutina.'
    });
  });

  it('returns no errors for a valid draft', () => {
    expect(validateRoutineDraft('Push A', [A])).toEqual({ nameError: null, exercisesError: null });
  });
});
