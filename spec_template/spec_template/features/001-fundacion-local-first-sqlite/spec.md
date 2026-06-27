# 001 · Fundacion local-first con SQLite

**Estado:** implementado

## Que hace

Heavy guarda en el dispositivo todos los datos de dominio: ejercicios, rutinas, relacion ordenada de ejercicios por rutina, sesiones de entrenamiento, ejercicios copiados a una sesion, series y ajustes de aplicacion.

SQLite es la fuente de verdad. Las pantallas consumen funciones del repositorio y no escriben SQL de dominio directamente.

## Por que

La app debe funcionar sin backend ni cuenta de usuario. El usuario registra datos personales de entrenamiento y espera que se conserven localmente incluso al cerrar o reabrir la aplicacion.

## Alcance actual

- Schema inicial en `src/db/schema.ts` con WAL, foreign keys, tablas de dominio e indices principales.
- Inicializacion y migraciones incrementales en `src/db/migrations.ts`.
- Frontera de datos en `src/db/gymRepository.ts`.
- `SQLiteProvider` configurado desde `app/_layout.tsx` con `initDatabase`.
- Tabla `app_settings` para preferencias persistentes como el tema.

## Criterios de aceptacion

- [x] La app inicializa SQLite antes de renderizar las rutas principales.
- [x] El schema crea `exercises`, `routines`, `routine_exercises`, `workout_sessions`, `session_exercises`, `sets` y `app_settings`.
- [x] Las relaciones usan claves foraneas para conservar consistencia entre rutinas, sesiones y series.
- [x] Las migraciones son idempotentes y tienen guards para columnas/tablas ya existentes.
- [x] Las operaciones de dominio viven en `src/db/gymRepository.ts`.
- [x] Las operaciones compuestas de rutinas y sesiones usan transacciones exclusivas.

## Alineacion UI/UX transversal

- Esta feature no define pantallas, pero habilita estados confiables (`empty/loading/error/success`) para todas las vistas que leen datos.
- La persistencia de `app_settings` soporta consistencia de tema centralizado entre features.
- La arquitectura repositorio + SQLite permite navegacion predecible al evitar estados UI corruptos por lecturas/escrituras inconsistentes.

## Fuera de alcance

- Sin backend remoto.
- Sin autenticacion ni cuentas.
- Sin sincronizacion entre dispositivos.
- Sin exportacion/importacion de backups.
- Sin cifrado local adicional documentado en el codigo actual.

## Notas de implementacion

- `schemaSql` activa `PRAGMA journal_mode = WAL` y `PRAGMA foreign_keys = ON`.
- `routine_exercises` y `session_exercises` protegen el orden con `UNIQUE (..., position)`.
- `sets` protege el orden de series con `UNIQUE (session_exercise_id, set_index)`.
- `migrations.ts` agrega `muscle_group` si falta y asegura `app_settings` e indice de grupo muscular.

## Riesgos

- No hay tests automatizados versionados para migraciones.
- Cambios futuros de datos deben mantener compatibilidad con instalaciones existentes.
- El borrado de entidades no esta expuesto como feature de UI aunque el schema define comportamiento de claves foraneas.
