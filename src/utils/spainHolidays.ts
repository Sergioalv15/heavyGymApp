const NATIONAL_HOLIDAYS_BY_DAY_MONTH: Record<string, string> = {
  '01-01': 'Año Nuevo',
  '01-06': 'Epifanía del Señor',
  '05-01': 'Día del Trabajador',
  '08-15': 'Asunción de la Virgen',
  '10-12': 'Fiesta Nacional de España',
  '11-01': 'Todos los Santos',
  '12-06': 'Día de la Constitución Española',
  '12-08': 'Inmaculada Concepción',
  '12-25': 'Natividad del Señor'
};

const easterSundayDate = (year: number): Date => {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;

  return new Date(year, month - 1, day);
};

const dateToDayMonthKey = (date: Date): string => {
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  return `${month}-${day}`;
};

export const getSpainNationalHoliday = (date: Date): string | null => {
  const fixedHoliday = NATIONAL_HOLIDAYS_BY_DAY_MONTH[dateToDayMonthKey(date)];
  if (fixedHoliday != null) {
    return fixedHoliday;
  }

  const easterSunday = easterSundayDate(date.getFullYear());
  const goodFriday = new Date(easterSunday);
  goodFriday.setDate(easterSunday.getDate() - 2);

  if (
    date.getFullYear() === goodFriday.getFullYear() &&
    date.getMonth() === goodFriday.getMonth() &&
    date.getDate() === goodFriday.getDate()
  ) {
    return 'Viernes Santo';
  }

  return null;
};
