# 006 · Historial y detalle de sesiones — Plan

## Enfoque

Usar una vista calendario para resumen mensual y un modal para detalle diario. Mantener las sesiones completadas como lectura historica; cualquier edicion pertenece al flujo de sesion activa antes de finalizar.

## Archivos principales

| Archivo | Responsabilidad |
|---------|-----------------|
| `app/(tabs)/history/index.tsx` | Calendario, modal, carga/cache de detalles y apertura automatica. |
| `app/history/[sessionId].tsx` | Redireccion compatible hacia la tab de historial con parametros. |
| `src/db/gymRepository.ts` | `listCompletedSessions` y `getWorkoutSessionById`. |
| `src/utils/date.ts` | Fecha/hora y duracion. |
| `src/utils/spainHolidays.ts` | Festivos nacionales mostrados en calendario/modal. |

## Decisiones

- Solo se listan sesiones con `status = 'completed'` y `finished_at IS NOT NULL`.
- El detalle se carga bajo demanda por dia para no traer todas las series al primer render.
- La ruta historica por ID no duplica UI: redirige a la tab y usa parametros.
- El modal permite revisar varios entrenamientos en el mismo dia.

## Riesgos y mitigaciones

| Riesgo | Mitigacion actual |
|--------|-------------------|
| Detalle pesado al cargar historial | Carga lazy al seleccionar dia. |
| Apertura automatica repetida | `handledAutoOpenRef` guarda firma `openSessionId:openRequest`. |
| Error de carga de detalle | Estado de error por dia y accion Reintentar. |
| Sesiones del mismo dia | Modal renderiza todos los detalles del dia. |

## Verificacion

- Completar sesiones en dias distintos y revisar calendario.
- Abrir un dia sin entrenamientos.
- Abrir un dia con una o varias sesiones.
- Abrir historial desde la ultima sesion del dashboard.
- Finalizar entrenamiento y confirmar que se resalta la sesion completada.

## Checklist UI/UX aplicado

- [ ] Mobile-first validado para calendario, celdas y modal diario.
- [ ] Estados `empty/loading/error/success` comprobados en historial y detalle por dia.
- [ ] Sin hover-only para navegar meses, abrir dias y reintentar cargas.
- [ ] Legibilidad validada para datos historicos (fecha/duracion/peso/reps/RIR).
- [ ] Navegacion/back consistente al entrar desde tab, Inicio y finalizacion de sesion.
- [ ] Tema centralizado mantenido en calendario y modal.
