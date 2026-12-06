import type { SQLiteDatabase } from 'expo-sqlite';

import type { MuscleGroupValue } from '@/src/constants/muscleGroups';

export type AppThemeMode = 'light' | 'dark';

export type DashboardSummary = {
  exercisesCount: number;
  routinesCount: number;
  completedSessionsCount: number;
  activeSessionId: number | null;
  lastCompletedSessionId: number | null;
  lastCompletedSessionCompletedAt: string | null;
  lastCompletedSessionRoutineName: string | null;
};

type CountRow = {
  count: number;
};

type IdRow = {
  id: number;
};

type ActiveSessionSummaryRow = {
  id: number;
  routine_name_snapshot: string | null;
  started_at: string;
};

type LastCompletedSessionRow = {
  id: number;
  completed_at: string;
  routine_name_snapshot: string | null;
};

type TopBestMarkRow = {
  exercise_id: number | null;
  exercise_name: string;
  weight: number;
  reps: number | null;
  rir: number | null;
};

type ThemeRow = {
  value: string;
};

type ExerciseRow = {
  id: number;
  name: string;
  notes: string | null;
  muscle_group: string | null;
  created_at: string;
  updated_at: string;
};

type RoutineSummaryRow = {
  id: number;
  name: string;
  notes: string | null;
  exercise_count: number;
  updated_at: string;
};

type RoutineRow = {
  id: number;
  name: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

type RoutineExerciseRow = {
  exercise_id: number;
  exercise_name: string;
  position: number;
};

type WorkoutSessionRow = {
  id: number;
  routine_id: number | null;
  routine_name_snapshot: string | null;
  status: 'active' | 'completed';
  started_at: string;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

type SessionExerciseRow = {
  id: number;
  session_id: number;
  exercise_id: number | null;
  exercise_name_snapshot: string;
  position: number;
  created_at: string;
};

type SetRow = {
  id: number;
  session_exercise_id: number;
  set_index: number;
  weight: number | null;
  reps: number | null;
  rir: number | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

type SessionStatusRow = {
  session_id: number;
  status: 'active' | 'completed';
};

type LastSetRow = {
  set_index: number;
  weight: number | null;
  reps: number | null;
  rir: number | null;
};

type CompletedSessionSummaryRow = {
  id: number;
  routine_name_snapshot: string | null;
  started_at: string;
  completed_at: string;
  duration_minutes: number;
};

export type ExerciseRecord = {
  id: number;
  name: string;
  notes: string | null;
  muscleGroup: string | null;
  createdAt: string;
  updatedAt: string;
};

export type RoutineSummaryRecord = {
  id: number;
  name: string;
  notes: string | null;
  exerciseCount: number;
  updatedAt: string;
};

export type RoutineExerciseRecord = {
  exerciseId: number;
  exerciseName: string;
  position: number;
};

export type RoutineRecord = {
  id: number;
  name: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  exercises: RoutineExerciseRecord[];
};

export type SaveRoutineInput = {
  routineId?: number;
  name: string;
  notes?: string | null;
  exerciseIdsInOrder: number[];
};

export type SaveExerciseInput = {
  exerciseId?: number;
  name: string;
  notes?: string | null;
  muscleGroup?: MuscleGroupValue | string | null;
};

export type StartWorkoutSessionInput = {
  routineId: number;
};

export type WorkoutSetRecord = {
  id: number;
  setIndex: number;
  weight: number | null;
  reps: number | null;
  rir: number | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type SessionExerciseRecord = {
  id: number;
  sessionId: number;
  exerciseId: number | null;
  exerciseNameSnapshot: string;
  position: number;
  createdAt: string;
  sets: WorkoutSetRecord[];
};

export type WorkoutSessionRecord = {
  id: number;
  routineId: number | null;
  routineNameSnapshot: string | null;
  status: 'active' | 'completed';
  startedAt: string;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  exercises: SessionExerciseRecord[];
};

/** Lightweight view of the running session (no exercises or sets) for the session bar. */
export type ActiveSessionSummaryRecord = {
  id: number;
  routineName: string | null;
  startedAt: string;
};

export type CompletedSessionSummaryRecord = {
  id: number;
  routineNameSnapshot: string | null;
  startedAt: string;
  completedAt: string;
  durationMinutes: number;
};

export type TopBestMarkRecord = {
  exerciseId: number | null;
  exerciseName: string;
  weight: number;
  reps: number | null;
  rir: number | null;
};

export type AddSetToSessionExerciseInput = {
  sessionExerciseId: number;
  weight?: number | null;
  reps?: number | null;
  rir?: number | null;
};

/** Past of one session exercise, used for the informative ghost sets (see src/features/session/ghostSets.ts). */
export type ExerciseHistoryRecord = {
  lastCompletedAt: string | null;
  lastSets: { weight: number | null; reps: number | null; rir: number | null }[];
  best: { weight: number | null; reps: number | null; rir: number | null } | null;
};

export type UpdateSessionTimesInput = {
  sessionId: number;
  startedAt: string;
  completedAt: string;
};

export type UpdateSetInput = {
  setId: number;
  weight: number | null;
  reps: number | null;
  rir: number | null;
};

const nowIso = (): string => new Date().toISOString();

const runExclusiveTransaction = async <T>(db: SQLiteDatabase, operation: () => Promise<T>): Promise<T> => {
  await db.execAsync('BEGIN EXCLUSIVE TRANSACTION;');
  try {
    const result = await operation();
    await db.execAsync('COMMIT;');
    return result;
  } catch (error) {
    await db.execAsync('ROLLBACK;');
    throw error;
  }
};

const countFromTable = async (db: SQLiteDatabase, tableName: string): Promise<number> => {
  const row = await db.getFirstAsync<CountRow>(`SELECT COUNT(*) AS count FROM ${tableName};`);
  return row?.count ?? 0;
};

const mapExerciseRow = (row: ExerciseRow): ExerciseRecord => ({
  id: row.id,
  name: row.name,
  notes: row.notes,
  muscleGroup: row.muscle_group,
  createdAt: row.created_at,
  updatedAt: row.updated_at
});

const mapRoutineSummaryRow = (row: RoutineSummaryRow): RoutineSummaryRecord => ({
  id: row.id,
  name: row.name,
  notes: row.notes,
  exerciseCount: row.exercise_count,
  updatedAt: row.updated_at
});

const mapRoutineExerciseRow = (row: RoutineExerciseRow): RoutineExerciseRecord => ({
  exerciseId: row.exercise_id,
  exerciseName: row.exercise_name,
  position: row.position
});

const normalizeExerciseInput = (
  input: SaveExerciseInput
): {
  name: string;
  notes: string | null;
  muscleGroup: string | null;
} => {
  const normalizedName = input.name.trim();
  const normalizedNotes = input.notes?.trim();
  const normalizedMuscleGroup = input.muscleGroup?.trim();

  return {
    name: normalizedName,
    notes: normalizedNotes != null && normalizedNotes.length > 0 ? normalizedNotes : null,
    muscleGroup: normalizedMuscleGroup != null && normalizedMuscleGroup.length > 0 ? normalizedMuscleGroup : null
  };
};

const normalizeRoutineInput = (
  input: SaveRoutineInput
): {
  name: string;
  notes: string | null;
} => {
  const normalizedName = input.name.trim();
  const normalizedNotes = input.notes?.trim();

  if (normalizedName.length === 0) {
    throw new Error('El nombre de la rutina es obligatorio.');
  }

  if (input.exerciseIdsInOrder.length === 0) {
    throw new Error('La rutina debe incluir al menos un ejercicio.');
  }

  return {
    name: normalizedName,
    notes: normalizedNotes != null && normalizedNotes.length > 0 ? normalizedNotes : null
  };
};

const mapWorkoutSessionRow = (row: WorkoutSessionRow): WorkoutSessionRecord => ({
  id: row.id,
  routineId: row.routine_id,
  routineNameSnapshot: row.routine_name_snapshot,
  status: row.status,
  startedAt: row.started_at,
  completedAt: row.completed_at,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  exercises: []
});

const mapSessionExerciseRow = (row: SessionExerciseRow): SessionExerciseRecord => ({
  id: row.id,
  sessionId: row.session_id,
  exerciseId: row.exercise_id,
  exerciseNameSnapshot: row.exercise_name_snapshot,
  position: row.position,
  createdAt: row.created_at,
  sets: []
});

const mapSetRow = (row: SetRow): WorkoutSetRecord => ({
  id: row.id,
  setIndex: row.set_index,
  weight: row.weight,
  reps: row.reps,
  rir: row.rir,
  completedAt: row.completed_at,
  createdAt: row.created_at,
  updatedAt: row.updated_at
});

const mapCompletedSessionSummaryRow = (row: CompletedSessionSummaryRow): CompletedSessionSummaryRecord => ({
  id: row.id,
  routineNameSnapshot: row.routine_name_snapshot,
  startedAt: row.started_at,
  completedAt: row.completed_at,
  durationMinutes: Math.max(0, row.duration_minutes)
});

const validateSetMetrics = (weight: number | null, reps: number | null, rir: number | null): void => {
  if (weight != null && !Number.isFinite(weight)) {
    throw new Error('El peso debe ser un número válido.');
  }

  if (reps != null && !Number.isInteger(reps)) {
    throw new Error('Las repeticiones deben ser un número entero.');
  }

  if (rir != null && !Number.isFinite(rir)) {
    throw new Error('El RIR debe ser un número válido.');
  }
};

export const createGymRepository = (db: SQLiteDatabase) => {
  const getDashboardSummary = async (): Promise<DashboardSummary> => {
    const [exercisesCount, routinesCount, completedSessionsCount, activeSession, lastCompletedSession] =
      await Promise.all([
        countFromTable(db, 'exercises'),
        countFromTable(db, 'routines'),
        db
          .getFirstAsync<CountRow>("SELECT COUNT(*) AS count FROM workout_sessions WHERE status = 'completed';")
          .then((row) => row?.count ?? 0),
        db.getFirstAsync<IdRow>(
          "SELECT id FROM workout_sessions WHERE status = 'active' ORDER BY started_at DESC LIMIT 1;"
        ),
        db.getFirstAsync<LastCompletedSessionRow>(
          `SELECT
           id,
           completed_at,
           routine_name_snapshot
         FROM workout_sessions
         WHERE status = 'completed' AND completed_at IS NOT NULL
         ORDER BY completed_at DESC
         LIMIT 1;`
        )
      ]);

    return {
      exercisesCount,
      routinesCount,
      completedSessionsCount,
      activeSessionId: activeSession?.id ?? null,
      lastCompletedSessionId: lastCompletedSession?.id ?? null,
      lastCompletedSessionCompletedAt: lastCompletedSession?.completed_at ?? null,
      lastCompletedSessionRoutineName: lastCompletedSession?.routine_name_snapshot ?? null
    };
  };

  const listTopBestMarks = async (limit = 3): Promise<TopBestMarkRecord[]> => {
    const normalizedLimit = Number.isInteger(limit) && limit > 0 ? limit : 3;

    const rows = await db.getAllAsync<TopBestMarkRow>(
      `WITH ranked_sets AS (
         SELECT
           se.exercise_id,
           se.exercise_name_snapshot AS exercise_name,
           s.weight,
           s.reps,
           s.rir,
           ROW_NUMBER() OVER (
             PARTITION BY se.exercise_name_snapshot
             ORDER BY
               s.weight DESC,
               COALESCE(s.reps, -1) DESC,
               COALESCE(s.rir, -1) DESC,
               COALESCE(s.completed_at, s.updated_at) DESC,
               s.id DESC
           ) AS per_exercise_rank
         FROM sets s
         INNER JOIN session_exercises se ON se.id = s.session_exercise_id
         INNER JOIN workout_sessions ws ON ws.id = se.session_id
         WHERE s.weight IS NOT NULL AND ws.status = 'completed'
       )
       SELECT
         exercise_id,
         exercise_name,
         weight,
         reps,
         rir
       FROM ranked_sets
       WHERE per_exercise_rank = 1
       ORDER BY
         weight DESC,
         COALESCE(reps, -1) DESC,
         COALESCE(rir, -1) DESC,
         exercise_name COLLATE NOCASE ASC
       LIMIT ?;`,
      normalizedLimit
    );

    return rows.map((row) => ({
      exerciseId: row.exercise_id,
      exerciseName: row.exercise_name,
      weight: row.weight,
      reps: row.reps,
      rir: row.rir
    }));
  };

  const getAppThemeMode = async (): Promise<AppThemeMode | null> => {
    const row = await db.getFirstAsync<ThemeRow>("SELECT value FROM app_settings WHERE key = 'theme_mode' LIMIT 1;");
    if (row?.value === 'light' || row?.value === 'dark') {
      return row.value;
    }
    return null;
  };

  const setAppThemeMode = async (mode: AppThemeMode): Promise<void> => {
    const now = nowIso();
    await db.runAsync(
      `INSERT INTO app_settings (key, value, updated_at)
       VALUES ('theme_mode', ?, ?)
       ON CONFLICT(key) DO UPDATE SET
         value = excluded.value,
         updated_at = excluded.updated_at;`,
      mode,
      now
    );
  };

  const listExercises = async (): Promise<ExerciseRecord[]> => {
    const rows = await db.getAllAsync<ExerciseRow>(
      `SELECT
         id,
         name,
         notes,
         muscle_group,
         created_at,
         updated_at
       FROM exercises
       ORDER BY name COLLATE NOCASE ASC;`
    );

    return rows.map(mapExerciseRow);
  };

  const searchExercises = async (query: string, muscleGroup?: string | null): Promise<ExerciseRecord[]> => {
    const normalizedQuery = query.trim();
    const normalizedMuscleGroup = muscleGroup?.trim();

    if (normalizedQuery.length === 0 && (normalizedMuscleGroup == null || normalizedMuscleGroup.length === 0)) {
      return listExercises();
    }

    const clauses: string[] = [];
    const args: string[] = [];

    if (normalizedQuery.length > 0) {
      clauses.push('name LIKE ? COLLATE NOCASE');
      args.push(`%${normalizedQuery}%`);
    }

    if (normalizedMuscleGroup != null && normalizedMuscleGroup.length > 0) {
      clauses.push('muscle_group = ?');
      args.push(normalizedMuscleGroup);
    }

    const rows = await db.getAllAsync<ExerciseRow>(
      `SELECT
         id,
         name,
         notes,
         muscle_group,
         created_at,
         updated_at
       FROM exercises
       WHERE ${clauses.join(' AND ')}
       ORDER BY name COLLATE NOCASE ASC;`,
      ...args
    );

    return rows.map(mapExerciseRow);
  };

  const getExerciseById = async (exerciseId: number): Promise<ExerciseRecord | null> => {
    const row = await db.getFirstAsync<ExerciseRow>(
      `SELECT
         id,
         name,
         notes,
         muscle_group,
         created_at,
         updated_at
       FROM exercises
       WHERE id = ?
       LIMIT 1;`,
      exerciseId
    );

    return row != null ? mapExerciseRow(row) : null;
  };

  const saveExercise = async (input: SaveExerciseInput): Promise<number> => {
    const normalized = normalizeExerciseInput(input);
    const now = nowIso();

    if (input.exerciseId == null) {
      const created = await db.runAsync(
        `INSERT INTO exercises (name, notes, muscle_group, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?);`,
        normalized.name,
        normalized.notes,
        normalized.muscleGroup,
        now,
        now
      );
      return created.lastInsertRowId;
    }

    await db.runAsync(
      `UPDATE exercises
       SET name = ?, notes = ?, muscle_group = ?, updated_at = ?
       WHERE id = ?;`,
      normalized.name,
      normalized.notes,
      normalized.muscleGroup,
      now,
      input.exerciseId
    );

    return input.exerciseId;
  };

  const createExercise = async (name: string, notes?: string | null): Promise<number> => {
    return saveExercise({ name, notes: notes ?? null });
  };

  const saveRoutine = async (input: SaveRoutineInput): Promise<number> => {
    return runExclusiveTransaction(db, async () => {
      const normalized = normalizeRoutineInput(input);
      const now = nowIso();
      let routineId = input.routineId;

      if (routineId == null) {
        const created = await db.runAsync(
          `INSERT INTO routines (name, notes, created_at, updated_at)
           VALUES (?, ?, ?, ?);`,
          normalized.name,
          normalized.notes,
          now,
          now
        );
        routineId = created.lastInsertRowId;
      } else {
        const updated = await db.runAsync(
          `UPDATE routines SET
             name = ?,
             notes = ?,
             updated_at = ?
           WHERE id = ?;`,
          normalized.name,
          normalized.notes,
          now,
          routineId
        );
        if (updated.changes === 0) {
          throw new Error('No encontramos la rutina');
        }
        await db.runAsync('DELETE FROM routine_exercises WHERE routine_id = ?;', routineId);
      }

      for (let index = 0; index < input.exerciseIdsInOrder.length; index += 1) {
        const exerciseId = input.exerciseIdsInOrder[index];
        if (exerciseId == null) {
          throw new Error('La rutina contiene un ejercicio inválido.');
        }
        await db.runAsync(
          `INSERT INTO routine_exercises (routine_id, exercise_id, position, created_at)
           VALUES (?, ?, ?, ?);`,
          routineId,
          exerciseId,
          index,
          now
        );
      }

      return routineId;
    });
  };

  const listRoutineSummaries = async (): Promise<RoutineSummaryRecord[]> => {
    const rows = await db.getAllAsync<RoutineSummaryRow>(
      `SELECT
         r.id,
         r.name,
         r.notes,
         r.updated_at,
         COUNT(re.id) AS exercise_count
       FROM routines r
       LEFT JOIN routine_exercises re ON re.routine_id = r.id
       GROUP BY r.id
       ORDER BY r.updated_at DESC, r.name COLLATE NOCASE ASC;`
    );

    return rows.map(mapRoutineSummaryRow);
  };

  const getRoutineById = async (routineId: number): Promise<RoutineRecord | null> => {
    const routine = await db.getFirstAsync<RoutineRow>(
      `SELECT
         id,
         name,
         notes,
         created_at,
         updated_at
       FROM routines
       WHERE id = ?
       LIMIT 1;`,
      routineId
    );

    if (routine == null) {
      return null;
    }

    const exerciseRows = await db.getAllAsync<RoutineExerciseRow>(
      `SELECT
         re.exercise_id,
         e.name AS exercise_name,
         re.position
       FROM routine_exercises re
       INNER JOIN exercises e ON e.id = re.exercise_id
       WHERE re.routine_id = ?
       ORDER BY re.position ASC;`,
      routineId
    );

    return {
      id: routine.id,
      name: routine.name,
      notes: routine.notes,
      createdAt: routine.created_at,
      updatedAt: routine.updated_at,
      exercises: exerciseRows.map(mapRoutineExerciseRow)
    };
  };

  const getWorkoutSessionById = async (sessionId: number): Promise<WorkoutSessionRecord | null> => {
    const sessionRow = await db.getFirstAsync<WorkoutSessionRow>(
      `SELECT
         id,
         routine_id,
         routine_name_snapshot,
         status,
         started_at,
         completed_at,
         created_at,
         updated_at
       FROM workout_sessions
       WHERE id = ?
       LIMIT 1;`,
      sessionId
    );

    if (sessionRow == null) {
      return null;
    }

    const session = mapWorkoutSessionRow(sessionRow);

    const exerciseRows = await db.getAllAsync<SessionExerciseRow>(
      `SELECT
         id,
         session_id,
         exercise_id,
         exercise_name_snapshot,
         position,
         created_at
       FROM session_exercises
       WHERE session_id = ?
       ORDER BY position ASC;`,
      sessionId
    );

    const exercises = exerciseRows.map(mapSessionExerciseRow);
    const exercisesById = new Map<number, SessionExerciseRecord>(exercises.map((exercise) => [exercise.id, exercise]));

    const setRows = await db.getAllAsync<SetRow>(
      `SELECT
         id,
         session_exercise_id,
         set_index,
         weight,
         reps,
         rir,
         completed_at,
         created_at,
         updated_at
       FROM sets
       WHERE session_exercise_id IN (
         SELECT id FROM session_exercises WHERE session_id = ?
       )
       ORDER BY session_exercise_id ASC, set_index ASC;`,
      sessionId
    );

    for (const setRow of setRows) {
      const parentExercise = exercisesById.get(setRow.session_exercise_id);
      if (parentExercise != null) {
        parentExercise.sets.push(mapSetRow(setRow));
      }
    }

    session.exercises = exercises;
    return session;
  };

  const getActiveWorkoutSession = async (): Promise<WorkoutSessionRecord | null> => {
    const activeSession = await db.getFirstAsync<IdRow>(
      "SELECT id FROM workout_sessions WHERE status = 'active' ORDER BY started_at DESC LIMIT 1;"
    );
    if (activeSession == null) {
      return null;
    }
    return getWorkoutSessionById(activeSession.id);
  };

  /** Same session as getActiveWorkoutSession, but one read-only query without exercises or sets. */
  const getActiveSessionSummary = async (): Promise<ActiveSessionSummaryRecord | null> => {
    const row = await db.getFirstAsync<ActiveSessionSummaryRow>(
      "SELECT id, routine_name_snapshot, started_at FROM workout_sessions WHERE status = 'active' ORDER BY started_at DESC LIMIT 1;"
    );
    if (row == null) {
      return null;
    }
    return { id: row.id, routineName: row.routine_name_snapshot, startedAt: row.started_at };
  };

  const listCompletedSessions = async (): Promise<CompletedSessionSummaryRecord[]> => {
    const rows = await db.getAllAsync<CompletedSessionSummaryRow>(
      `SELECT
         id,
         routine_name_snapshot,
         started_at,
         completed_at,
         (CAST(strftime('%s', completed_at) AS INTEGER) - CAST(strftime('%s', started_at) AS INTEGER)) / 60 AS duration_minutes
       FROM workout_sessions
       WHERE status = 'completed' AND completed_at IS NOT NULL
       ORDER BY completed_at DESC;`
    );

    return rows.map(mapCompletedSessionSummaryRow);
  };

  const assertSessionExerciseExists = async (sessionExerciseId: number): Promise<{ sessionId: number }> => {
    const row = await db.getFirstAsync<SessionStatusRow>(
      `SELECT
         ws.id AS session_id,
         ws.status
       FROM session_exercises se
       INNER JOIN workout_sessions ws ON ws.id = se.session_id
       WHERE se.id = ?
       LIMIT 1;`,
      sessionExerciseId
    );

    if (row == null) {
      throw new Error('No encontramos el ejercicio dentro de la sesión.');
    }

    return { sessionId: row.session_id };
  };

  const assertSetExists = async (setId: number): Promise<{ sessionId: number; sessionExerciseId: number }> => {
    const row = await db.getFirstAsync<{
      session_id: number;
      session_exercise_id: number;
      status: 'active' | 'completed';
    }>(
      `SELECT
         ws.id AS session_id,
         se.id AS session_exercise_id,
         ws.status
       FROM sets s
       INNER JOIN session_exercises se ON se.id = s.session_exercise_id
       INNER JOIN workout_sessions ws ON ws.id = se.session_id
       WHERE s.id = ?
       LIMIT 1;`,
      setId
    );

    if (row == null) {
      throw new Error('No encontramos la serie solicitada.');
    }

    return {
      sessionId: row.session_id,
      sessionExerciseId: row.session_exercise_id
    };
  };

  const startWorkoutSession = async (input: StartWorkoutSessionInput): Promise<number> => {
    return runExclusiveTransaction(db, async () => {
      const activeSession = await db.getFirstAsync<IdRow>(
        "SELECT id FROM workout_sessions WHERE status = 'active' LIMIT 1;"
      );
      if (activeSession != null) {
        throw new Error('Ya existe una sesión activa. Finalízala o descártala antes de iniciar otra.');
      }

      const routine = await db.getFirstAsync<RoutineRow>(
        `SELECT
           id,
           name,
           notes,
           created_at,
           updated_at
         FROM routines
         WHERE id = ?
         LIMIT 1;`,
        input.routineId
      );

      if (routine == null) {
        throw new Error('No encontramos la rutina seleccionada.');
      }

      const routineExercises = await db.getAllAsync<RoutineExerciseRow>(
        `SELECT
           re.exercise_id,
           e.name AS exercise_name,
           re.position
         FROM routine_exercises re
         INNER JOIN exercises e ON e.id = re.exercise_id
         WHERE re.routine_id = ?
         ORDER BY re.position ASC;`,
        input.routineId
      );

      if (routineExercises.length === 0) {
        throw new Error('No se puede iniciar una sesión con una rutina vacía.');
      }

      const now = nowIso();
      const sessionResult = await db.runAsync(
        `INSERT INTO workout_sessions (
           routine_id,
           routine_name_snapshot,
           status,
           started_at,
           completed_at,
           created_at,
           updated_at
         ) VALUES (?, ?, 'active', ?, NULL, ?, ?);`,
        input.routineId,
        routine.name,
        now,
        now,
        now
      );
      const sessionId = sessionResult.lastInsertRowId;

      for (let index = 0; index < routineExercises.length; index += 1) {
        const exercise = routineExercises[index];
        if (exercise == null) {
          throw new Error('La sesión contiene un ejercicio inválido.');
        }
        await db.runAsync(
          `INSERT INTO session_exercises (
             session_id,
             exercise_id,
             exercise_name_snapshot,
             position,
             created_at
            ) VALUES (?, ?, ?, ?, ?);`,
          sessionId,
          exercise.exercise_id,
          exercise.exercise_name,
          index,
          now
        );
      }

      return sessionId;
    });
  };

  const addSetToSessionExercise = async (input: AddSetToSessionExerciseInput): Promise<number> => {
    return runExclusiveTransaction(db, async () => {
      await assertSessionExerciseExists(input.sessionExerciseId);

      const lastSet = await db.getFirstAsync<LastSetRow>(
        `SELECT
           set_index,
           weight,
           reps,
           rir
         FROM sets
         WHERE session_exercise_id = ?
         ORDER BY set_index DESC
         LIMIT 1;`,
        input.sessionExerciseId
      );

      const nextSetIndex = (lastSet?.set_index ?? 0) + 1;
      const weight = input.weight !== undefined ? input.weight : (lastSet?.weight ?? null);
      const reps = input.reps !== undefined ? input.reps : (lastSet?.reps ?? null);
      const rir = input.rir !== undefined ? input.rir : (lastSet?.rir ?? null);

      validateSetMetrics(weight, reps, rir);

      const now = nowIso();
      const result = await db.runAsync(
        `INSERT INTO sets (
           session_exercise_id,
           set_index,
           weight,
           reps,
           rir,
           completed_at,
           created_at,
           updated_at
         ) VALUES (?, ?, ?, ?, ?, NULL, ?, ?);`,
        input.sessionExerciseId,
        nextSetIndex,
        weight,
        reps,
        rir,
        now,
        now
      );

      return result.lastInsertRowId;
    });
  };

  const updateSet = async (input: UpdateSetInput): Promise<void> => {
    await runExclusiveTransaction(db, async () => {
      await assertSetExists(input.setId);
      validateSetMetrics(input.weight, input.reps, input.rir);

      const now = nowIso();
      await db.runAsync(
        `UPDATE sets
         SET weight = ?, reps = ?, rir = ?, updated_at = ?
         WHERE id = ?;`,
        input.weight,
        input.reps,
        input.rir,
        now,
        input.setId
      );
    });
  };

  const deleteSet = async (setId: number): Promise<void> => {
    await runExclusiveTransaction(db, async () => {
      const ownership = await assertSetExists(setId);

      await db.runAsync('DELETE FROM sets WHERE id = ?;', setId);

      const remaining = await db.getAllAsync<{ id: number }>(
        `SELECT id
         FROM sets
         WHERE session_exercise_id = ?
         ORDER BY set_index ASC;`,
        ownership.sessionExerciseId
      );

      for (let index = 0; index < remaining.length; index += 1) {
        const set = remaining[index];
        if (set == null) {
          continue;
        }
        await db.runAsync('UPDATE sets SET set_index = ? WHERE id = ?;', index + 1, set.id);
      }
    });
  };

  const deleteExercise = async (exerciseId: number): Promise<void> => {
    await runExclusiveTransaction(db, async () => {
      const exercise = await getExerciseById(exerciseId);
      if (exercise == null) {
        throw new Error('El ejercicio no existe.');
      }

      const inProgressSessions = await db.getFirstAsync<{ id: number }>(
        `
        SELECT se.id
        FROM session_exercises se
        INNER JOIN workout_sessions ws ON ws.id = se.session_id
        WHERE se.exercise_id = ? AND ws.status = 'active'
      `,
        exerciseId
      );

      if (inProgressSessions != null) {
        throw new Error('No se puede eliminar un ejercicio que está en una sesión activa.');
      }

      const referencingRoutines = await db.getFirstAsync<{ id: number }>(
        `
        SELECT re.routine_id
        FROM routine_exercises re
        WHERE re.exercise_id = ?
        LIMIT 1
      `,
        exerciseId
      );

      if (referencingRoutines != null) {
        throw new Error('No se puede eliminar un ejercicio usado por rutinas.');
      }

      await db.runAsync('DELETE FROM exercises WHERE id = ?;', exerciseId);
    });
  };

  const deleteRoutine = async (routineId: number): Promise<void> => {
    await runExclusiveTransaction(db, async () => {
      const routine = await getRoutineById(routineId);
      if (routine == null) {
        throw new Error('La rutina no existe.');
      }

      await db.runAsync('DELETE FROM routines WHERE id = ?;', routineId);
    });
  };

  const finishWorkoutSession = async (sessionId: number): Promise<void> => {
    await runExclusiveTransaction(db, async () => {
      const current = await db.getFirstAsync<WorkoutSessionRow>(
        `SELECT
           id,
           routine_id,
           routine_name_snapshot,
           status,
           started_at,
           completed_at,
           created_at,
           updated_at
         FROM workout_sessions
         WHERE id = ?
         LIMIT 1;`,
        sessionId
      );

      if (current == null) {
        throw new Error('No encontramos la sesión que querés finalizar.');
      }

      if (current.status !== 'active') {
        throw new Error('La sesión ya fue finalizada.');
      }

      const now = nowIso();
      await db.runAsync(
        `UPDATE workout_sessions
         SET status = 'completed', completed_at = ?, updated_at = ?
         WHERE id = ?;`,
        now,
        now,
        sessionId
      );
    });
  };

  const removeSessionExercise = async (sessionExerciseId: number): Promise<void> => {
    await runExclusiveTransaction(db, async () => {
      await assertSessionExerciseExists(sessionExerciseId);
      // Sets go with it through ON DELETE CASCADE.
      await db.runAsync('DELETE FROM session_exercises WHERE id = ?;', sessionExerciseId);
    });
  };

  const updateSessionTimes = async (input: UpdateSessionTimesInput): Promise<void> => {
    const startedMs = Date.parse(input.startedAt);
    const completedMs = Date.parse(input.completedAt);
    if (!Number.isFinite(startedMs) || !Number.isFinite(completedMs)) {
      throw new Error('La fecha u hora no es válida.');
    }
    if (completedMs <= startedMs) {
      throw new Error('La hora de fin debe ser posterior a la de inicio.');
    }

    await runExclusiveTransaction(db, async () => {
      const current = await db.getFirstAsync<SessionStatusRow>(
        'SELECT id AS session_id, status FROM workout_sessions WHERE id = ? LIMIT 1;',
        input.sessionId
      );
      if (current == null) {
        throw new Error('No encontramos el entreno.');
      }
      if (current.status !== 'completed') {
        throw new Error('Solo se pueden cambiar las horas de un entreno finalizado.');
      }

      await db.runAsync(
        `UPDATE workout_sessions
         SET started_at = ?, completed_at = ?, updated_at = ?
         WHERE id = ?;`,
        new Date(startedMs).toISOString(),
        new Date(completedMs).toISOString(),
        nowIso(),
        input.sessionId
      );
    });
  };

  /** Deletes a session of any status (discard an active one or remove a finished one) with its exercises and sets. */
  const deleteWorkoutSession = async (sessionId: number): Promise<void> => {
    await runExclusiveTransaction(db, async () => {
      const current = await db.getFirstAsync<IdRow>('SELECT id FROM workout_sessions WHERE id = ? LIMIT 1;', sessionId);
      if (current == null) {
        throw new Error('No encontramos el entreno.');
      }
      // session_exercises and sets go with it through ON DELETE CASCADE.
      await db.runAsync('DELETE FROM workout_sessions WHERE id = ?;', sessionId);
    });
  };

  /**
   * For each exercise of the session: the last completed session (any routine, never this one) that included it,
   * with its sets in order, and the heaviest set ever logged for it. Keyed by session exercise id.
   */
  const getExerciseHistoryForSession = async (sessionId: number): Promise<Record<number, ExerciseHistoryRecord>> => {
    const exercises = await db.getAllAsync<{ id: number; exercise_id: number | null }>(
      'SELECT id, exercise_id FROM session_exercises WHERE session_id = ? ORDER BY position ASC;',
      sessionId
    );

    const result: Record<number, ExerciseHistoryRecord> = {};
    for (const exercise of exercises) {
      if (exercise.exercise_id == null) {
        result[exercise.id] = { lastCompletedAt: null, lastSets: [], best: null };
        continue;
      }

      const last = await db.getFirstAsync<{ session_exercise_id: number; completed_at: string }>(
        `SELECT se.id AS session_exercise_id, ws.completed_at
         FROM session_exercises se
         INNER JOIN workout_sessions ws ON ws.id = se.session_id
         WHERE se.exercise_id = ? AND ws.status = 'completed' AND ws.completed_at IS NOT NULL AND ws.id <> ?
         ORDER BY ws.completed_at DESC, ws.id DESC
         LIMIT 1;`,
        exercise.exercise_id,
        sessionId
      );

      const lastSets =
        last == null
          ? []
          : await db.getAllAsync<{ weight: number | null; reps: number | null; rir: number | null }>(
              'SELECT weight, reps, rir FROM sets WHERE session_exercise_id = ? ORDER BY set_index ASC;',
              last.session_exercise_id
            );

      // Same ranking as listTopBestMarks.
      const best = await db.getFirstAsync<{ weight: number | null; reps: number | null; rir: number | null }>(
        `SELECT s.weight, s.reps, s.rir
         FROM sets s
         INNER JOIN session_exercises se ON se.id = s.session_exercise_id
         INNER JOIN workout_sessions ws ON ws.id = se.session_id
         WHERE se.exercise_id = ? AND ws.status = 'completed' AND ws.id <> ? AND s.weight IS NOT NULL
         ORDER BY s.weight DESC, COALESCE(s.reps, -1) DESC, COALESCE(s.rir, -1) DESC, s.id DESC
         LIMIT 1;`,
        exercise.exercise_id,
        sessionId
      );

      result[exercise.id] = {
        lastCompletedAt: last?.completed_at ?? null,
        lastSets: lastSets.map((set) => ({ weight: set.weight, reps: set.reps, rir: set.rir })),
        best: best == null ? null : { weight: best.weight, reps: best.reps, rir: best.rir }
      };
    }
    return result;
  };

  /** Saved (✓) sets out of all sets of a session; same rule as isSetCompleted in sessionLogic. */
  const getSessionSetProgress = async (sessionId: number): Promise<{ done: number; total: number }> => {
    const row = await db.getFirstAsync<{ done: number | null; total: number }>(
      `SELECT
         SUM(CASE WHEN s.completed_at IS NOT NULL OR s.updated_at <> s.created_at THEN 1 ELSE 0 END) AS done,
         COUNT(s.id) AS total
       FROM sets s
       INNER JOIN session_exercises se ON se.id = s.session_exercise_id
       WHERE se.session_id = ?;`,
      sessionId
    );
    return { done: row?.done ?? 0, total: row?.total ?? 0 };
  };

  /** Discard only: refuses a finished session, so a stale screen can never wipe a workout from the history. */
  const discardActiveSession = async (sessionId: number): Promise<void> => {
    await runExclusiveTransaction(db, async () => {
      const current = await db.getFirstAsync<SessionStatusRow>(
        'SELECT id AS session_id, status FROM workout_sessions WHERE id = ? LIMIT 1;',
        sessionId
      );
      if (current == null) {
        throw new Error('No encontramos el entreno.');
      }
      if (current.status !== 'active') {
        throw new Error('Solo se puede descartar un entreno en curso.');
      }
      await db.runAsync('DELETE FROM workout_sessions WHERE id = ?;', sessionId);
    });
  };

  return {
    addSetToSessionExercise,
    deleteWorkoutSession,
    discardActiveSession,
    getExerciseHistoryForSession,
    getSessionSetProgress,
    removeSessionExercise,
    updateSessionTimes,
    createExercise,
    deleteExercise,
    deleteRoutine,
    deleteSet,
    finishWorkoutSession,
    getActiveSessionSummary,
    getActiveWorkoutSession,
    getWorkoutSessionById,
    getDashboardSummary,
    listTopBestMarks,
    listCompletedSessions,
    getAppThemeMode,
    listExercises,
    listRoutineSummaries,
    searchExercises,
    getExerciseById,
    getRoutineById,
    saveExercise,
    saveRoutine,
    setAppThemeMode,
    startWorkoutSession,
    updateSet
  };
};
