# 001 · Fundacion local-first con SQLite — Tareas

## Implementado

- [x] Definir schema SQLite local con tablas de ejercicios, rutinas, sesiones, ejercicios de sesion, series y ajustes.
- [x] Activar WAL y claves foraneas en `schemaSql`.
- [x] Inicializar la base desde `SQLiteProvider` en el layout raiz.
- [x] Agregar migracion idempotente para `exercises.muscle_group`.
- [x] Asegurar tabla `app_settings` para preferencias persistentes.
- [x] Centralizar acceso a datos en `src/db/gymRepository.ts`.
- [x] Usar transacciones para guardar rutinas e iniciar sesiones.

## Verificacion manual recomendada

- [ ] Ejecutar `npm run typecheck`.
- [ ] Instalar/abrir en una base vacia y confirmar que no hay errores de migracion.
- [ ] Reabrir la app tras crear datos y confirmar persistencia.

## Verificacion UX/UI transversal

- [ ] Confirmar que errores de inicializacion/migracion se traducen en feedback visible (no fallo silencioso).
- [ ] Confirmar que las features consumidoras pueden representar `empty/loading/error/success` con datos consistentes.
- [ ] Confirmar persistencia de `app_settings` para consistencia de tema entre reinicios.

## Fuera de alcance actual

- [ ] Backup/importacion/exportacion.
- [ ] Sincronizacion remota.
- [ ] Tests automatizados de migracion.
