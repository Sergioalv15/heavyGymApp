import {
  addMonths,
  dateKeyToDate,
  elapsedSecondsSince,
  formatDateLabel,
  formatDateTime,
  formatDurationMinutes,
  formatElapsed,
  formatMonthTitle,
  formatTime,
  monthKeyFromDate,
  startOfMonth,
  toLocalDateKey
} from './date';

describe('date utils', () => {
  describe('formatDateTime', () => {
    it('formatea ISO válida como dd/mm/yyyy hh:mm', () => {
      // 2024-01-05 14:30 local
      const date = new Date(2024, 0, 5, 14, 30, 0);
      expect(formatDateTime(date.toISOString())).toMatch(/^05\/01\/2024 \d{2}:\d{2}$/);
    });

    it('devuelve mensaje claro ante ISO inválida', () => {
      expect(formatDateTime('not-a-date')).toBe('Fecha inválida');
    });
  });

  describe('formatTime', () => {
    it('formatea hora:minuto con padding', () => {
      const date = new Date(2024, 5, 1, 9, 5, 0);
      expect(formatTime(date.toISOString())).toMatch(/^\d{2}:\d{2}$/);
    });

    it('devuelve --:-- ante ISO inválida', () => {
      expect(formatTime('not-a-date')).toBe('--:--');
    });
  });

  describe('toLocalDateKey', () => {
    it('genera clave yyyy-mm-dd a partir de ISO', () => {
      const date = new Date(2024, 8, 9, 10, 0, 0);
      expect(toLocalDateKey(date.toISOString())).toBe('2024-09-09');
    });

    it('devuelve invalid-date ante ISO inválida', () => {
      expect(toLocalDateKey('not-a-date')).toBe('invalid-date');
    });
  });

  describe('dateKeyToDate', () => {
    it('parsea clave válida a Date local', () => {
      const result = dateKeyToDate('2024-03-15');
      expect(result).not.toBeNull();
      expect(result?.getFullYear()).toBe(2024);
      expect(result?.getMonth()).toBe(2);
      expect(result?.getDate()).toBe(15);
    });

    it('devuelve null ante clave inválida', () => {
      expect(dateKeyToDate('xx-yy-zz')).toBeNull();
      expect(dateKeyToDate('')).toBeNull();
    });
  });

  describe('monthKeyFromDate', () => {
    it('genera clave yyyy-mm', () => {
      expect(monthKeyFromDate(new Date(2024, 0, 1))).toBe('2024-01');
      expect(monthKeyFromDate(new Date(2024, 11, 1))).toBe('2024-12');
    });
  });

  describe('startOfMonth', () => {
    it('devuelve el primer día del mes', () => {
      const result = startOfMonth(new Date(2024, 5, 15));
      expect(result.getFullYear()).toBe(2024);
      expect(result.getMonth()).toBe(5);
      expect(result.getDate()).toBe(1);
    });
  });

  describe('addMonths', () => {
    it('suma meses hacia adelante', () => {
      const result = addMonths(new Date(2024, 0, 1), 3);
      expect(result.getMonth()).toBe(3);
      expect(result.getDate()).toBe(1);
    });

    it('resta meses', () => {
      const result = addMonths(new Date(2024, 5, 1), -2);
      expect(result.getMonth()).toBe(3);
    });

    it('cruza el año correctamente', () => {
      const result = addMonths(new Date(2024, 11, 1), 1);
      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(0);
    });
  });

  describe('formatMonthTitle', () => {
    it('devuelve un título legible en es-ES', () => {
      const result = formatMonthTitle(new Date(2024, 0, 1));
      expect(result.toLowerCase()).toContain('enero');
      expect(result).toContain('2024');
    });
  });

  describe('formatDateLabel', () => {
    it('devuelve etiqueta legible para fecha válida', () => {
      const result = formatDateLabel('2024-03-15');
      expect(result.toLowerCase()).toContain('marzo');
      expect(result).toContain('2024');
    });

    it('devuelve mensaje claro ante clave inválida', () => {
      expect(formatDateLabel('xx-yy-zz')).toBe('Fecha inválida');
    });
  });

  describe('formatDurationMinutes', () => {
    it('devuelve 0 min ante negativos o NaN', () => {
      expect(formatDurationMinutes(-5)).toBe('0 min');
      expect(formatDurationMinutes(Number.NaN)).toBe('0 min');
      expect(formatDurationMinutes(Number.POSITIVE_INFINITY)).toBe('0 min');
    });

    it('muestra solo minutos si menos de 1 hora', () => {
      expect(formatDurationMinutes(0)).toBe('0 min');
      expect(formatDurationMinutes(45)).toBe('45 min');
      expect(formatDurationMinutes(59)).toBe('59 min');
    });

    it('muestra solo horas si es múltiplo exacto', () => {
      expect(formatDurationMinutes(60)).toBe('1 h');
      expect(formatDurationMinutes(120)).toBe('2 h');
    });

    it('muestra horas y minutos para casos mixtos', () => {
      expect(formatDurationMinutes(75)).toBe('1 h 15 min');
      expect(formatDurationMinutes(135)).toBe('2 h 15 min');
    });

    it('trunca decimales con Math.floor', () => {
      expect(formatDurationMinutes(45.9)).toBe('45 min');
    });
  });

  describe('formatElapsed', () => {
    it('formatea menos de una hora como mm:ss con padding', () => {
      expect(formatElapsed(0)).toBe('00:00');
      expect(formatElapsed(5)).toBe('00:05');
      expect(formatElapsed(65)).toBe('01:05');
      expect(formatElapsed(3599)).toBe('59:59');
    });

    it('agrega horas a partir de 60 minutos como h:mm:ss', () => {
      expect(formatElapsed(3600)).toBe('1:00:00');
      expect(formatElapsed(3725)).toBe('1:02:05');
      expect(formatElapsed(36000)).toBe('10:00:00');
    });

    it('trunca decimales y trata negativos o no finitos como 00:00', () => {
      expect(formatElapsed(59.9)).toBe('00:59');
      expect(formatElapsed(-10)).toBe('00:00');
      expect(formatElapsed(Number.NaN)).toBe('00:00');
      expect(formatElapsed(Number.POSITIVE_INFINITY)).toBe('00:00');
    });
  });

  describe('elapsedSecondsSince', () => {
    it('devuelve los segundos enteros transcurridos desde el ISO', () => {
      const start = new Date(2024, 0, 1, 10, 0, 0);
      expect(elapsedSecondsSince(start.toISOString(), start.getTime() + 90_500)).toBe(90);
    });

    it('devuelve 0 si el inicio es futuro o el ISO es inválido', () => {
      const start = new Date(2024, 0, 1, 10, 0, 0);
      expect(elapsedSecondsSince(start.toISOString(), start.getTime() - 5_000)).toBe(0);
      expect(elapsedSecondsSince('not-a-date', Date.now())).toBe(0);
    });
  });
});
