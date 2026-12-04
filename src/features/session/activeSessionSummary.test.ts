import type { SQLiteDatabase } from 'expo-sqlite';

import { createGymRepository } from '@/src/db/gymRepository';

/** Minimal fake database: only getFirstAsync is used by getActiveSessionSummary. */
const fakeDb = (row: unknown) => {
  const getFirstAsync = jest.fn().mockResolvedValue(row);
  const getAllAsync = jest.fn().mockResolvedValue([]);
  const db = { getFirstAsync, getAllAsync } as unknown as SQLiteDatabase;
  return { db, getFirstAsync, getAllAsync };
};

describe('repository.getActiveSessionSummary', () => {
  it('maps the active session row to { id, routineName, startedAt } with a single query', async () => {
    const { db, getFirstAsync, getAllAsync } = fakeDb({
      id: 41,
      routine_name_snapshot: 'Torso A',
      started_at: '2026-12-04T10:00:00.000Z'
    });

    await expect(createGymRepository(db).getActiveSessionSummary()).resolves.toEqual({
      id: 41,
      routineName: 'Torso A',
      startedAt: '2026-12-04T10:00:00.000Z'
    });
    expect(getFirstAsync).toHaveBeenCalledTimes(1);
    expect(String(getFirstAsync.mock.calls[0]?.[0])).toContain("status = 'active'");
    expect(getAllAsync).not.toHaveBeenCalled();
  });

  it('keeps a null routine name', async () => {
    const { db } = fakeDb({ id: 7, routine_name_snapshot: null, started_at: '2026-12-04T10:00:00.000Z' });
    await expect(createGymRepository(db).getActiveSessionSummary()).resolves.toEqual({
      id: 7,
      routineName: null,
      startedAt: '2026-12-04T10:00:00.000Z'
    });
  });

  it('returns null when no session is active', async () => {
    const { db } = fakeDb(null);
    await expect(createGymRepository(db).getActiveSessionSummary()).resolves.toBeNull();
  });
});
