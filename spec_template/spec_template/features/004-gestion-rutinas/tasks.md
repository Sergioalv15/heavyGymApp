# 004 · Creacion y edicion de rutinas — Tareas

## Implementado

- [x] Crear listado de rutinas con nombre, notas y cantidad de ejercicios.
- [x] Crear formulario unificado para nueva rutina y edicion.
- [x] Cargar ejercicios disponibles desde la biblioteca.
- [x] Añadir ejercicios como bloques de rutina.
- [x] Mover bloques arriba y abajo.
- [x] Quitar bloques antes de guardar.
- [x] Validar nombre obligatorio.
- [x] Validar al menos un ejercicio.
- [x] Guardar rutina y orden con `saveRoutine`.

## Verificacion manual recomendada

- [x] Ejecutar `npm run typecheck`.
- [ ] Crear rutina desde cero.
- [ ] Editar una rutina existente.
- [ ] Confirmar que una rutina editada mantiene el orden al volver a abrirla.
- [ ] Confirmar estado vacio cuando no hay rutinas.

## Verificacion UX/UI transversal

- [ ] Confirmar accion principal clara (guardar rutina) en movil.
- [ ] Confirmar que mover/quitar bloques funciona sin hover y con feedback visible.
- [ ] Confirmar estados de carga/error en listado y guardado.
- [ ] Confirmar mensajes de validacion accionables (nombre y ejercicios requeridos).
- [ ] Confirmar consistencia de tema y contraste en claro/oscuro.

## Fuera de alcance actual

- [ ] Borrado de rutinas.
- [ ] Duplicado de rutinas.
- [ ] Plantillas de series/cargas/descansos.
