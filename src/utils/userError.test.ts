import { toUserMessage } from './userError';

describe('toUserMessage', () => {
  const fallback = 'No se pudo completar la acción.';

  it('devuelve fallback cuando el error no es Error', () => {
    expect(toUserMessage('algo', fallback)).toBe(fallback);
    expect(toUserMessage(null, fallback)).toBe(fallback);
    expect(toUserMessage(undefined, fallback)).toBe(fallback);
    expect(toUserMessage(42, fallback)).toBe(fallback);
    expect(toUserMessage({}, fallback)).toBe(fallback);
  });

  it('devuelve fallback cuando el mensaje está vacío', () => {
    expect(toUserMessage(new Error(''), fallback)).toBe(fallback);
    expect(toUserMessage(new Error('   '), fallback)).toBe(fallback);
  });

  describe('constraints de SQLite', () => {
    it('mapea UNIQUE constraint failed', () => {
      const error = new Error('UNIQUE constraint failed: exercises.name');
      expect(toUserMessage(error, fallback)).toBe('Ya existe un registro con esos datos. Revisá y volvé a intentar.');
    });

    it('mapea NOT NULL constraint failed', () => {
      const error = new Error('NOT NULL constraint failed: routines.name');
      expect(toUserMessage(error, fallback)).toBe('Faltan datos obligatorios para completar esta acción.');
    });

    it('mapea FOREIGN KEY constraint failed', () => {
      const error = new Error('FOREIGN KEY constraint failed');
      expect(toUserMessage(error, fallback)).toBe(
        'No pudimos relacionar correctamente estos datos. Reintentá desde la pantalla anterior.'
      );
    });

    it('mapea CHECK constraint failed', () => {
      const error = new Error('CHECK constraint failed: sets');
      expect(toUserMessage(error, fallback)).toBe(
        'Algún valor está fuera del rango permitido. Revisá los datos cargados.'
      );
    });
  });

  describe('errores de disco / base', () => {
    it('mapea database is locked', () => {
      const error = new Error('database is locked');
      expect(toUserMessage(error, fallback)).toBe(
        'La app no pudo acceder a tus datos en este momento. Cerrala por completo y volvé a abrirla.'
      );
    });

    it('mapea disk I/O error', () => {
      const error = new Error('disk I/O error');
      expect(toUserMessage(error, fallback)).toBe('No hay espacio suficiente en el dispositivo para guardar cambios.');
    });

    it('mapea database or disk is full', () => {
      const error = new Error('database or disk is full');
      expect(toUserMessage(error, fallback)).toBe('No hay espacio suficiente en el dispositivo para guardar cambios.');
    });

    it('mapea malformed / corrupt', () => {
      expect(toUserMessage(new Error('database disk image is malformed'), fallback)).toBe(
        'Detectamos un problema en los datos guardados. Evitá seguir editando y hacé una copia de seguridad si es posible.'
      );
      expect(toUserMessage(new Error('database is corrupt'), fallback)).toBe(
        'Detectamos un problema en los datos guardados. Evitá seguir editando y hacé una copia de seguridad si es posible.'
      );
    });
  });

  describe('errores de negocio ya en español', () => {
    const businessMessages = [
      'Ya existe una sesión activa. Finalízala o descártala antes de iniciar otra.',
      'No se puede modificar una sesión ya finalizada.',
      'La sesión ya fue finalizada.',
      'No encontramos la sesión que querés finalizar.',
      'No encontramos el ejercicio dentro de la sesión activa.',
      'No encontramos la serie solicitada.',
      'No encontramos la rutina seleccionada.',
      'No se puede iniciar una sesión con una rutina vacía.',
      'El nombre de la rutina es obligatorio.',
      'La rutina debe incluir al menos un ejercicio.',
      'La rutina contiene un ejercicio inválido.',
      'La sesión contiene un ejercicio inválido.',
      'El peso debe ser un número válido.',
      'Las repeticiones deben ser un número entero.',
      'El RIR debe ser un número válido.',
      'No encontramos el ejercicio dentro de la sesión.',
      'No encontramos el entreno.',
      'Solo se puede descartar un entreno en curso.',
      'La fecha u hora no es válida.',
      'La hora de fin debe ser posterior a la de inicio.',
      'Solo se pueden cambiar las horas de un entreno finalizado.'
    ];

    it.each(businessMessages)('respeta literalmente "%s"', (message) => {
      expect(toUserMessage(new Error(message), fallback)).toBe(message);
    });
  });

  describe('errores desconocidos', () => {
    it('devuelve el fallback ante mensajes técnicos no mapeados', () => {
      expect(toUserMessage(new Error('SyntaxError: Unexpected token < in JSON at position 0'), fallback)).toBe(
        fallback
      );
      expect(toUserMessage(new Error('TypeError: undefined is not a function'), fallback)).toBe(fallback);
      expect(toUserMessage(new Error('ReferenceError: variable is not defined'), fallback)).toBe(fallback);
    });
  });
});
