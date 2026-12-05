/** Editable start/end of a finished session, as typed by the user (local time). */
export type SessionTimeFields = {
  /** DD/MM/AAAA */
  date: string;
  /** HH:MM */
  start: string;
  /** HH:MM */
  end: string;
};

export type ParsedSessionTimes =
  | { ok: true; startedAt: string; completedAt: string; endsNextDay: boolean }
  | { ok: false; message: string };

const pad = (value: number): string => String(value).padStart(2, '0');

const formatTimeField = (date: Date): string => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

export const toSessionTimeFields = (startedAt: string, completedAt: string): SessionTimeFields => {
  const start = new Date(startedAt);
  return {
    date: `${pad(start.getDate())}/${pad(start.getMonth() + 1)}/${start.getFullYear()}`,
    start: formatTimeField(start),
    end: formatTimeField(new Date(completedAt))
  };
};

const parseDate = (value: string): { year: number; month: number; day: number } | null => {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim());
  if (match == null) return null;
  const [day, month, year] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const check = new Date(year, month - 1, day);
  // Rejects overflowing days such as 31/02, which Date would roll into March.
  if (check.getFullYear() !== year || check.getMonth() !== month - 1 || check.getDate() !== day) return null;
  return { year, month, day };
};

const parseTime = (value: string): { hours: number; minutes: number } | null => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (match == null) return null;
  const [hours, minutes] = [Number(match[1]), Number(match[2])];
  if (hours > 23 || minutes > 59) return null;
  return { hours, minutes };
};

/** The start falls on the given day; an end earlier than the start is on the next day (crossing midnight). */
export const parseSessionTimeFields = (fields: SessionTimeFields): ParsedSessionTimes => {
  const date = parseDate(fields.date);
  if (date == null) return { ok: false, message: 'Escribe la fecha como DD/MM/AAAA.' };

  const start = parseTime(fields.start);
  const end = parseTime(fields.end);
  if (start == null || end == null) return { ok: false, message: 'Escribe las horas como HH:MM.' };

  const startedAt = new Date(date.year, date.month - 1, date.day, start.hours, start.minutes);
  const startMinutes = start.hours * 60 + start.minutes;
  const endMinutes = end.hours * 60 + end.minutes;
  if (endMinutes === startMinutes) {
    return { ok: false, message: 'La hora de fin debe ser posterior a la de inicio.' };
  }

  const endsNextDay = endMinutes < startMinutes;
  // Date rolls day 31+1 into the next month/year by itself.
  const endDay = endsNextDay ? date.day + 1 : date.day;
  const completedAt = new Date(date.year, date.month - 1, endDay, end.hours, end.minutes);

  return { ok: true, startedAt: startedAt.toISOString(), completedAt: completedAt.toISOString(), endsNextDay };
};
