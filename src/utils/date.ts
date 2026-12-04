const twoDigits = (value: number): string => value.toString().padStart(2, '0');

export const formatDateTime = (iso: string): string => {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return 'Fecha inválida';
  }

  const day = twoDigits(parsed.getDate());
  const month = twoDigits(parsed.getMonth() + 1);
  const year = parsed.getFullYear();
  const hours = twoDigits(parsed.getHours());
  const minutes = twoDigits(parsed.getMinutes());

  return `${day}/${month}/${year} ${hours}:${minutes}`;
};

export const formatTime = (iso: string): string => {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return '--:--';
  }
  return `${twoDigits(parsed.getHours())}:${twoDigits(parsed.getMinutes())}`;
};

export const toLocalDateKey = (iso: string): string => {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return 'invalid-date';
  }
  const year = parsed.getFullYear();
  const month = twoDigits(parsed.getMonth() + 1);
  const day = twoDigits(parsed.getDate());
  return `${year}-${month}-${day}`;
};

export const dateKeyToDate = (dateKey: string): Date | null => {
  const [yearString, monthString, dayString] = dateKey.split('-');
  const year = Number(yearString);
  const month = Number(monthString);
  const day = Number(dayString);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }

  const result = new Date(year, month - 1, day);
  if (Number.isNaN(result.getTime())) {
    return null;
  }

  return result;
};

export const monthKeyFromDate = (date: Date): string => `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}`;

export const startOfMonth = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), 1);

export const addMonths = (date: Date, offset: number): Date =>
  new Date(date.getFullYear(), date.getMonth() + offset, 1);

export const addDays = (date: Date, offset: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + offset);
  return result;
};

export const startOfWeek = (date: Date): Date => {
  const result = new Date(date);
  const day = result.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  result.setDate(result.getDate() + diff);
  return new Date(result.getFullYear(), result.getMonth(), result.getDate());
};

export const formatMonthTitle = (date: Date): string =>
  new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(date);

export const formatDateLabel = (dateKey: string): string => {
  const date = dateKeyToDate(dateKey);
  if (date == null) {
    return 'Fecha inválida';
  }
  return new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(
    date
  );
};

export const formatDurationMinutes = (minutes: number): string => {
  if (!Number.isFinite(minutes) || minutes < 0) {
    return '0 min';
  }

  const wholeMinutes = Math.floor(minutes);
  const hours = Math.floor(wholeMinutes / 60);
  const remaining = wholeMinutes % 60;

  if (hours === 0) {
    return `${remaining} min`;
  }

  if (remaining === 0) {
    return `${hours} h`;
  }

  return `${hours} h ${remaining} min`;
};

/** Whole seconds elapsed from `startIso` to `nowMs`; 0 for an invalid ISO or a future start. */
export const elapsedSecondsSince = (startIso: string, nowMs: number): number => {
  const start = new Date(startIso).getTime();
  if (Number.isNaN(start) || !Number.isFinite(nowMs)) {
    return 0;
  }
  return Math.max(0, Math.floor((nowMs - start) / 1000));
};

/** Session timer text: `mm:ss` under an hour, `h:mm:ss` from 60 minutes on. Invalid or negative → `00:00`. */
export const formatElapsed = (totalSeconds: number): string => {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return '00:00';
  }
  const whole = Math.floor(totalSeconds);
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const seconds = whole % 60;
  if (hours === 0) {
    return `${twoDigits(minutes)}:${twoDigits(seconds)}`;
  }
  return `${hours}:${twoDigits(minutes)}:${twoDigits(seconds)}`;
};
