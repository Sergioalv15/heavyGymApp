# 001 · Fundacion local-first con SQLite — Plan

## Enfoque

Mantener una arquitectura local-first simple: Expo Router monta la app, `SQLiteProvider` entrega la conexion, `initDatabase` prepara la base y `gymRepository` concentra las operaciones de dominio.

## Archivos principales

| Archivo | Responsabilidad |
|---------|-----------------|
| `app/_layout.tsx` | Wiring raiz con `SQLiteProvider`, `ThemeProvider` y `Stack`. |
| `src/db/schema.ts` | Schema base, tablas, indices y pragmas. |
| `src/db/migrations.ts` | Inicializacion y migraciones incrementales con guards. |
| `src/db/gymRepository.ts` | API autoritativa para lectura/escritura de datos. |
| `src/theme.ts` | Consume `app_settings` para cargar y guardar tema. |

## Decisiones

- SQLite local es la fuente de verdad; no se modela backend.
- Las pantallas pueden coordinar estado visual, pero no deben contener SQL de dominio.
- Las operaciones que reemplazan colecciones ordenadas se hacen dentro de transacciones.
- Las sesiones guardan snapshots para no depender de nombres editables despues.

## Alineacion UI/UX transversal

- Mobile-first: el modelo de datos evita depender de patrones desktop como hover.
- Estados explicitos: migraciones idempotentes reducen fallos silenciosos al cargar datos.
- Legibilidad de entrenamiento: schema soporta peso/reps/RIR/fechas con estructura estable para UI clara.
- Tema centralizado: `app_settings` mantiene la preferencia de tema de forma consistente.

## Riesgos y mitigaciones

| Riesgo | Mitigacion actual |
|--------|-------------------|
| Migraciones repetidas rompen instalaciones existentes | Guards con `PRAGMA table_info` y `CREATE TABLE IF NOT EXISTS`. |
| Inconsistencia al guardar rutinas | `saveRoutine` usa transaccion y recrea `routine_exercises`. |
| Dos sesiones activas simultaneas | `startWorkoutSession` valida sesion activa dentro de transaccion. |
| Edicion accidental del historial | Guards de repositorio bloquean cambios sobre sesiones completadas. |

## Verificacion

- Ejecutar `npm run typecheck`.
- Abrir app desde cero y confirmar que las pantallas cargan sin error de base de datos.
- Crear ejercicio, rutina, sesion y serie para validar las tablas principales.

## Pendientes conscientes

- No existe suite automatizada de migraciones.
- No existe herramienta de backup/restore local.
