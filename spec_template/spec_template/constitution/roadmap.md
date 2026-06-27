# Roadmap

Este roadmap describe el estado real actual de Heavy. Las entradas de `features/` no son ejemplos: documentan funcionalidades y capacidades que ya existen en el codigo.

## Implementado

| Orden | Feature | Estado | Evidencia principal |
|-------|---------|--------|---------------------|
| 001 | Fundacion local-first con SQLite | Implementado | `src/db/schema.ts`, `src/db/migrations.ts`, `src/db/gymRepository.ts`, `app/_layout.tsx` |
| 002 | Inicio y resumen de progreso | Implementado | `app/(tabs)/index.tsx`, `getDashboardSummary`, `listTopBestMarks` |
| 003 | Biblioteca y gestion de ejercicios | Implementado | `app/(tabs)/exercises/index.tsx`, `app/exercises/browser.tsx`, `app/exercises/[exerciseId].tsx`, `searchExercises`, `saveExercise` |
| 004 | Creacion y edicion de rutinas | Implementado | `app/(tabs)/routines.tsx`, `app/routines/[routineId].tsx`, `listRoutineSummaries`, `saveRoutine` |
| 005 | Entrenamiento y sesion activa | Implementado | `app/(tabs)/train.tsx`, `app/train/session/[sessionId].tsx`, `startWorkoutSession`, `addSetToSessionExercise`, `updateSet`, `deleteSet`, `finishWorkoutSession` |
| 006 | Historial y detalle de sesiones | Implementado | `app/(tabs)/history/index.tsx`, `app/history/[sessionId].tsx`, `listCompletedSessions`, `getWorkoutSessionById` |
| 007 | Tema claro/oscuro persistente | Implementado | `src/theme.ts`, `getAppThemeMode`, `setAppThemeMode`, tabla `app_settings` |

## Orden de revision recomendado

1. Revisar `001-fundacion-local-first-sqlite` para entender la fuente de verdad de datos.
2. Revisar `003-biblioteca-ejercicios`, porque rutinas y sesiones dependen de ejercicios existentes.
3. Revisar `004-gestion-rutinas`, porque entrenamiento copia el orden de la rutina.
4. Revisar `005-entrenamiento-sesion-activa`, que es el flujo central de escritura de sesiones y series.
5. Revisar `006-historial-sesiones`, que valida la lectura historica y los snapshots.
6. Revisar `002-dashboard-inicio` y `007-tema-persistente` como capacidades transversales visibles desde Inicio.

## Backlog observado en codigo

Estas ideas aparecen como oportunidades, no como funcionalidad existente. No tienen carpeta de feature porque no estan implementadas como flujo completo.

- Exportacion o importacion de datos locales.
- Sincronizacion entre dispositivos o cuentas de usuario.
- Graficas de progresion por ejercicio o rutina.
- Temporizadores de descanso, superseries o planificacion avanzada de series.
- Eliminacion explicita de ejercicios, rutinas o sesiones desde UI.
- Tests automatizados versionados; la verificacion local disponible es `npm run typecheck`.
