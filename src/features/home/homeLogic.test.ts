import {
  countSessionsInWeek,
  formatBestMarkDetail,
  formatBestMarkValue,
  formatCount,
  formatStepsValue,
  formatTodayLabel,
  isFreshInstall
} from './homeLogic';

const at = (year: number, month: number, day: number, hour = 10): string =>
  new Date(year, month - 1, day, hour, 0, 0).toISOString();

describe('countSessionsInWeek', () => {
  // Thursday 2026-12-03; its week runs Monday 2026-11-30 → Sunday 2026-12-06.
  const now = new Date(2026, 11, 3, 12, 0, 0);

  it('counts sessions completed from Monday 00:00 to Sunday 23:59 of the current week', () => {
    const sessions = [
      { completedAt: new Date(2026, 10, 30, 0, 0, 0).toISOString() },
      { completedAt: at(2026, 12, 2) },
      { completedAt: new Date(2026, 11, 6, 23, 59, 0).toISOString() },
      { completedAt: new Date(2026, 10, 29, 23, 59, 0).toISOString() },
      { completedAt: at(2026, 12, 7) }
    ];
    expect(countSessionsInWeek(sessions, now)).toBe(3);
  });

  it('is 0 with no sessions and ignores invalid dates', () => {
    expect(countSessionsInWeek([], now)).toBe(0);
    expect(countSessionsInWeek([{ completedAt: 'nope' }], now)).toBe(0);
  });
});

describe('formatCount / formatStepsValue', () => {
  it('groups thousands with dots', () => {
    expect(formatCount(0)).toBe('0');
    expect(formatCount(999)).toBe('999');
    expect(formatCount(12345)).toBe('12.345');
    expect(formatCount(1234567)).toBe('1.234.567');
  });

  it('shows an ellipsis while loading, a dash without data and grouped steps otherwise', () => {
    expect(formatStepsValue(null, true)).toBe('…');
    expect(formatStepsValue(null, false)).toBe('—');
    expect(formatStepsValue(8450, false)).toBe('8.450');
  });
});

describe('best marks', () => {
  it('formats the weight and the detail line with dashes for missing values', () => {
    expect(formatBestMarkValue({ weight: 82.5 })).toBe('82.5 kg');
    expect(formatBestMarkDetail({ reps: 8, rir: 2 })).toBe('8 reps · 2 RIR');
    expect(formatBestMarkDetail({ reps: null, rir: null })).toBe('— reps · — RIR');
  });
});

describe('isFreshInstall', () => {
  const empty = { exercisesCount: 0, routinesCount: 0, completedSessionsCount: 0, activeSessionId: null };

  it('is true only when nothing has been created yet', () => {
    expect(isFreshInstall(empty)).toBe(true);
    expect(isFreshInstall({ ...empty, exercisesCount: 1 })).toBe(false);
    expect(isFreshInstall({ ...empty, routinesCount: 1 })).toBe(false);
    expect(isFreshInstall({ ...empty, completedSessionsCount: 1 })).toBe(false);
    expect(isFreshInstall({ ...empty, activeSessionId: 4 })).toBe(false);
  });
});

describe('formatTodayLabel', () => {
  it('capitalizes the long Spanish weekday and date', () => {
    expect(formatTodayLabel(new Date(2026, 11, 3))).toBe('Jueves, 3 de diciembre');
  });
});
