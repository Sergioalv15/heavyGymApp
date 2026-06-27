# 004 · Creacion y edicion de rutinas

**Estado:** implementado

## Que hace

Permite crear y editar rutinas con nombre, notas y una lista ordenada de bloques de ejercicio tomados de la biblioteca. El usuario puede añadir ejercicios, reordenarlos y quitarlos antes de guardar.

## Por que

Las rutinas convierten la biblioteca de ejercicios en un plan repetible. El orden definido se copia despues a la sesion de entrenamiento.

## Alcance actual

- Pestaña `app/(tabs)/routines/index.tsx` con listado y accion de alta.
- Formulario `app/routines/[routineId].tsx` para `new` y edicion.
- Seleccion de ejercicios desde `listExercises`.
- Guardado con `saveRoutine`.
- Lectura con `listRoutineSummaries` y `getRoutineById`.

## Criterios de aceptacion

- [x] La pestaña lista rutinas con nombre, notas y numero de ejercicios.
- [x] Se puede crear una rutina nueva.
- [x] Se puede editar una rutina existente.
- [x] El nombre de rutina es obligatorio.
- [x] La rutina debe contener al menos un bloque de ejercicio.
- [x] Se pueden añadir ejercicios desde la biblioteca disponible.
- [x] Se pueden repetir ejercicios como bloques independientes.
- [x] Se puede mover cada bloque arriba o abajo.
- [x] Se puede quitar un bloque antes de guardar.
- [x] Al guardar, el orden queda persistido en `routine_exercises.position`.

## Alineacion UI/UX transversal

- Mobile-first: composicion y reorden de bloques priorizan uso tactil.
- Sin hover-only: acciones criticas (anadir, mover, quitar, guardar) siempre visibles por touch.
- Estados explicitos: listar/editar rutinas contempla `empty`, `loading`, `error` y `success/data`.
- Accesibilidad basica: validaciones de nombre/ejercicios con mensajes claros.
- Legibilidad de datos: nombre, notas y orden de bloques se distinguen de forma inmediata.
- Navegacion predecible: alta/edicion vuelve a la lista de rutinas sin comportamientos ambiguos.
- Tema centralizado: la UI de tarjetas, botones y listas respeta tokens compartidos.

## Fuera de alcance

- No existe borrado de rutinas desde UI.
- No se definen series objetivo, descansos ni cargas planificadas por bloque.
- No hay duplicado rapido de rutina.
- No hay busqueda o filtro en la lista de rutinas.

## Notas de implementacion

- `saveRoutine` usa una transaccion exclusiva.
- En edicion, borra e inserta de nuevo los `routine_exercises` para reflejar el orden actual.
- `routine_exercises.exercise_id` referencia ejercicios con `ON DELETE RESTRICT`.
- El texto de UI advierte que el orden exacto se copia al registro de sesion.

## Riesgos

- No hay proteccion UI contra añadir el mismo ejercicio varias veces; por codigo eso esta permitido.
- Si la biblioteca esta vacia, el formulario no puede completar una rutina valida.
- No hay autosave: los cambios solo persisten al pulsar guardar.
