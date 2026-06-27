# spec/ — SDD para Heavy

Esta carpeta documenta el estado real actual de Heavy a partir del codigo existente. El objetivo no es solo describir features, sino habilitar revision efectiva desde el inicio: producto, UX/UI, estados de pantalla y verificacion.

**Uso recomendado:** copia esta carpeta como `spec/` en la raiz del proyecto si quieres usarla como baseline de SDD. Para cambios futuros, crea una nueva carpeta numerada despues de las existentes y actualiza `constitution/roadmap.md`.

## Estructura

```
spec/
├── constitution/            # reglas estables del producto
│   ├── mission.md           # qué construimos y para quién
│   ├── tech-stack.md        # stack, convenciones y límites técnicos
│   └── roadmap.md           # feature set actual y orden de revision
└── features/                # una carpeta por feature/capacidad real
    ├── 001-fundacion-local-first-sqlite/
    ├── 002-dashboard-inicio/
    ├── 003-biblioteca-ejercicios/
    ├── 004-gestion-rutinas/
    ├── 005-entrenamiento-sesion-activa/
    ├── 006-historial-sesiones/
    ├── 007-tema-persistente/
    └── NNN-nombre-feature/       # plantilla reusable con archivos trackeados
```

## Camino rápido

1. Lee `constitution/mission.md` para confirmar que la idea encaja con Heavy.
2. Lee `constitution/tech-stack.md` para confirmar que el plan respeta Expo Router, SQLite local y TypeScript estricto.
3. Usa `constitution/roadmap.md` para decidir el orden de revision.
4. Lee la `spec.md` de la feature para revisar alcance, criterios de aceptacion, UX/UI esperado y fuera de alcance.
5. Lee la `plan.md` para comprobar flujo de usuario, estados de UI, archivos, decisiones y riesgos.
6. Usa `tasks.md` como checklist de implementacion y verificacion funcional, UX, accesibilidad y responsive.

## Modelo de revision reforzado

Objetivo: evitar specs teoricas. Cada artefacto debe ayudar a verificar comportamiento real.

| Artefacto | Debe incluir | Para que sirve en revision |
|---|---|---|
| `spec.md` | alcance funcional + UX/UI, criterios de aceptacion y estados visibles al usuario | confirmar QUE se promete entregar |
| `plan.md` | flujo de usuario, estados de UI (empty/loading/error/success), impacto tecnico y archivos | confirmar COMO se implementa |
| `tasks.md` | checklist ejecutable con verificacion funcional + UX + accesibilidad + responsive | confirmar QUE ya se verifico de forma objetiva |

### Estados de feature (obligatorio)

Usar estados precisos en `roadmap.md` y en cada `tasks.md`:

- `implementado` — codigo existe y comportamiento base funciona.
- `verificado` — implementado + typecheck + checklist funcional/UX/A11y/responsive completado.
- `pendiente` — aun no implementado o bloqueado.

No usar estados ambiguos como "casi", "listo parcial" o equivalentes.

## Reglas de revisión

- La constitución manda: si una feature contradice la misión o los límites técnicos, se replantea la feature.
- Toda persistencia nueva pasa por `src/db/gymRepository.ts`; las pantallas no deben acumular SQL de dominio.
- Todo cambio de esquema requiere migración incremental con guards en `src/db/migrations.ts`.
- La app es local-first: SQLite es la fuente de verdad y no se asume backend.
- La verificación mínima local es `npm run typecheck`; no se deben inventar scripts inexistentes.
- Cada feature debe exponer explicitamente estados empty/loading/error/success en spec/plan/tasks.
- Todo criterio de UX debe poder revisarse en movil primero y validarse sin depender de hover.
- Las carpetas existentes en `features/` reflejan comportamiento derivado del codigo actual; no deben mezclarse con ideas futuras sin implementacion.

## Reglas UI/UX transversales

Estas reglas existen para mantener coherencia y cohesion entre features, incluso si cambian las sesiones de trabajo, las personas que escriben las specs o el orden de implementacion futuro.

### Principios obligatorios

- **Mobile-first siempre:** la experiencia base se diseña y se revisa primero en movil.
- **Datos antes que decoracion:** pesos, reps, RIR, fechas, estados y nombres deben leerse rapido.
- **Un objetivo principal por pantalla:** cada vista debe dejar clara su accion principal.
- **Tema centralizado:** colores, spacing y variantes salen de `src/theme.ts` y `src/components/AppUi.tsx`.
- **Sin hover-only:** ninguna accion critica puede depender solo de hover o precision extrema.
- **Accesibilidad basica no negociable:** contraste suficiente, labels claros y estados comprensibles.
- **Estados visibles siempre:** toda feature con datos o acciones asincronas define `empty`, `loading`, `error` y `success/data` cuando aplique.
- **Navegacion predecible:** volver, continuar, cancelar y cerrar deben comportarse de forma consistente.

### Checklist UI/UX comun para todas las features

- [ ] La accion principal de la pantalla es evidente en menos de unos segundos.
- [ ] No hay scroll horizontal en movil.
- [ ] Los elementos interactivos son faciles de tocar y tienen feedback visible.
- [ ] El contenido importante aparece antes que acciones secundarias.
- [ ] El estado vacio orienta al usuario sobre que hacer despues.
- [ ] El estado de carga no parece un bloqueo silencioso.
- [ ] El estado de error explica que paso y como seguir.
- [ ] La informacion no depende solo del color.
- [ ] El contraste sigue siendo legible en claro y oscuro.
- [ ] La pantalla mantiene coherencia visual con el resto de la app.

### Convenciones de consistencia

- Reusar patrones existentes antes de inventar uno nuevo.
- Si una feature rompe un patron visual o de navegacion, debe justificarlo explicitamente en `plan.md`.
- Si aparece un nuevo patron reutilizable, debe elevarse a `AppUi.tsx`, `src/theme.ts` o a esta documentacion.
- Ninguna feature se considera realmente estable si su UX solo funciona en el mejor caso y no documenta vacio, carga y error.
- La coherencia entre features importa mas que la creatividad aislada de una pantalla.

## Checklist para revisar una feature existente

- [ ] La `spec.md` coincide con las rutas y pantallas reales.
- [ ] La `spec.md` documenta comportamiento funcional y UX/UI verificable.
- [ ] La `plan.md` nombra archivos y define flujo de usuario + estados de UI.
- [ ] La `tasks.md` distingue implementacion de verificacion funcional/UX/accesibilidad/responsive.
- [ ] Si hay datos, la conducta coincide con `src/db/gymRepository.ts` y `src/db/migrations.ts`.
- [ ] `npm run typecheck` pasa o queda anotado por que no pudo ejecutarse.
- [ ] `constitution/roadmap.md` refleja el estado real del feature set.

## Nota sobre la plantilla vacia

La carpeta `features/NNN-nombre-feature/` SI forma parte de la plantilla y debe mantenerse con archivos trackeados en git:

- `spec.md`
- `plan.md`
- `tasks.md`
- `template-note.md`

Las features reales del baseline actual de Heavy son las carpetas numeradas `001` a `007`. `NNN-nombre-feature/` queda como base reutilizable para nuevas funcionalidades sin recrear estructura manualmente.
