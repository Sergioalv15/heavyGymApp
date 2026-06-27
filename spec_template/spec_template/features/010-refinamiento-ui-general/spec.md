# 010 · Refinamiento UI general

**Estado:** implementado

## Que hace

Estandariza la apariencia visual de Heavy eliminando bordes innecesarios, unificando botones, removiendo el header del tab navigator y agregando espaciado consistente entre secciones.

## Por que

La app habia acumulado estilos dispares (cards con bordes, botones con variantes, headers duplicados). Este refinamiento busca una base minimalista y consistente antes de agregar nuevas funcionalidades.

## Alcance actual

### Unificacion de botones
- Todos los botones usan `PrimaryButton` de `AppUi.tsx` (`backgroundColor: primary`, `color: onPrimary`, `borderRadius`, sin borde, `opacity: 0.85` al presionar).
- Custom `ActionLink` reemplazados por `PrimaryButton`.

### Remocion de cards como contenedores
- Cards reemplazadas por `SectionTitle` + `View` sin borde ni fondo en:
  - Inicio: Siguiente paso, Última sesión, estado actual (stats).
  - Ejercicios: Resumen.
  - Rutinas: secciones de formulario.
  - Entrenar: tarjetas de rutina, sesión activa.
  - Sesión detalle: info, grupos de ejercicio.
  - Historial: sesiones recientes, calendario.

### Inputs
- `borderBottomWidth: 1` con fondo transparente en formularios (rutinas, sesión).

### Headers
- `headerShown: false` global en tab navigator (`_layout.tsx`).
- Spacer `{ height: 16 }` en todas las tabs para compensar la ausencia del header.

### Varios
- `StatItem` simplificado: sin borde, sin fondo, sin minHeight.
- `listRow`, `blockCard`, `setCard`, `metricInput`, `recentRow`: bordes removidos, fondo transparente.
- Título dinámico en detalle de sesión (`routineNameSnapshot`).
- `.gitignore` actualizado con patrones de seguridad (`.env`, `secrets/`, certificados).

## Criterios de aceptacion

- [x] Todos los botones de la app siguen el mismo estilo visual.
- [x] Ningun card con borde/fondo se usa como contenedor de seccion.
- [x] Inputs tienen solo borde inferior.
- [x] El tab navigator no muestra header en ninguna tab.
- [x] Cada tab tiene espaciado superior para compensar el header oculto.

## Archivos tocados

- `app/(tabs)/_layout.tsx` — headerShown: false global
- `app/(tabs)/index.tsx` — header, stats, spacer
- `app/(tabs)/exercises/index.tsx` — card removal, spacer
- `app/(tabs)/routines.tsx` — card removal, spacer
- `app/(tabs)/train.tsx` — card removal, spacer
- `app/(tabs)/history/index.tsx` — card removal, spacer
- `app/exercises/[exerciseId].tsx` — inputs, PrimaryButton
- `app/routines/[routineId].tsx` — inputs, PrimaryButton
- `app/train/session/[sessionId].tsx` — inputs, PrimaryButton, title dinamico
- `src/components/AppUi.tsx` — PrimaryButton, StatItem
- `.gitignore` — patrones de seguridad
