import {
  buildFortnightCells,
  fortnightHasSessions,
  fortnightStartFor,
  formatFortnightTitle,
  formatSessionCount,
  formatSessionRowDate,
  formatSetLine,
  groupSessionsByDay,
  groupSessionsByMonth,
  isInFortnight,
  resolveFortnightStart,
  shiftFortnight
} from './historyLogic';

/** Local-time ISO-ish string so date keys do not depend on the machine time zone. */
const at = (year: number, month: number, day: number, hour = 10): string =>
  new Date(year, month - 1, day, hour, 0, 0).toISOString();

const session = (id: number, completedAt: string, routine: string | null = 'Torso') => ({
  id,
  routineNameSnapshot: routine,
  startedAt: completedAt,
  completedAt,
  durationMinutes: 60
});

const localDate = (year: number, month: number, day: number): Date => new Date(year, month - 1, day);

describe('fortnightStartFor', () => {
  it("starts on the Monday of the week before the anchor's week, so the anchor sits in the second row", () => {
    // Thursday 2026-12-03 → its week starts Monday 2026-11-30 → fortnight starts Monday 2026-11-23.
    expect(fortnightStartFor(localDate(2026, 12, 3))).toEqual(localDate(2026, 11, 23));
  });

  it('treats Sunday as the last day of its week', () => {
    // Sunday 2026-12-06 belongs to the week of Monday 2026-11-30.
    expect(fortnightStartFor(localDate(2026, 12, 6))).toEqual(localDate(2026, 11, 23));
  });
});

describe('isInFortnight / shiftFortnight', () => {
  const start = localDate(2026, 11, 23);

  it('includes the first and the 14th day and excludes the 15th', () => {
    expect(isInFortnight(start, new Date(2026, 10, 23, 0, 0))).toBe(true);
    expect(isInFortnight(start, new Date(2026, 11, 6, 23, 59))).toBe(true);
    expect(isInFortnight(start, new Date(2026, 11, 7, 0, 0))).toBe(false);
    expect(isInFortnight(start, new Date(2026, 10, 22, 23, 59))).toBe(false);
  });

  it('moves by whole fortnights', () => {
    expect(shiftFortnight(start, 1)).toEqual(localDate(2026, 12, 7));
    expect(shiftFortnight(start, -1)).toEqual(localDate(2026, 11, 9));
  });

  it('detects sessions inside the range only', () => {
    expect(fortnightHasSessions(start, [session(1, at(2026, 12, 1))])).toBe(true);
    expect(fortnightHasSessions(start, [session(1, at(2026, 12, 10))])).toBe(false);
    expect(fortnightHasSessions(start, [])).toBe(false);
  });
});

describe('resolveFortnightStart', () => {
  const today = localDate(2026, 12, 4);
  const latest = session(2, at(2026, 11, 12));
  const older = session(1, at(2026, 10, 20));

  it('on first load anchors to the latest completed session', () => {
    expect(
      resolveFortnightStart({ current: null, previousSessions: [], nextSessions: [latest, older], today })
    ).toEqual(fortnightStartFor(new Date(latest.completedAt)));
  });

  it('on first load without sessions anchors to today', () => {
    expect(resolveFortnightStart({ current: null, previousSessions: [], nextSessions: [], today })).toEqual(
      fortnightStartFor(today)
    );
  });

  it('keeps the fortnight the user navigated to when a refocus reloads the same data', () => {
    const navigated = fortnightStartFor(new Date(older.completedAt));
    const result = resolveFortnightStart({
      current: navigated,
      previousSessions: [latest, older],
      nextSessions: [latest, older],
      today
    });
    expect(result).toBe(navigated);
  });

  it('keeps an empty fortnight the user navigated to (it never had data, so it did not lose any)', () => {
    const emptyRange = localDate(2026, 9, 7);
    const result = resolveFortnightStart({
      current: emptyRange,
      previousSessions: [latest, older],
      nextSessions: [latest, older, session(3, at(2026, 12, 2))],
      today
    });
    expect(result).toBe(emptyRange);
  });

  it('re-anchors to the latest session when the shown fortnight no longer contains data', () => {
    const navigated = fortnightStartFor(new Date(older.completedAt));
    const result = resolveFortnightStart({
      current: navigated,
      previousSessions: [latest, older],
      nextSessions: [latest],
      today
    });
    expect(result).toEqual(fortnightStartFor(new Date(latest.completedAt)));
  });

  it('re-anchors to today when the last session disappears', () => {
    const navigated = fortnightStartFor(new Date(latest.completedAt));
    const result = resolveFortnightStart({ current: navigated, previousSessions: [latest], nextSessions: [], today });
    expect(result).toEqual(fortnightStartFor(today));
  });
});

describe('groupSessionsByDay', () => {
  it('groups by local date key and sorts each day oldest first', () => {
    const late = session(2, at(2026, 12, 1, 19));
    const early = session(1, at(2026, 12, 1, 8));
    const other = session(3, at(2026, 12, 2, 9));
    const map = groupSessionsByDay([late, other, early]);
    expect(map.get('2026-12-01')?.map((item) => item.id)).toEqual([1, 2]);
    expect(map.get('2026-12-02')?.map((item) => item.id)).toEqual([3]);
  });
});

describe('buildFortnightCells', () => {
  it('returns 14 consecutive days with counts, today flag and holidays', () => {
    const start = localDate(2026, 11, 30);
    const byDay = groupSessionsByDay([session(1, at(2026, 12, 1)), session(2, at(2026, 12, 1, 18))]);
    const cells = buildFortnightCells(start, byDay, '2026-12-04');
    expect(cells).toHaveLength(14);
    expect(cells[0]).toMatchObject({ dateKey: '2026-11-30', dayNumber: 30, sessionCount: 0, isToday: false });
    expect(cells[1]).toMatchObject({ dateKey: '2026-12-01', dayNumber: 1, sessionCount: 2 });
    expect(cells[4]).toMatchObject({ dateKey: '2026-12-04', isToday: true });
    expect(cells[6]).toMatchObject({ dateKey: '2026-12-06', holiday: 'Día de la Constitución Española' });
    expect(cells[13]?.dateKey).toBe('2026-12-13');
  });
});

describe('groupSessionsByMonth', () => {
  it('keeps the newest-first order and titles each month', () => {
    const sections = groupSessionsByMonth([
      session(3, at(2026, 12, 2)),
      session(2, at(2026, 11, 28)),
      session(1, at(2026, 11, 3))
    ]);
    expect(sections.map((section) => section.title)).toEqual(['Diciembre de 2026', 'Noviembre de 2026']);
    expect(sections[1]?.data.map((item) => item.id)).toEqual([2, 1]);
  });

  it('returns no sections for no sessions', () => {
    expect(groupSessionsByMonth([])).toEqual([]);
  });
});

describe('formatting', () => {
  it('formats the fortnight range', () => {
    expect(formatFortnightTitle(localDate(2026, 11, 23))).toBe('23 nov — 6 dic');
  });

  it('formats a session row date with weekday, day, month and time', () => {
    expect(formatSessionRowDate(new Date(2026, 11, 3, 18, 5).toISOString())).toBe('jue 3 dic · 18:05');
    expect(formatSessionRowDate('nope')).toBe('Fecha no disponible');
  });

  it('pluralizes the session count', () => {
    expect(formatSessionCount(1)).toBe('1 entrenamiento');
    expect(formatSessionCount(3)).toBe('3 entrenamientos');
  });

  it('formats a set with dashes for missing values', () => {
    expect(formatSetLine({ weight: 80, reps: 8, rir: 2 })).toBe('80 kg · 8 reps · 2 RIR');
    expect(formatSetLine({ weight: null, reps: 10, rir: null })).toBe('— kg · 10 reps · — RIR');
  });
});
