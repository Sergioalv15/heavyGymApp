# Nota de plantilla reusable

## Proposito

Esta carpeta existe para que nuevas features arranquen con estructura completa y revisable desde el primer commit.

## Como usar esta carpeta

1. Copia `NNN-nombre-feature/` a un nuevo numero real (ej: `008-mi-feature`).
2. Completa `spec.md` con alcance funcional + UX/UI verificable.
3. Completa `plan.md` con flujo de usuario y matriz de estados UI.
4. Ejecuta `tasks.md` como checklist de implementacion + verificacion.
5. Actualiza `constitution/roadmap.md` con estado preciso (`pendiente`, `implementado`, `verificado`).

## Reglas no negociables

- Mantener alineacion con local-first (SQLite), Expo Router y TypeScript estricto.
- Incluir siempre estados `empty/loading/error/success`.
- Diseñar mobile-first y validar responsive en web.
- Evitar interacciones que dependan solo de hover.
- Reusar tema centralizado (`src/theme.ts`) y UI compartida (`AppUi.tsx`).
- Mantener navegacion y comportamiento de back/cancelar/cerrar consistentes.
- Priorizar legibilidad de datos de entrenamiento (peso/reps/RIR/fechas).

## Regla de consistencia transversal

Antes de cerrar una nueva feature, validar explicitamente la alineacion con:

- `README.md` → "Reglas UI/UX transversales"
- `README.md` → "Checklist UI/UX comun para todas las features"

## Nota de control de version

Esta carpeta y sus archivos (`spec.md`, `plan.md`, `tasks.md`, `template-note.md`) deben mantenerse trackeados en git para que la plantilla no se pierda entre cambios.
