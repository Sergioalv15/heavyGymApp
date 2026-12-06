import type { SQLiteDatabase } from 'expo-sqlite';

import { schemaSql } from './schema';

const DATABASE_VERSION = 1;

type UserVersionRow = {
  user_version: number;
};

type TableInfoRow = {
  name: string;
};

const hasColumn = async (db: SQLiteDatabase, tableName: string, columnName: string): Promise<boolean> => {
  const rows = await db.getAllAsync<TableInfoRow>(`PRAGMA table_info(${tableName});`);
  return rows.some((row) => row.name === columnName);
};

const ensureExercisesMuscleGroup = async (db: SQLiteDatabase): Promise<void> => {
  const muscleGroupExists = await hasColumn(db, 'exercises', 'muscle_group');
  if (!muscleGroupExists) {
    await db.execAsync('ALTER TABLE exercises ADD COLUMN muscle_group TEXT;');
  }
};

const ensureAppSettingsTable = async (db: SQLiteDatabase): Promise<void> => {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
};

const ensureIndexes = async (db: SQLiteDatabase): Promise<void> => {
  await db.execAsync(
    'CREATE INDEX IF NOT EXISTS idx_exercises_muscle_group ON exercises(muscle_group);'
  );
};

const ensureWorkoutSessionRoutineSnapshot = async (db: SQLiteDatabase): Promise<void> => {
  const routineNameSnapshotExists = await hasColumn(db, 'workout_sessions', 'routine_name_snapshot');
  if (!routineNameSnapshotExists) {
    await db.execAsync('ALTER TABLE workout_sessions ADD COLUMN routine_name_snapshot TEXT;');
  }
};

const tableExists = async (db: SQLiteDatabase, tableName: string): Promise<boolean> => {
  const row = await db.getFirstAsync<TableInfoRow>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?;",
    tableName
  );
  return row != null;
};

/** Removes routine blocks that point to a routine or exercise that no longer exists. Idempotent. */
const cleanupOrphanRoutineExercises = async (db: SQLiteDatabase): Promise<void> => {
  const [hasRoutineExercises, hasRoutines, hasExercises] = await Promise.all([
    tableExists(db, 'routine_exercises'),
    tableExists(db, 'routines'),
    tableExists(db, 'exercises')
  ]);
  if (!hasRoutineExercises || !hasRoutines || !hasExercises) {
    return;
  }
  await db.execAsync(`
    DELETE FROM routine_exercises
    WHERE routine_id NOT IN (SELECT id FROM routines)
       OR exercise_id NOT IN (SELECT id FROM exercises);
  `);
};

export const initDatabase = async (db: SQLiteDatabase): Promise<void> => {
  // foreign_keys is a per-connection setting: it must be enabled on every launch, not only on first run.
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await cleanupOrphanRoutineExercises(db);

  const currentVersionRow = await db.getFirstAsync<UserVersionRow>('PRAGMA user_version;');
  let currentVersion = currentVersionRow?.user_version ?? 0;

  if (currentVersion === 0) {
    await db.execAsync(schemaSql);
    currentVersion = 1;
  }

  if (currentVersion <= 1) {
    await ensureExercisesMuscleGroup(db);
    await ensureAppSettingsTable(db);
    await ensureWorkoutSessionRoutineSnapshot(db);
    await ensureIndexes(db);
  }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION};`);
};
