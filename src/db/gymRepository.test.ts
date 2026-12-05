import { createGymRepository } from '@/src/db/gymRepository';
import { createTestDatabase } from '@/src/db/testing/sqlJsDatabase';

type Repository = ReturnType<typeof createGymRepository>;

const setup = async () => {
  const { db, count } = await createTestDatabase();
  const repository: Repository = createGymRepository(db);

  const squatId = await repository.saveExercise({ name: 'Sentadilla' });
  const benchId = await repository.saveExercise({ name: 'Press banca' });
  const routineId = await repository.saveRoutine({ name: 'Pierna', exerciseIdsInOrder: [squatId, benchId] });

  /** Starts a session with two sets on the first exercise and one on the second. */
  const startSession = async () => {
    const sessionId = await repository.startWorkoutSession({ routineId });
    const session = await repository.getWorkoutSessionById(sessionId);
    const [first, second] = session!.exercises;
    await repository.addSetToSessionExercise({ sessionExerciseId: first!.id, weight: 100, reps: 5, rir: 2 });
    await repository.addSetToSessionExercise({ sessionExerciseId: first!.id, weight: 110, reps: 3, rir: 1 });
    await repository.addSetToSessionExercise({ sessionExerciseId: second!.id, weight: 60, reps: 8, rir: 2 });
    return sessionId;
  };

  const completedSession = async () => {
    const sessionId = await startSession();
    await repository.finishWorkoutSession(sessionId);
    return (await repository.getWorkoutSessionById(sessionId))!;
  };

  return { repository, count, routineId, startSession, completedSession };
};

describe('gymRepository — editing completed sessions', () => {
  it('S1: updates weight, reps and RIR of a set in a completed session', async () => {
    const { repository, completedSession } = await setup();
    const session = await completedSession();
    const set = session.exercises[0]!.sets[0]!;

    await repository.updateSet({ setId: set.id, weight: 102.5, reps: 6, rir: 3 });

    const updated = (await repository.getWorkoutSessionById(session.id))!.exercises[0]!.sets[0]!;
    expect(updated).toMatchObject({ id: set.id, weight: 102.5, reps: 6, rir: 3 });
  });

  it('S1: rejects invalid metrics on a completed session and keeps the stored set', async () => {
    const { repository, completedSession } = await setup();
    const session = await completedSession();
    const set = session.exercises[0]!.sets[0]!;

    await expect(repository.updateSet({ setId: set.id, weight: 100, reps: 2.5, rir: 2 })).rejects.toThrow(
      'Las repeticiones deben ser un número entero.'
    );

    const stored = (await repository.getWorkoutSessionById(session.id))!.exercises[0]!.sets[0]!;
    expect(stored).toMatchObject({ weight: 100, reps: 5, rir: 2 });
  });

  it('S2: adds a set to a completed session copying the last set', async () => {
    const { repository, completedSession } = await setup();
    const session = await completedSession();
    const exercise = session.exercises[1]!;

    await repository.addSetToSessionExercise({ sessionExerciseId: exercise.id });

    const sets = (await repository.getWorkoutSessionById(session.id))!.exercises[1]!.sets;
    expect(sets.map((set) => [set.setIndex, set.weight, set.reps, set.rir])).toEqual([
      [1, 60, 8, 2],
      [2, 60, 8, 2]
    ]);
  });

  it('S2: deletes a set from a completed session and renumbers the rest', async () => {
    const { repository, completedSession } = await setup();
    const session = await completedSession();
    const [firstSet, secondSet] = session.exercises[0]!.sets;

    await repository.deleteSet(firstSet!.id);

    const sets = (await repository.getWorkoutSessionById(session.id))!.exercises[0]!.sets;
    expect(sets.map((set) => [set.id, set.setIndex])).toEqual([[secondSet!.id, 1]]);
  });

  it('S3: removes an exercise and its sets from a completed session, leaving the others', async () => {
    const { repository, count, completedSession } = await setup();
    const session = await completedSession();
    const [removed, kept] = session.exercises;

    await repository.removeSessionExercise(removed!.id);

    const after = (await repository.getWorkoutSessionById(session.id))!;
    expect(after.exercises.map((exercise) => exercise.id)).toEqual([kept!.id]);
    expect(after.exercises[0]!.sets).toHaveLength(1);
    expect(count('SELECT COUNT(*) FROM sets WHERE session_exercise_id = ?;', removed!.id)).toBe(0);
  });

  it('S3: rejects removing an unknown session exercise', async () => {
    const { repository } = await setup();
    await expect(repository.removeSessionExercise(999)).rejects.toThrow(
      'No encontramos el ejercicio dentro de la sesión.'
    );
  });

  it('S4: changes start and end of a completed session and the history reflects the new duration', async () => {
    const { repository, completedSession } = await setup();
    const session = await completedSession();
    const startedAt = '2026-11-30T17:00:00.000Z';
    const completedAt = '2026-11-30T18:15:00.000Z';

    await repository.updateSessionTimes({ sessionId: session.id, startedAt, completedAt });

    const after = (await repository.getWorkoutSessionById(session.id))!;
    expect(after).toMatchObject({ startedAt, completedAt, status: 'completed' });
    const [summary] = await repository.listCompletedSessions();
    expect(summary).toMatchObject({ id: session.id, startedAt, completedAt, durationMinutes: 75 });
  });

  it('S4: list duration counts whole minutes like the day sheet (59m59s -> 59)', async () => {
    const { repository, completedSession } = await setup();
    const session = await completedSession();

    await repository.updateSessionTimes({
      sessionId: session.id,
      startedAt: '2026-11-30T17:00:00.000Z',
      completedAt: '2026-11-30T17:59:59.000Z'
    });

    expect((await repository.listCompletedSessions())[0]!.durationMinutes).toBe(59);
  });

  it('S4: rejects an end that is not after the start and keeps the stored times', async () => {
    const { repository, completedSession } = await setup();
    const session = await completedSession();

    await expect(
      repository.updateSessionTimes({
        sessionId: session.id,
        startedAt: '2026-11-30T18:00:00.000Z',
        completedAt: '2026-11-30T18:00:00.000Z'
      })
    ).rejects.toThrow('La hora de fin debe ser posterior a la de inicio.');

    const after = (await repository.getWorkoutSessionById(session.id))!;
    expect(after).toMatchObject({ startedAt: session.startedAt, completedAt: session.completedAt });
  });

  it('S4: rejects changing the times of an active session', async () => {
    const { repository, startSession } = await setup();
    const sessionId = await startSession();

    await expect(
      repository.updateSessionTimes({
        sessionId,
        startedAt: '2026-11-30T17:00:00.000Z',
        completedAt: '2026-11-30T18:00:00.000Z'
      })
    ).rejects.toThrow('Solo se pueden cambiar las horas de un entreno finalizado.');
  });
});

describe('gymRepository — deleting and discarding sessions', () => {
  it('S5: deletes a completed session with its exercises and sets, and stops counting it', async () => {
    const { repository, count, completedSession } = await setup();
    const kept = await completedSession();
    const deleted = await completedSession();

    await repository.deleteWorkoutSession(deleted.id);

    expect(await repository.getWorkoutSessionById(deleted.id)).toBeNull();
    expect((await repository.listCompletedSessions()).map((session) => session.id)).toEqual([kept.id]);
    expect((await repository.getDashboardSummary()).completedSessionsCount).toBe(1);
    expect(count('SELECT COUNT(*) FROM session_exercises WHERE session_id = ?;', deleted.id)).toBe(0);
    expect(count('SELECT COUNT(*) FROM sets;')).toBe(3);
  });

  it('S5: rejects deleting an unknown session without touching the stored ones', async () => {
    const { repository, completedSession } = await setup();
    const kept = await completedSession();

    await expect(repository.deleteWorkoutSession(999)).rejects.toThrow('No encontramos el entreno.');
    expect((await repository.listCompletedSessions()).map((session) => session.id)).toEqual([kept.id]);
  });

  it('S7: discards the active session so it never reaches history and another routine can start', async () => {
    const { repository, count, routineId, startSession } = await setup();
    const sessionId = await startSession();

    await repository.deleteWorkoutSession(sessionId);

    expect(await repository.getActiveWorkoutSession()).toBeNull();
    expect(await repository.listCompletedSessions()).toEqual([]);
    expect(count('SELECT COUNT(*) FROM sets;')).toBe(0);
    await expect(repository.startWorkoutSession({ routineId })).resolves.toEqual(expect.any(Number));
  });

  it('S5/S3: rejected deletes leave every table unchanged', async () => {
    const { repository, count, completedSession } = await setup();
    await completedSession();
    const snapshot = () =>
      ['sets', 'session_exercises', 'workout_sessions', 'exercises', 'routine_exercises']
        .map((table) => count(`SELECT COUNT(*) FROM ${table};`))
        .join();
    const before = snapshot();

    await expect(repository.deleteWorkoutSession(0)).rejects.toThrow('No encontramos el entreno.');
    await expect(repository.removeSessionExercise(999)).rejects.toThrow(
      'No encontramos el ejercicio dentro de la sesión.'
    );
    await expect(repository.deleteSet(999)).rejects.toThrow('No encontramos la serie solicitada.');
    expect(snapshot()).toBe(before);
  });

  it('S5: deleting one session keeps the exercise library, the routine and the other sessions', async () => {
    const { repository, count, completedSession } = await setup();
    const kept = await completedSession();
    const deleted = await completedSession();

    await repository.deleteWorkoutSession(deleted.id);

    expect(count('SELECT COUNT(*) FROM exercises;')).toBe(2);
    expect(count('SELECT COUNT(*) FROM routine_exercises;')).toBe(2);
    expect((await repository.getWorkoutSessionById(kept.id))!.exercises.flatMap((e) => e.sets)).toHaveLength(3);
  });

  it('S7: discardActiveSession refuses a finished session and keeps it in history', async () => {
    const { repository, completedSession } = await setup();
    const session = await completedSession();

    await expect(repository.discardActiveSession(session.id)).rejects.toThrow(
      'Solo se puede descartar un entreno en curso.'
    );
    expect((await repository.listCompletedSessions()).map((item) => item.id)).toEqual([session.id]);
  });

  it('S7: discardActiveSession deletes the active session', async () => {
    const { repository, startSession } = await setup();
    const sessionId = await startSession();

    await repository.discardActiveSession(sessionId);

    expect(await repository.getWorkoutSessionById(sessionId)).toBeNull();
  });

  it('S6: still blocks starting a routine while a session is active', async () => {
    const { repository, routineId, startSession } = await setup();
    await startSession();

    await expect(repository.startWorkoutSession({ routineId })).rejects.toThrow(
      'Ya existe una sesión activa. Finalízala o descártala antes de iniciar otra.'
    );
  });

  it('keeps editing sets of the active session working', async () => {
    const { repository, startSession } = await setup();
    const sessionId = await startSession();
    const set = (await repository.getWorkoutSessionById(sessionId))!.exercises[0]!.sets[0]!;

    await repository.updateSet({ setId: set.id, weight: 105, reps: 5, rir: 1 });

    const updated = (await repository.getWorkoutSessionById(sessionId))!.exercises[0]!.sets[0]!;
    expect(updated).toMatchObject({ weight: 105, reps: 5, rir: 1 });
  });
});

describe('gymRepository — exercise history for ghost sets', () => {
  it('returns the last completed session sets and the best mark per session exercise', async () => {
    const { repository, routineId, completedSession } = await setup();
    const older = await completedSession();
    await repository.updateSet({ setId: older.exercises[0]!.sets[0]!.id, weight: 120, reps: 2, rir: 0 });
    await repository.updateSessionTimes({
      sessionId: older.id,
      startedAt: '2026-11-20T17:00:00.000Z',
      completedAt: '2026-11-20T18:00:00.000Z'
    });
    const last = await completedSession();
    const activeId = await repository.startWorkoutSession({ routineId });
    const active = (await repository.getWorkoutSessionById(activeId))!;

    const history = await repository.getExerciseHistoryForSession(active.id);

    const squat = history[active.exercises[0]!.id]!;
    expect(squat.lastCompletedAt).toBe(last.completedAt);
    expect(squat.lastSets).toEqual([
      { weight: 100, reps: 5, rir: 2 },
      { weight: 110, reps: 3, rir: 1 }
    ]);
    expect(squat.best).toEqual({ weight: 120, reps: 2, rir: 0 });
  });

  it('ignores the current session and returns empty history for a first-time exercise', async () => {
    const { repository, startSession } = await setup();
    const sessionId = await startSession();
    const session = (await repository.getWorkoutSessionById(sessionId))!;

    const history = await repository.getExerciseHistoryForSession(sessionId);

    expect(history[session.exercises[0]!.id]).toEqual({ lastCompletedAt: null, lastSets: [], best: null });
  });
});

describe('gymRepository — set progress for the workout notification', () => {
  it('counts saved sets as done out of all sets of the session', async () => {
    const { repository, startSession } = await setup();
    const sessionId = await startSession();
    const set = (await repository.getWorkoutSessionById(sessionId))!.exercises[0]!.sets[0]!;

    expect(await repository.getSessionSetProgress(sessionId)).toEqual({ done: 0, total: 3 });

    await new Promise((resolve) => setTimeout(resolve, 5));
    await repository.updateSet({ setId: set.id, weight: 100, reps: 5, rir: 2 });

    expect(await repository.getSessionSetProgress(sessionId)).toEqual({ done: 1, total: 3 });
  });
});
