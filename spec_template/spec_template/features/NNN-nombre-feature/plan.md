# Plan - NNN nombre feature

## Proposito

Definir COMO se implementa la feature: flujo de usuario, estados de UI, impacto tecnico y limites de arquitectura.

## Resumen de implementacion

> Alinear decisiones con `README.md` → "Reglas UI/UX transversales" y "Checklist UI/UX comun".

| Tema | Decision |
|---|---|
| Arquitectura | [pantalla coordina estado; dominio en repositorio] |
| Persistencia | [SQLite local-first, tablas/repositorio afectados] |
| Navegacion | [rutas Expo Router involucradas] |
| UI base | [componentes de `AppUi.tsx` y tokens de `src/theme.ts`] |

## Flujo de usuario (obligatorio)

1. Usuario entra a [ruta/pantalla].
2. Ve estado inicial (`loading` o `empty`).
3. Ejecuta accion principal [accion].
4. Sistema confirma resultado en estado `success/data`.
5. Si falla, se muestra estado `error` con recuperacion.

## Matriz de estados UI (obligatorio)

| Estado | Trigger | UI visible | Accion de usuario |
|---|---|---|---|
| empty | [sin datos] | [mensaje + CTA] | [accion para crear/iniciar] |
| loading | [consulta/proceso en curso] | [skeleton/spinner + copy] | [esperar o cancelar si aplica] |
| error | [fallo controlado] | [mensaje comprensible] | [reintentar/volver] |
| success/data | [datos listos] | [contenido principal] | [acciones secundarias] |

## Archivos previstos

| Archivo | Tipo de cambio | Motivo |
|---|---|---|
| `app/...` | Crear/Editar | [pantalla/ruta] |
| `src/db/gymRepository.ts` | Editar | [persistencia dominio] |
| `src/components/AppUi.tsx` | Editar opcional | [reutilizacion de UI] |
| `src/theme.ts` | Editar opcional | [token global justificado] |

## Riesgos y mitigaciones

| Riesgo | Impacto | Mitigacion |
|---|---|---|
| Estado UX incompleto | Experiencia inconsistente | Validar matriz empty/loading/error/success en tareas |
| Acople UI-datos | Mantenimiento dificil | Mantener SQL/logica de dominio en repositorio |
| Inconsistencia visual | Baja legibilidad | Reusar tema centralizado y componentes compartidos |

## Checklist de readiness

- [ ] Flujo de usuario completo y revisable.
- [ ] Estados de UI definidos y mapeados a triggers.
- [ ] Impacto en SQLite/repositorio identificado.
- [ ] Mobile-first validado primero; web solo adapta layout.
- [ ] Accesibilidad basica considerada (sin hover-only critico, copy claro, controles visibles, contraste).
- [ ] Navegacion y back/cancelar/cerrar documentados de forma predecible.
- [ ] Legibilidad de datos clave validada (jerarquia, labels, densidad visual).
- [ ] Tema centralizado respetado (sin colores/tokens hardcodeados).
- [ ] Alcance acotado y fuera de alcance explicito.
