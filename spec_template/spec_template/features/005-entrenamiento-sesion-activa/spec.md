# 005 · Entrenamiento y sesion activa

**Estado:** implementado

## Que hace

Permite iniciar una sesion desde una rutina, registrar series por ejercicio con peso, repeticiones y RIR, modificar o eliminar series mientras la sesion esta activa, y finalizar el entrenamiento para enviarlo al historial.

## Por que

Es el flujo principal de Heavy: convertir una rutina planificada en datos historicos de entrenamiento.

## Alcance actual

- Pestaña `app/(tabs)/train/index.tsx` para seleccionar rutina o reanudar sesion activa.
- Pantalla `app/train/session/[sessionId].tsx` para editar la sesion activa.
- Inicio de sesion con `startWorkoutSession`.
- Detalle con `getWorkoutSessionById`.
- Series con `addSetToSessionExercise`, `updateSet` y `deleteSet`.
- Cierre con `finishWorkoutSession`.
- Restriccion de una sola sesion activa.

## Criterios de aceptacion

- [x] La pestaña Entrenar lista rutinas disponibles.
- [x] Si no hay rutinas, muestra estado vacio claro.
- [x] Si hay sesion activa, permite reanudarla.
- [x] No permite iniciar otra sesion mientras existe una activa.
- [x] Al iniciar, copia nombre de rutina y nombres/orden de ejercicios como snapshots.
- [x] La pantalla de sesion muestra inicio, fin, estado y ejercicios ordenados.
- [x] Se puede añadir una serie a un ejercicio de sesion activa.
- [x] Una nueva serie copia valores de la ultima serie del mismo ejercicio si existe.
- [x] Se puede editar peso, repeticiones y RIR.
- [x] Repeticiones deben ser enteras cuando se informan.
- [x] Se puede eliminar una serie de una sesion activa.
- [x] Al finalizar, la sesion pasa a completada y se abre en Historial.
- [x] Las sesiones completadas son de solo lectura para operaciones de series.

## Alineacion UI/UX transversal

- Mobile-first: flujo iniciar -> registrar series -> finalizar prioriza uso tactil continuo.
- Sin hover-only: acciones criticas (anadir/guardar/eliminar/finalizar/reanudar) no dependen de hover.
- Estados explicitos: Entrenar y sesion activa documentan `empty`, `loading`, `error` y `success/data`.
- Accesibilidad basica: inputs y errores de validacion (ej. reps no enteras) con copy claro.
- Legibilidad de datos: peso/reps/RIR/estado de sesion visibles con jerarquia estable.
- Navegacion predecible: reanudar desde Inicio/Entrenar y salto a Historial al finalizar son consistentes.
- Tema centralizado: toda la UI de sesion consume tokens compartidos.

## Fuera de alcance

- No hay temporizador de descanso.
- No hay auto-guardado por cada tecla; el usuario pulsa guardar serie.
- No hay notas por serie o por sesion.
- No hay cambio de rutina dentro de una sesion activa.
- No hay cancelar/descartar sesion desde UI.

## Notas de implementacion

- `startWorkoutSession` valida rutina existente, rutina no vacia y ausencia de otra sesion activa dentro de transaccion.
- `session_exercises` guarda `exercise_name_snapshot` para preservar historial si el ejercicio cambia despues.
- Los guards `assertSessionExerciseBelongsToActiveSession` y `assertSetBelongsToActiveSession` impiden modificar sesiones completadas.
- La UI parsea coma decimal en peso/RIR y valida enteros para reps antes de guardar.

## Riesgos

- No hay confirmacion antes de finalizar entrenamiento.
- No hay recuperacion especial si una escritura falla a mitad de la interaccion, mas alla de alertas.
- No hay tests automatizados del bloqueo de edicion historica.
