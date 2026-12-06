import {
  filterExercises,
  hasActiveFilters,
  isExerciseDraftDirty,
  resolveExerciseBackPath,
  resolveReturnTo,
  searchKey,
  validateExerciseDraft
} from './exerciseLogic';

const ex = (id: number, name: string, muscleGroup: string | null) => ({ id, name, muscleGroup });

describe('searchKey', () => {
  it('lowercases, trims and strips accents', () => {
    expect(searchKey('  Press Bíceps Ñ ')).toBe('press biceps n');
  });
});

describe('filterExercises', () => {
  const items = [ex(1, 'Press banca', 'pecho'), ex(2, 'Curl bíceps', 'biceps'), ex(3, 'Remo', 'espalda')];

  it('returns everything with no query and group "all"', () => {
    expect(filterExercises(items, '', 'all')).toBe(items);
  });

  it('matches accent- and case-insensitively by name', () => {
    expect(filterExercises(items, 'BICEPS', 'all').map((e) => e.id)).toEqual([2]);
  });

  it('combines query and muscle group', () => {
    expect(filterExercises(items, 'r', 'espalda').map((e) => e.id)).toEqual([3]);
    expect(filterExercises(items, '', 'pecho').map((e) => e.id)).toEqual([1]);
    expect(filterExercises(items, 'remo', 'pecho')).toEqual([]);
  });
});

describe('hasActiveFilters', () => {
  it('is true when there is a non-blank query or a group', () => {
    expect(hasActiveFilters('', 'all')).toBe(false);
    expect(hasActiveFilters('   ', 'all')).toBe(false);
    expect(hasActiveFilters('a', 'all')).toBe(true);
    expect(hasActiveFilters('', 'core')).toBe(true);
  });
});

describe('isExerciseDraftDirty', () => {
  const initial = { name: 'Press banca', notes: '', muscleGroup: 'pecho' as const };

  it('is clean for identical or whitespace-only differences', () => {
    expect(isExerciseDraftDirty(initial, { ...initial })).toBe(false);
    expect(isExerciseDraftDirty(initial, { ...initial, name: 'Press banca ', notes: '  ' })).toBe(false);
  });

  it('is dirty when name, notes or muscle group change', () => {
    expect(isExerciseDraftDirty(initial, { ...initial, name: 'Press' })).toBe(true);
    expect(isExerciseDraftDirty(initial, { ...initial, notes: 'Lento' })).toBe(true);
    expect(isExerciseDraftDirty(initial, { ...initial, muscleGroup: 'hombros' })).toBe(true);
    expect(isExerciseDraftDirty(initial, { ...initial, muscleGroup: null })).toBe(true);
  });
});

describe('validateExerciseDraft', () => {
  it('requires name and muscle group with the existing copy', () => {
    expect(validateExerciseDraft({ name: ' ', notes: '', muscleGroup: null })).toEqual({
      nameError: 'El nombre es obligatorio.',
      muscleGroupError: 'El grupo muscular principal es obligatorio.'
    });
    expect(validateExerciseDraft({ name: 'Remo', notes: '', muscleGroup: 'espalda' })).toEqual({
      nameError: null,
      muscleGroupError: null
    });
  });
});

describe('returnTo', () => {
  it('resolves "browser" and defaults everything else to "tab"', () => {
    expect(resolveReturnTo('browser')).toBe('browser');
    expect(resolveReturnTo('tab')).toBe('tab');
    expect(resolveReturnTo(undefined)).toBe('tab');
    expect(resolveReturnTo(['browser'])).toBe('tab');
  });

  it('maps to the same back paths as before', () => {
    expect(resolveExerciseBackPath('browser')).toBe('/exercises/browser?returnTo=tab');
    expect(resolveExerciseBackPath('tab')).toBe('/(tabs)/exercises');
  });
});
