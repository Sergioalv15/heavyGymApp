# 003 · Biblioteca y gestion de ejercicios

**Estado:** implementado

## Que hace

Permite crear y editar ejercicios con nombre, grupo muscular principal y notas. La biblioteca permite buscar por nombre, filtrar por grupo muscular y abrir cada ejercicio para editarlo.

## Por que

Los ejercicios son la materia prima de las rutinas. Sin una biblioteca fiable, el usuario no puede construir rutinas ni registrar sesiones con nombres consistentes.

## Alcance actual

- Pestaña `app/(tabs)/exercises/index.tsx` con resumen y accesos.
- Browser `app/exercises/browser.tsx` con busqueda y filtro por grupo muscular.
- Formulario `app/exercises/[exerciseId].tsx` para crear y editar.
- Catalogo de grupos musculares desde `src/constants/muscleGroups.ts`.
- Persistencia mediante `searchExercises`, `listExercises`, `getExerciseById` y `saveExercise`.

## Criterios de aceptacion

- [x] La pestaña de ejercicios muestra cuantos ejercicios hay guardados.
- [x] Se puede crear un ejercicio nuevo desde la pestaña o desde la biblioteca.
- [x] El formulario exige nombre no vacio.
- [x] El formulario exige grupo muscular principal.
- [x] Las notas son opcionales y se guardan como `null` si quedan vacias.
- [x] La biblioteca permite buscar por nombre con `LIKE` case-insensitive.
- [x] La biblioteca permite filtrar por grupo muscular o volver a `Todos`.
- [x] Cada ejercicio muestra nombre, grupo muscular legible y notas o estado sin notas.
- [x] Se puede editar un ejercicio existente.

## Alineacion UI/UX transversal

- Mobile-first: alta/edicion/busqueda funcionan con controles touch-first y jerarquia simple.
- Sin hover-only: crear, filtrar, editar y guardar no dependen de hover.
- Estados explicitos: la biblioteca contempla `empty`, `loading`, `error` y `success/data`.
- Accesibilidad basica: validaciones y mensajes deben ser claros y accionables.
- Legibilidad de datos: nombre, grupo muscular y notas se leen rapido sin ruido visual.
- Navegacion predecible: `returnTo` mantiene retorno consistente entre tab, browser y formulario.
- Tema centralizado: componentes y colores via `useTheme`/tokens compartidos.

## Fuera de alcance

- No existe borrado de ejercicios desde UI.
- No existe imagen, video o instrucciones estructuradas por ejercicio.
- No existe historial por ejercicio dentro de esta pantalla.
- No existe selector multiple para acciones masivas.

## Notas de implementacion

- `saveExercise` recorta `name`, `notes` y `muscleGroup` antes de persistir.
- `returnTo` decide si al guardar vuelve a la tab o al browser.
- La lista ordena por `name COLLATE NOCASE ASC`.
- El schema usa `muscle_group TEXT` e indice `idx_exercises_muscle_group`.

## Riesgos

- No hay restriccion de unicidad de nombre; pueden existir duplicados.
- El grupo muscular se valida en UI, pero el repositorio acepta `muscleGroup` opcional.
- El borrado no esta expuesto porque ejercicios pueden estar referenciados por rutinas y sesiones.
