# 002 · Inicio y resumen de progreso

**Estado:** implementado

## Que hace

La pantalla de inicio resume el estado de Heavy: pasos del dia, rutinas y sesiones completadas, estado de sesion activa, mejores marcas, accesos rapidos, ultima sesion completada, control de tema y acceso a ajustes.

## Por que

El usuario necesita una entrada rapida para saber si tiene una sesion en curso, continuar entrenando o saltar a las areas principales sin navegar de mas.

## Alcance actual

- Ruta `app/(tabs)/index.tsx`.
- Resumen desde `getDashboardSummary`.
- Conteo de pasos diarios via `useDailySteps` (Health Connect / HealthKit).
- Mejores marcas desde `listTopBestMarks`.
- Acciones rapidas hacia ejercicios, rutinas, historial y entrenar.
- Reanudar entrenamiento activo si existe.
- Abrir ultima sesion completada en historial mediante parametros de deep link internos.
- Toggle de tema claro/oscuro y boton de ajustes en el header.
- Header personalizado: titulo grande "HEAVY" sin subtitulo, sin header del tab navigator.

## Criterios de aceptacion

- [x] Muestra pasos del dia desde Health Connect / HealthKit (reemplaza conteo de ejercicios).
- [x] Muestra conteo total de rutinas guardadas.
- [x] Muestra conteo de sesiones completadas.
- [x] Indica si existe una sesion activa.
- [x] Permite reanudar una sesion activa.
- [x] Muestra hasta tres mejores marcas con peso, reps y RIR cuando existen series con peso.
- [x] Muestra estado vacio para mejores marcas si no hay series con peso.
- [x] Permite navegar a entrenar, ejercicios, rutinas e historial.
- [x] Permite abrir la ultima sesion completada en historial.
- [x] Permite cambiar tema desde Inicio.
- [x] Header muestra solo "HEAVY" como titulo grande (32px, weight 900), sin subtitulo.
- [x] Header tiene boton de ajustes (engranaje) y toggle de tema.
- [x] El header del tab navigador esta oculto en inicio.

## Alineacion UI/UX transversal

- Mobile-first: contenido principal y acciones rapidas priorizados para lectura/tap en movil.
- Sin hover-only: acciones criticas (reanudar, navegar, abrir ultima sesion) son touch-first.
- Estados explicitos: resumen y mejores marcas contemplan `empty`, `loading`, `error` y `success/data`.
- Legibilidad: KPIs, marcas y fecha de ultima sesion mantienen jerarquia clara de datos de entrenamiento.
- Navegacion predecible: accesos a Entrenar, Ejercicios, Rutinas e Historial son directos y consistentes.
- Tema centralizado: colores y toggle dependen de `useTheme`/`src/theme.ts`.

## Fuera de alcance

- No muestra graficas de progresion.
- No muestra ranking completo de marcas.
- No permite editar datos directamente desde el dashboard.
- No permite configurar widgets.

## Notas de implementacion

- `useFocusEffect` recarga resumen y marcas al volver a Inicio.
- `listTopBestMarks` rankea por ejercicio y ordena por peso, reps y RIR.
- La ultima sesion usa `router.push('/(tabs)/history?openSessionId=...')` para abrir calendario y modal de detalle.

## Riesgos

- Las mejores marcas solo consideran sets con `weight IS NOT NULL`.
- Si no hay tests de UI, los estados vacios dependen de revision manual.
