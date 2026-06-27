# 007 · Tema claro/oscuro persistente — Plan

## Enfoque

Tratar el tema como capacidad transversal, no como pantalla independiente. El provider carga la preferencia desde SQLite y expone colores semanticos al resto de la UI.

## Archivos principales

| Archivo | Responsabilidad |
|---------|-----------------|
| `src/theme.ts` | Paletas, contexto, provider, `useTheme`, `toggleMode`. |
| `app/_layout.tsx` | Ubica `ThemeProvider` dentro de `SQLiteProvider`. |
| `app/(tabs)/index.tsx` | Toggle visible para el usuario. |
| `src/db/gymRepository.ts` | `getAppThemeMode` y `setAppThemeMode`. |
| `src/db/schema.ts` / `src/db/migrations.ts` | Tabla `app_settings`. |

## Decisiones

- La preferencia vive en SQLite para respetar la arquitectura local-first.
- Solo se aceptan dos modos: `light` y `dark`.
- El toggle esta en Inicio porque no hay seccion de ajustes.
- Los colores son tokens semanticos para evitar acoplar pantallas a colores crudos.

## Riesgos y mitigaciones

| Riesgo | Mitigacion actual |
|--------|-------------------|
| Preferencia corrupta | `getAppThemeMode` ignora valores que no sean `light` o `dark`. |
| Provider sin SQLite | `ThemeProvider` esta dentro de `SQLiteProvider` en el layout raiz. |
| Inconsistencia visual | Componentes compartidos y pantallas consumen `useTheme`. |
| Persistencia duplicada | Una sola clave `theme_mode` en `app_settings`. |

## Verificacion

- Cambiar a modo oscuro y cerrar/reabrir app.
- Cambiar a modo claro y cerrar/reabrir app.
- Revisar Inicio, tabs, formularios, sesion e historial en ambos modos.
- Confirmar que `app_settings.theme_mode` contiene `light` o `dark`.

## Checklist UI/UX aplicado

- [ ] Mobile-first validado para el toggle y el impacto visual global.
- [ ] Sin hover-only para accion de cambio de tema.
- [ ] Estado de carga/fallo de preferencia contemplado en verificacion manual.
- [ ] Contraste y legibilidad de datos de entrenamiento confirmados en claro y oscuro.
- [ ] Navegacion/back sin cambios inesperados tras alternar tema.
- [ ] Consistencia de tema centralizado confirmada entre features.
