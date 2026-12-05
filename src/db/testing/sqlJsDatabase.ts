import initSqlJs from 'sql.js/dist/sql-asm.js';
import type { SQLiteDatabase } from 'expo-sqlite';

import { initDatabase } from '@/src/db/migrations';

type Params = (string | number | null)[];

const toParams = (args: unknown[]): Params =>
  (args.length === 1 && Array.isArray(args[0]) ? args[0] : args) as Params;

/**
 * Test-only adapter: a real in-memory SQLite (sql.js, pure wasm) behind the subset of the
 * expo-sqlite async API the repository uses. Runs on Node 20 (CI) without native modules.
 */
export const createTestDatabase = async (): Promise<{
  db: SQLiteDatabase;
  count: (sql: string, ...args: Params) => number;
}> => {
  // asm.js build: no .wasm file to locate, works in any Jest environment.
  const SQL = await initSqlJs();
  const raw = new SQL.Database();

  const all = (sql: string, args: unknown[]): Record<string, unknown>[] => {
    const statement = raw.prepare(sql);
    try {
      statement.bind(toParams(args));
      const rows: Record<string, unknown>[] = [];
      while (statement.step()) {
        rows.push(statement.getAsObject());
      }
      return rows;
    } finally {
      statement.free();
    }
  };

  // SAFETY: the repository and initDatabase only call execAsync, getAllAsync, getFirstAsync and runAsync,
  // which this object implements with the same argument and result shapes as expo-sqlite.
  const db = {
    execAsync: async (sql: string) => {
      raw.exec(sql);
    },
    getAllAsync: async (sql: string, ...args: unknown[]) => all(sql, args),
    getFirstAsync: async (sql: string, ...args: unknown[]) => all(sql, args)[0] ?? null,
    runAsync: async (sql: string, ...args: unknown[]) => {
      raw.run(sql, toParams(args));
      const changes = raw.getRowsModified();
      const lastInsertRowId = Number(raw.exec('SELECT last_insert_rowid();')[0]?.values[0]?.[0] ?? 0);
      return { lastInsertRowId, changes };
    }
  } as unknown as SQLiteDatabase;

  await initDatabase(db);

  const count = (sql: string, ...args: Params): number => Number(Object.values(all(sql, args)[0] ?? {})[0] ?? 0);

  return { db, count };
};
