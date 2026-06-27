# 002 · Inicio y resumen de progreso — Tareas

## Implementado

- [x] Crear pantalla de inicio en `app/(tabs)/index.tsx`.
- [x] Consultar resumen con `getDashboardSummary`.
- [x] Consultar mejores marcas con `listTopBestMarks`.
- [x] Mostrar contadores de ejercicios, rutinas y sesiones completadas.
- [x] Mostrar chip de sesion activa/sin sesion activa.
- [x] Añadir acciones rapidas hacia entrenar, ejercicios, rutinas e historial.
- [x] Añadir bloque para reanudar entrenamiento activo.
- [x] Añadir bloque de ultima sesion completada con apertura en historial.
- [x] Integrar toggle de tema.

## Verificacion manual recomendada

- [ ] Ejecutar `npm run typecheck`.
- [ ] Revisar estados vacios en una base sin datos.
- [ ] Revisar datos poblados tras crear ejercicio, rutina y completar sesion.
- [ ] Confirmar navegacion desde cada accion rapida.

## Verificacion UX/UI transversal

- [ ] Confirmar que la accion principal de Inicio es evidente en movil.
- [ ] Confirmar que no hay acciones criticas dependientes de hover.
- [ ] Confirmar estados `loading` y `error` con feedback comprensible en cargas fallidas.
- [ ] Confirmar legibilidad de top marcas (peso/reps/RIR) y fecha de ultima sesion.
- [ ] Confirmar consistencia visual con tema centralizado en claro y oscuro.

## Fuera de alcance actual

- [ ] Graficas historicas.
- [ ] Configuracion de widgets.
- [ ] Ranking completo de marcas.
