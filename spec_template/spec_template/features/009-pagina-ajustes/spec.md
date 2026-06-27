# 009 · Página de ajustes

**Estado:** implementado (shell vacía)

## Que hace

Agrega un botón de engranaje en el header del inicio y una ruta `/settings` con una pantalla de ajustes lista para recibir configuración.

## Por que

Centralizar configuración de la app (tema, privacidad, créditos, etc.) en un solo lugar accesible desde cualquier punto de la app.

## Alcance actual

- Ruta `app/settings.tsx`.
- Botón `settings-outline` (Ionicons) en el header del inicio, al lado del ThemeToggle.
- Botón de volver con `router.back()`.
- Diseño minimalista: solo título "Ajustes" por ahora.

## Criterios de aceptacion

- [x] El botón de ajustes es visible en el header del inicio.
- [x] Al presionarlo navega a `/settings`.
- [x] La página de ajustes tiene botón de volver al inicio.
- [x] Espaciado y tipografía consistentes con el resto de la app.

## Archivos tocados

- `app/settings.tsx` — nueva página
- `app/(tabs)/index.tsx` — botón engranaje en headerActions
