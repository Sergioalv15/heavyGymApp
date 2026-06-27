# 004 · Creacion y edicion de rutinas — Plan

## Enfoque

Rutinas es una feature dependiente de ejercicios. La pantalla de listado es simple y el formulario concentra composicion, orden y validacion.

## Archivos principales

| Archivo | Responsabilidad |
|---------|-----------------|
| `app/(tabs)/routines/index.tsx` | Lista de rutinas y acceso a alta/edicion. |
| `app/routines/[routineId].tsx` | Formulario de rutina, seleccion y orden de ejercicios. |
| `src/db/gymRepository.ts` | `listRoutineSummaries`, `getRoutineById`, `saveRoutine`. |
| `src/db/schema.ts` | Tablas `routines` y `routine_exercises`. |

## Decisiones

- La rutina guarda solo nombre, notas y orden de ejercicios; no guarda prescripciones de series.
- Se permiten bloques repetidos porque una rutina puede necesitar variantes del mismo ejercicio en posiciones distintas.
- El orden se reemplaza completo al editar para mantener el codigo simple y consistente.
- La sesion posterior hace snapshot de nombres, por eso rutinas pueden evolucionar sin reescribir historial.

## Riesgos y mitigaciones

| Riesgo | Mitigacion actual |
|--------|-------------------|
| Rutina sin ejercicios | Validacion UI antes de guardar y validacion en `startWorkoutSession`. |
| Orden inconsistente | Posiciones derivadas de `selectedExercises.entries()` y constraint unique. |
| Guardado parcial de rutina | Transaccion en `saveRoutine`. |
| ID invalido en ruta | Validacion numerica y redireccion a tab de rutinas. |

## Verificacion

- Crear rutina con varios ejercicios.
- Mover bloques arriba/abajo y guardar.
- Editar rutina y confirmar que se carga el orden guardado.
- Intentar guardar sin nombre o sin ejercicios.

## Checklist UI/UX aplicado

- [ ] Mobile-first validado para alta, edicion y reorden.
- [ ] Estados `empty/loading/error/success` cubiertos en lista y formulario.
- [ ] Sin hover-only para mover/quitar/guardar bloques.
- [ ] Navegacion/back consistente entre listado y formulario.
- [ ] Legibilidad del orden de ejercicios y copy de validacion.
- [ ] Tema centralizado respetado en componentes de rutina.
