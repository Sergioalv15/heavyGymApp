# 006 · Historial y detalle de sesiones — Tareas

## Implementado

- [x] Crear tab Historial con calendario mensual.
- [x] Listar solo sesiones completadas.
- [x] Agrupar sesiones por fecha local de finalizacion.
- [x] Navegar entre meses.
- [x] Mostrar preview de rutina y contador adicional por dia.
- [x] Integrar festivos nacionales espanoles en calendario y modal.
- [x] Abrir modal de dia seleccionado.
- [x] Cargar detalles de sesiones del dia bajo demanda.
- [x] Mostrar ejercicios y series como lectura historica.
- [x] Gestionar estado de carga, error y reintento.
- [x] Redirigir `/history/[sessionId]` al calendario con apertura automatica.

## Verificacion manual recomendada

- [ ] Ejecutar `npm run typecheck`.
- [ ] Revisar estado vacio sin sesiones.
- [ ] Revisar modal de dia sin entrenamientos.
- [ ] Revisar modal de dia con entrenamientos y series.
- [ ] Revisar apertura desde Inicio y desde finalizacion de sesion.

## Verificacion UX/UI transversal

- [ ] Confirmar accion principal de pantalla (abrir dia con detalle) es evidente en movil.
- [ ] Confirmar que acciones clave funcionan sin hover-only.
- [ ] Confirmar feedback claro en carga/error y flujo de reintento.
- [ ] Confirmar legibilidad de datos de entrenamiento en calendario y modal.
- [ ] Confirmar coherencia visual con tema centralizado en claro/oscuro.

## Fuera de alcance actual

- [ ] Borrado de sesiones.
- [ ] Filtros avanzados.
- [ ] Exportacion del historial.
- [ ] Graficas de progreso.
