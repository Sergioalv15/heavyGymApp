/**
 * Logger central de Heavy.
 *
 * En desarrollo emite a consola con prefijos identificables.
 * En producción se silencia automáticamente para no dejar trazas en builds
 * de release. Cuando se integre crash reporting (Sentry o similar), este es
 * el único lugar que debe enviar breadcrumbs/eventos.
 *
 * Regla de uso:
 * - Nunca pasar notas del usuario o dumps completos de tablas.
 * - Para errores controlados, usar logger.warn.
 * - Para excepciones inesperadas, usar logger.error.
 */
export const logger = {
  debug: (...args: unknown[]): void => {
    if (__DEV__) {
      console.log('[debug]', ...args);
    }
  },
  warn: (...args: unknown[]): void => {
    if (__DEV__) {
      console.warn('[warn]', ...args);
    }
  },
  error: (...args: unknown[]): void => {
    if (__DEV__) {
      console.error('[error]', ...args);
    }
  }
};
