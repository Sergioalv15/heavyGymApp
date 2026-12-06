import { parseSessionTimeFields, toSessionTimeFields } from './sessionTimes';

const local = (y: number, m: number, d: number, h: number, min: number): string =>
  new Date(y, m - 1, d, h, min).toISOString();

describe('toSessionTimeFields', () => {
  it('shows the stored start and end as local DD/MM/AAAA and HH:MM', () => {
    expect(toSessionTimeFields(local(2026, 11, 30, 7, 5), local(2026, 11, 30, 8, 20))).toEqual({
      date: '30/11/2026',
      start: '07:05',
      end: '08:20'
    });
  });
});

describe('parseSessionTimeFields (S4)', () => {
  it('builds ISO start and end on the given day', () => {
    expect(parseSessionTimeFields({ date: '30/11/2026', start: '17:00', end: '18:15' })).toEqual({
      ok: true,
      startedAt: local(2026, 11, 30, 17, 0),
      completedAt: local(2026, 11, 30, 18, 15),
      endsNextDay: false
    });
  });

  it('accepts single-digit day, month and hour', () => {
    expect(parseSessionTimeFields({ date: '1/2/2026', start: '7:00', end: '8:30' })).toEqual({
      ok: true,
      startedAt: local(2026, 2, 1, 7, 0),
      completedAt: local(2026, 2, 1, 8, 30),
      endsNextDay: false
    });
  });

  it.each(['30-11-2026', '31/02/2026', '00/01/2026', '2026/11/30', ''])('rejects the date "%s"', (date) => {
    expect(parseSessionTimeFields({ date, start: '17:00', end: '18:00' })).toEqual({
      ok: false,
      message: 'Escribe la fecha como DD/MM/AAAA.'
    });
  });

  it.each([
    ['24:00', '18:00'],
    ['17:60', '18:00'],
    ['17', '18:00'],
    ['17:00', '']
  ])('rejects the times %s - %s', (start, end) => {
    expect(parseSessionTimeFields({ date: '30/11/2026', start, end })).toEqual({
      ok: false,
      message: 'Escribe las horas como HH:MM.'
    });
  });

  it('rejects an end equal to the start', () => {
    expect(parseSessionTimeFields({ date: '30/11/2026', start: '18:00', end: '18:00' })).toEqual({
      ok: false,
      message: 'La hora de fin debe ser posterior a la de inicio.'
    });
  });

  it('an end earlier than the start finishes the next day (crossing midnight)', () => {
    expect(parseSessionTimeFields({ date: '30/11/2026', start: '23:30', end: '00:45' })).toEqual({
      ok: true,
      startedAt: local(2026, 11, 30, 23, 30),
      completedAt: local(2026, 12, 1, 0, 45),
      endsNextDay: true
    });
  });

  it('crossing midnight also rolls month and year', () => {
    expect(parseSessionTimeFields({ date: '31/12/2026', start: '23:00', end: '00:10' })).toEqual({
      ok: true,
      startedAt: local(2026, 12, 31, 23, 0),
      completedAt: local(2027, 1, 1, 0, 10),
      endsNextDay: true
    });
  });
});
