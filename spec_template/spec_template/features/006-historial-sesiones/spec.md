# 006 · Historial y detalle de sesiones

**Estado:** implementado

## Que hace

Muestra las sesiones completadas en un calendario mensual, permite navegar entre meses, abrir un dia en modal y consultar el detalle de entrenamientos, ejercicios y series registradas.

## Por que

El historial convierte los registros de entrenamiento en memoria consultable. El usuario puede revisar que hizo, cuando lo hizo y con que metricas.

## Alcance actual

- Pestaña `app/(tabs)/history/index.tsx`.
- Ruta `app/history/[sessionId].tsx` como redireccion al calendario con apertura automatica.
- Listado de completadas con `listCompletedSessions`.
- Detalle por sesion con `getWorkoutSessionById`.
- Calendario quincenal (2 semanas visibles) con sesiones por dia.
- Fondo transparente del calendario (sin Card wrapper).
- Separadores verticales con gradiente entre columnas de dias (L | M | X ...).
- Linea sutil entre las dos semanas (borderBottom).
- `overflow: hidden` en cada celda para evitar ruptura del layout.
- Altura dinamica: las celdas ocupan ~75% de la pantalla calculado con `useWindowDimensions`.
- Modal de dia con festivo nacional si aplica.
- Carga lazy de detalles por dia con cache local en memoria.
- Resaltado de sesion cuando se abre desde Inicio o al finalizar entrenamiento.

## Criterios de aceptacion

- [x] Si no hay sesiones completadas, muestra estado vacio.
- [x] El calendario muestra el mes visible y permite ir al mes anterior/siguiente.
- [x] Cada dia puede mostrar preview de rutina, contador de sesiones adicionales y festivo nacional.
- [x] Al tocar un dia, abre modal con cantidad de entrenamientos registrados.
- [x] Si el dia no tiene entrenamientos, muestra mensaje claro.
- [x] Si el dia tiene entrenamientos, muestra rutina, inicio, fin y duracion.
- [x] Cada entrenamiento muestra ejercicios en orden.
- [x] Cada ejercicio muestra series con peso, repeticiones y RIR.
- [x] Permite reintentar si falla la carga del detalle.
- [x] La ruta `/history/[sessionId]` redirige al calendario y abre la sesion si el ID es valido.

## Alineacion UI/UX transversal

- Mobile-first: calendario mensual y modal diario priorizan lectura y toque en movil.
- Sin hover-only: abrir dia, cambiar mes y reintentar error no dependen de hover.
- Estados explicitos: historial contempla `empty`, `loading`, `error` y `success/data`.
- Accesibilidad basica: mensajes de dia sin entrenamientos y errores son claros y accionables.
- Legibilidad de datos: fecha, duracion, rutina, peso/reps/RIR se presentan con jerarquia estable.
- Navegacion predecible: entrada desde tab o deep link interno mantiene el mismo flujo de apertura.
- Tema centralizado: calendario, modal y detalle respetan tokens de tema compartidos.

## Fuera de alcance

- No permite editar sesiones completadas.
- No permite borrar sesiones.
- No filtra por rutina, ejercicio o rango arbitrario.
- No exporta historial.
- No muestra graficas de progreso.

## Notas de implementacion

- Las sesiones se agrupan por fecha local de `finishedAt`.
- `openSessionId` y `openRequest` controlan la apertura automatica desde otras pantallas.
- `getSpainNationalHoliday` agrega contexto de festivos nacionales espanoles.
- Los detalles se cachean por `dateKey` en estado de la pantalla.

## Riesgos

- El calendario depende de fechas locales generadas desde strings ISO.
- La cache de detalles vive solo en memoria y se pierde al desmontar la pantalla.
- La pantalla es extensa y no tiene tests automatizados de interaccion/modal.
