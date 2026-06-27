# 003 · Biblioteca y gestion de ejercicios — Tareas

## Implementado

- [x] Crear tab de ejercicios con contador y acciones.
- [x] Crear browser de biblioteca con busqueda por nombre.
- [x] Crear filtro por grupo muscular.
- [x] Crear formulario de alta de ejercicio.
- [x] Crear formulario de edicion de ejercicio existente.
- [x] Validar nombre obligatorio en UI.
- [x] Validar grupo muscular obligatorio en UI.
- [x] Persistir ejercicios desde `saveExercise`.
- [x] Cargar ejercicios desde `searchExercises` y `listExercises`.

## Verificacion manual recomendada

- [ ] Ejecutar `npm run typecheck`.
- [ ] Revisar alta desde tab y desde browser.
- [ ] Revisar retorno correcto con `returnTo=tab` y `returnTo=browser`.
- [ ] Revisar busqueda/filtro combinados.

## Verificacion UX/UI transversal

- [ ] Confirmar accion principal visible en cada pantalla (crear en tab/browser, guardar en formulario).
- [ ] Confirmar estado vacio orienta proximo paso cuando no hay ejercicios.
- [ ] Confirmar feedback de carga/error comprensible en busqueda y guardado.
- [ ] Confirmar que acciones criticas no dependen de hover.
- [ ] Confirmar legibilidad de nombre/grupo/notas en claro y oscuro.

## Fuera de alcance actual

- [ ] Borrado de ejercicios.
- [ ] Adjuntos multimedia.
- [ ] Estadisticas por ejercicio.
