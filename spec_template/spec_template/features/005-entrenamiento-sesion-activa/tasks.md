# 005 · Entrenamiento y sesion activa — Tareas

## Implementado

- [x] Listar rutinas desde la pestaña Entrenar.
- [x] Mostrar estado vacio si no hay rutinas.
- [x] Detectar y mostrar sesion activa existente.
- [x] Bloquear inicio de nueva sesion cuando hay una activa.
- [x] Crear sesion con snapshots de rutina y ejercicios.
- [x] Renderizar detalle de sesion por ruta `train/session/[sessionId]`.
- [x] Añadir series a ejercicios de una sesion activa.
- [x] Editar peso, repeticiones y RIR.
- [x] Eliminar series.
- [x] Finalizar sesion y marcarla como completada.
- [x] Redirigir a Historial al finalizar.
- [x] Bloquear operaciones de series en sesiones completadas desde repositorio.

## Verificacion manual recomendada

- [ ] Ejecutar `npm run typecheck`.
- [ ] Revisar flujo completo iniciar -> registrar -> finalizar.
- [ ] Revisar reanudar sesion desde Entrenar e Inicio.
- [ ] Revisar error de reps no enteras.
- [ ] Revisar que no se puede iniciar otra sesion activa.

## Verificacion UX/UI transversal

- [ ] Confirmar accion principal por pantalla (iniciar/reanudar o guardar/finalizar) es evidente.
- [ ] Confirmar que add/edit/delete/finalizar funcionan sin interacciones hover-only.
- [ ] Confirmar feedback claro en loading/error durante guardado y refresco de sesion.
- [ ] Confirmar legibilidad de datos de entrenamiento en claro/oscuro y durante scroll.
- [ ] Confirmar comportamiento de navegacion/back consistente al salir de sesion activa.

## Fuera de alcance actual

- [ ] Cancelar sesion activa.
- [ ] Temporizador de descanso.
- [ ] Notas por set/sesion.
- [ ] Cambio de rutina durante la sesion.
