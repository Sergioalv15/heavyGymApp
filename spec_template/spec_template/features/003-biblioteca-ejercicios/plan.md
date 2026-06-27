# 003 · Biblioteca y gestion de ejercicios — Plan

## Enfoque

Separar entrada rapida, exploracion y formulario: la tab resume, el browser lista y filtra, y `[exerciseId]` resuelve alta/edicion.

## Archivos principales

| Archivo | Responsabilidad |
|---------|-----------------|
| `app/(tabs)/exercises/index.tsx` | Resumen de biblioteca y acciones de alta/browser. |
| `app/exercises/browser.tsx` | Busqueda, filtros y listado editable. |
| `app/exercises/[exerciseId].tsx` | Formulario de crear/editar ejercicio. |
| `src/constants/muscleGroups.ts` | Valores y labels de grupos musculares. |
| `src/db/gymRepository.ts` | APIs de ejercicios. |

## Decisiones

- Un formulario sirve para `new` y para IDs existentes.
- La busqueda se hace en SQLite con `LIKE` y `COLLATE NOCASE`.
- Los grupos musculares se presentan como chips para evitar entrada libre inconsistente.
- Se mantiene `returnTo` para volver al contexto correcto tras guardar.

## Riesgos y mitigaciones

| Riesgo | Mitigacion actual |
|--------|-------------------|
| Guardar ejercicio incompleto | Validacion de nombre y grupo muscular en UI. |
| Enlace con ID invalido | Validacion numerica y alerta antes de volver. |
| Ejercicio inexistente | `getExerciseById` devuelve `null` y la pantalla vuelve. |
| Filtros obsoletos tras navegar | `useFocusEffect` recarga la biblioteca. |

## Verificacion

- Crear ejercicio con nombre, grupo y notas.
- Intentar guardar sin nombre y sin grupo.
- Buscar por texto parcial.
- Filtrar por cada grupo muscular disponible.
- Editar un ejercicio y comprobar que se actualiza en biblioteca.

## Checklist UI/UX aplicado

- [ ] Mobile-first validado en tab, browser y formulario.
- [ ] Estados `empty/loading/error/success` comprobados en biblioteca y guardado.
- [ ] Sin hover-only para crear/editar/filtrar/volver.
- [ ] Legibilidad validada para nombre, grupo muscular y notas.
- [ ] Navegacion/back predecible entre rutas y `returnTo`.
- [ ] Consistencia visual con tema centralizado en todos los estados.
