/**
 * Mapeador de errores a mensajes legibles para el usuario.
 *
 * Cubre dos familias:
 *
 * 1. Errores de SQLite que pueden filtrarse desde la capa de persistencia
 *    (UNIQUE, NOT NULL, FOREIGN KEY, disco lleno, base bloqueada, corrupción).
 * 2. Errores de negocio lanzados desde `src/db/gymRepository.ts` con copy
 *    ya en español: en esos casos respetamos el mensaje original.
 *
 * Si nada matchea, devolvemos `fallbackMessage`. Nunca exponemos stack
 * traces ni mensajes técnicos crudos al usuario.
 */

const includesAny = (value: string, tokens: string[]): boolean =>
  tokens.some((token) => value.includes(token));

export const toUserMessage = (error: unknown, fallbackMessage: string): string => {
  if (!(error instanceof Error)) {
    return fallbackMessage;
  }

  const rawMessage = error.message.trim();
  if (rawMessage.length === 0) {
    return fallbackMessage;
  }

  const message = rawMessage.toLowerCase();

  // --- Errores de constraints de SQLite ---
  if (includesAny(message, ['unique constraint failed'])) {
    return 'Ya existe un registro con esos datos. Revisá y volvé a intentar.';
  }

  if (includesAny(message, ['not null constraint failed'])) {
    return 'Faltan datos obligatorios para completar esta acción.';
  }

  if (includesAny(message, ['foreign key constraint failed'])) {
    return 'No pudimos relacionar correctamente estos datos. Reintentá desde la pantalla anterior.';
  }

  if (includesAny(message, ['check constraint failed'])) {
    return 'Algún valor está fuera del rango permitido. Revisá los datos cargados.';
  }

  // --- Errores de disco / sistema de archivos / base ---
  if (includesAny(message, ['database is locked'])) {
    return 'La app no pudo acceder a tus datos en este momento. Cerrala por completo y volvé a abrirla.';
  }

  if (includesAny(message, ['disk i/o error', 'database or disk is full'])) {
    return 'No hay espacio suficiente en el dispositivo para guardar cambios.';
  }

  if (includesAny(message, ['malformed', 'database disk image is malformed', 'corrupt'])) {
    return 'Detectamos un problema en los datos guardados. Evitá seguir editando y hacé una copia de seguridad si es posible.';
  }

  // --- Errores de negocio ya en español lanzados desde el repositorio ---
  // Estos mensajes ya son user-facing, los devolvemos tal cual.
  if (
    includesAny(rawMessage, [
      'Ya existe una sesión activa',
      'No se puede modificar una sesión ya finalizada',
      'La sesión ya fue finalizada',
      'No encontramos la sesión',
      'No encontramos el ejercicio',
      'No encontramos la serie',
      'No encontramos la rutina',
      'No se puede iniciar una sesión con una rutina vacía',
      'El nombre de la rutina es obligatorio',
      'El nombre del ejercicio es obligatorio',
      'La rutina debe incluir al menos un ejercicio',
      'La rutina contiene un ejercicio inválido',
      'La sesión contiene un ejercicio inválido',
      'El peso debe ser un número',
      'Las repeticiones deben ser un número',
      'El RIR debe ser un número',
      'No encontramos el entreno',
      'Solo se puede descartar un entreno en curso',
      'La fecha u hora no es válida',
      'La hora de fin debe ser posterior',
      'Solo se pueden cambiar las horas'
    ])
  ) {
    return rawMessage;
  }

  // --- Cualquier otra cosa: no exponemos detalles técnicos ---
  return fallbackMessage;
};
