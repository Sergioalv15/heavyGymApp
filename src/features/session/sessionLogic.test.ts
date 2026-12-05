import type { SessionExerciseRecord, WorkoutSessionRecord, WorkoutSetRecord } from '@/src/db/gymRepository';

import {
  collectDirtyDrafts,
  draftFromSet,
  formatFinishSummary,
  formatVolumeKg,
  isDraftDirty,
  isHeaderInView,
  isSetCompleted,
  mergeSessionRecords,
  parseSetDraft,
  removeSetAndReindex,
  replaceSetRecord,
  summarizeSession,
  withSetValues
} from './sessionLogic';

const T0 = '2026-12-01T10:00:00.000Z';
const T1 = '2026-12-01T10:05:00.000Z';

const makeSet = (overrides: Partial<WorkoutSetRecord> = {}): WorkoutSetRecord => ({
  id: 1,
  setIndex: 1,
  weight: null,
  reps: null,
  rir: null,
  completedAt: null,
  createdAt: T0,
  updatedAt: T0,
  ...overrides
});

const makeExercise = (id: number, sets: WorkoutSetRecord[]): SessionExerciseRecord => ({
  id,
  sessionId: 7,
  exerciseId: id * 10,
  exerciseNameSnapshot: `Ejercicio ${id}`,
  position: id,
  createdAt: T0,
  sets
});

const makeSession = (exercises: SessionExerciseRecord[]): WorkoutSessionRecord => ({
  id: 7,
  routineId: 1,
  routineNameSnapshot: 'Torso',
  status: 'active',
  startedAt: T0,
  completedAt: null,
  createdAt: T0,
  updatedAt: T0,
  exercises
});

describe('draftFromSet', () => {
  it('renders stored values as strings and nulls as empty fields', () => {
    expect(draftFromSet(makeSet({ weight: 82.5, reps: 8, rir: null }))).toEqual({ weight: '82.5', reps: '8', rir: '' });
  });
});

describe('parseSetDraft', () => {
  it('parses decimals with comma or dot, integers for reps and empty fields as null', () => {
    expect(parseSetDraft({ weight: ' 82,5 ', reps: '8', rir: '' })).toEqual({
      ok: true,
      values: { weight: 82.5, reps: 8, rir: null }
    });
    expect(parseSetDraft({ weight: '', reps: '', rir: '1.5' })).toEqual({
      ok: true,
      values: { weight: null, reps: null, rir: 1.5 }
    });
  });

  it('rejects an invalid weight with the existing copy', () => {
    expect(parseSetDraft({ weight: 'abc', reps: '8', rir: '2' })).toEqual({
      ok: false,
      message: 'El peso debe ser un número válido.'
    });
  });

  it('rejects non-integer reps with the existing copy', () => {
    expect(parseSetDraft({ weight: '80', reps: '8.5', rir: '2' })).toEqual({
      ok: false,
      message: 'Las repeticiones deben ser un número entero.'
    });
  });

  it('rejects an invalid RIR with the existing copy', () => {
    expect(parseSetDraft({ weight: '80', reps: '8', rir: 'x' })).toEqual({
      ok: false,
      message: 'El RIR debe ser un número válido.'
    });
  });
});

describe('isDraftDirty', () => {
  const set = makeSet({ weight: 80, reps: 8, rir: 2 });

  it('is clean when the parsed draft equals the stored values', () => {
    expect(isDraftDirty({ weight: '80,0', reps: '8', rir: '2' }, set)).toBe(false);
  });

  it('is dirty when a value differs or the draft is invalid', () => {
    expect(isDraftDirty({ weight: '82.5', reps: '8', rir: '2' }, set)).toBe(true);
    expect(isDraftDirty({ weight: '80', reps: '', rir: '2' }, set)).toBe(true);
    expect(isDraftDirty({ weight: 'x', reps: '8', rir: '2' }, set)).toBe(true);
  });
});

describe('isSetCompleted', () => {
  it('is pending for a freshly added set', () => {
    expect(isSetCompleted(makeSet())).toBe(false);
  });

  it('is completed once the set was saved (updatedAt moved) or has completedAt', () => {
    expect(isSetCompleted(makeSet({ updatedAt: T1 }))).toBe(true);
    expect(isSetCompleted(makeSet({ completedAt: T1 }))).toBe(true);
  });
});

describe('session record updates', () => {
  const a1 = makeSet({ id: 1, setIndex: 1 });
  const a2 = makeSet({ id: 2, setIndex: 2 });
  const a3 = makeSet({ id: 3, setIndex: 3 });
  const b1 = makeSet({ id: 4, setIndex: 1 });
  const session = makeSession([makeExercise(1, [a1, a2, a3]), makeExercise(2, [b1])]);

  it('withSetValues updates only the target set and keeps untouched exercises by identity', () => {
    const next = withSetValues(session, 2, { weight: 80, reps: 8, rir: 1 }, T1);
    expect(next.exercises[0]?.sets[1]).toEqual({ ...a2, weight: 80, reps: 8, rir: 1, updatedAt: T1 });
    expect(next.exercises[0]?.sets[0]).toBe(a1);
    expect(next.exercises[1]).toBe(session.exercises[1]);
    expect(session.exercises[0]?.sets[1]).toBe(a2);
  });

  it('replaceSetRecord restores a snapshot', () => {
    const changed = withSetValues(session, 2, { weight: 80, reps: 8, rir: 1 }, T1);
    const restored = replaceSetRecord(changed, a2);
    expect(restored.exercises[0]?.sets[1]).toBe(a2);
  });

  it('removeSetAndReindex removes the set and renumbers the remaining ones from 1', () => {
    const next = removeSetAndReindex(session, 1);
    expect(next.exercises[0]?.sets.map((s) => [s.id, s.setIndex])).toEqual([
      [2, 1],
      [3, 2]
    ]);
    expect(next.exercises[1]).toBe(session.exercises[1]);
  });

  it('returns the same session when the set does not exist', () => {
    expect(withSetValues(session, 99, { weight: 1, reps: 1, rir: 1 }, T1)).toBe(session);
    expect(removeSetAndReindex(session, 99)).toBe(session);
  });
});

describe('mergeSessionRecords', () => {
  it('reuses unchanged exercises and sets so memoized rows do not re-render', () => {
    const a1 = makeSet({ id: 1 });
    const prev = makeSession([makeExercise(1, [a1]), makeExercise(2, [makeSet({ id: 2 })])]);
    const fresh = makeSession([
      makeExercise(1, [makeSet({ id: 1 })]),
      makeExercise(2, [makeSet({ id: 2 }), makeSet({ id: 3, setIndex: 2 })])
    ]);
    const merged = mergeSessionRecords(prev, fresh);
    expect(merged.exercises[0]).toBe(prev.exercises[0]);
    expect(merged.exercises[1]).not.toBe(prev.exercises[1]);
    expect(merged.exercises[1]?.sets[0]).toBe(prev.exercises[1]?.sets[0]);
    expect(merged.exercises[1]?.sets).toHaveLength(2);
  });

  it('returns the previous session when nothing changed', () => {
    const prev = makeSession([makeExercise(1, [makeSet({ id: 1 })])]);
    const fresh = makeSession([makeExercise(1, [makeSet({ id: 1 })])]);
    expect(mergeSessionRecords(prev, fresh)).toBe(prev);
  });

  it('takes the fresh record when there is no previous one', () => {
    const fresh = makeSession([]);
    expect(mergeSessionRecords(null, fresh)).toBe(fresh);
  });
});

describe('summarizeSession', () => {
  it('counts completed sets and their volume (kg × reps) only', () => {
    const session = makeSession([
      makeExercise(1, [
        makeSet({ id: 1, weight: 100, reps: 5, updatedAt: T1 }),
        makeSet({ id: 2, weight: 100, reps: 5 }),
        makeSet({ id: 3, weight: null, reps: 10, updatedAt: T1 })
      ]),
      makeExercise(2, [makeSet({ id: 4, weight: 22.5, reps: 10, completedAt: T1 })])
    ]);
    expect(summarizeSession(session)).toEqual({ totalSets: 4, completedSets: 3, volumeKg: 725 });
  });
});

describe('formatVolumeKg', () => {
  it('rounds and groups thousands with a dot', () => {
    expect(formatVolumeKg(725)).toBe('725 kg');
    expect(formatVolumeKg(4320.4)).toBe('4.320 kg');
    expect(formatVolumeKg(1234567)).toBe('1.234.567 kg');
  });
});

describe('formatFinishSummary', () => {
  it('lists completed sets and volume when there is any', () => {
    expect(formatFinishSummary({ totalSets: 9, completedSets: 8, volumeKg: 4320 })).toBe(
      'Entrenamiento finalizado · 8 series · 4.320 kg'
    );
  });

  it('uses the singular and omits a zero volume', () => {
    expect(formatFinishSummary({ totalSets: 1, completedSets: 1, volumeKg: 0 })).toBe(
      'Entrenamiento finalizado · 1 serie'
    );
  });

  it('is just the confirmation without completed sets', () => {
    expect(formatFinishSummary({ totalSets: 3, completedSets: 0, volumeKg: 0 })).toBe('Entrenamiento finalizado');
  });
});

describe('isHeaderInView', () => {
  it('is true while any part of the header is above the scroll offset', () => {
    expect(isHeaderInView(0, 120)).toBe(true);
    expect(isHeaderInView(119.5, 120)).toBe(true);
  });

  it('is false once the header has scrolled fully out of view', () => {
    expect(isHeaderInView(120, 120)).toBe(false);
    expect(isHeaderInView(800, 120)).toBe(false);
  });

  it('treats an unmeasured header (Infinity) and overscroll (negative offset) as visible', () => {
    expect(isHeaderInView(5000, Number.POSITIVE_INFINITY)).toBe(true);
    expect(isHeaderInView(-40, 120)).toBe(true);
  });
});

describe('collectDirtyDrafts', () => {
  const set = (id: number, weight: number | null, reps: number | null, rir: number | null): WorkoutSetRecord => ({
    id,
    setIndex: id,
    weight,
    reps,
    rir,
    completedAt: null,
    createdAt: T0,
    updatedAt: T1
  });
  const session = {
    exercises: [
      {
        id: 1,
        sessionId: 1,
        exerciseId: 1,
        exerciseNameSnapshot: 'A',
        position: 0,
        createdAt: T0,
        sets: [set(10, 100, 5, 2), set(11, 100, 5, 2)]
      }
    ]
  } as unknown as WorkoutSessionRecord;

  it('returns only drafts that change a stored set, parsed', () => {
    const drafts = new Map([
      [10, { weight: '102,5', reps: '5', rir: '2' }],
      [11, { weight: '100', reps: '5', rir: '2' }],
      [99, { weight: '1', reps: '1', rir: '1' }]
    ]);
    expect(collectDirtyDrafts(session, drafts)).toEqual({
      ok: true,
      updates: [{ setId: 10, values: { weight: 102.5, reps: 5, rir: 2 } }]
    });
  });

  it('fails with the validation message of the first invalid draft', () => {
    const drafts = new Map([[11, { weight: '100', reps: '5.5', rir: '2' }]]);
    expect(collectDirtyDrafts(session, drafts)).toEqual({
      ok: false,
      message: 'Las repeticiones deben ser un número entero.'
    });
  });

  it('returns no updates when nothing changed', () => {
    expect(collectDirtyDrafts(session, new Map())).toEqual({ ok: true, updates: [] });
  });
});
