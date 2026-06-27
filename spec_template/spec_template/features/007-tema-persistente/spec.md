# 007 · Tema claro/oscuro persistente

**Estado:** implementado

## Que hace

Permite alternar entre modo claro y oscuro desde Inicio y conservar la preferencia en SQLite para futuras aperturas de la app.

## Por que

El entrenamiento puede ocurrir en contextos de luz distintos. El usuario necesita una interfaz legible y una preferencia que no se pierda al reiniciar.

## Alcance actual

- `ThemeProvider` en `src/theme.ts`.
- Toggle visible en `app/(tabs)/index.tsx`.
- Persistencia con `getAppThemeMode` y `setAppThemeMode`.
- Tabla `app_settings` con clave `theme_mode`.
- Paletas semanticas para claro y oscuro.
- Consumo mediante `useTheme` en pantallas y componentes compartidos.

## Criterios de aceptacion

- [x] La app arranca en modo claro si no hay preferencia guardada.
- [x] Si existe preferencia `light` o `dark`, se carga desde SQLite.
- [x] El usuario puede alternar tema desde Inicio.
- [x] La preferencia se guarda en `app_settings` con upsert.
- [x] Las pantallas consumen colores desde `useTheme`.
- [x] El toggle comunica estado con `accessibilityRole="switch"` y `accessibilityState`.

## Alineacion UI/UX transversal

- Mobile-first: el control de tema se usa y valida desde la experiencia principal movil.
- Sin hover-only: cambiar tema depende de switch touch/click, no de hover.
- Estados explicitos: carga inicial de preferencia y fallos de persistencia deben quedar observables en verificacion.
- Accesibilidad basica: switch con rol/estado accesible y contraste legible en ambos modos.
- Legibilidad de datos: claro/oscuro deben preservar lectura de peso/reps/RIR/fechas en toda la app.
- Navegacion predecible: cambiar tema no altera el flujo de rutas ni el estado de navegacion.
- Tema centralizado: tokens semanticos unifican visualmente todas las features.

## Fuera de alcance

- No sigue automaticamente el tema del sistema operativo.
- No hay pantalla de ajustes dedicada.
- No hay temas personalizados por usuario.
- No hay selector de paletas adicionales.

## Notas de implementacion

- `ThemeProvider` lee SQLite en `useEffect` y evita setState si se desmonta.
- `setMode` actualiza estado local y luego persiste.
- `setAppThemeMode` usa `INSERT ... ON CONFLICT(key) DO UPDATE`.
- `colors` exporta la paleta clara por compatibilidad con usos directos existentes.

## Riesgos

- Si falla la escritura de preferencia, la UI ya cambio localmente y no hay alerta en el toggle.
- Durante el primer render puede verse modo claro antes de cargar preferencia oscura.
- No hay tests automatizados de persistencia de tema.
