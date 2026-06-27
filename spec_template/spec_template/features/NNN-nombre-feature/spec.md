# NNN - nombre feature

## Proposito

Definir QUE se entrega en esta feature (funcional + UX/UI) para que la revision sea objetiva desde el inicio.

## Alcance

- [ ] Comportamiento principal de negocio definido.
- [ ] Pantallas/rutas afectadas identificadas (Expo Router).
- [ ] Persistencia local-first en SQLite definida cuando aplique.
- [ ] Fuera de alcance declarado explicitamente.

## Contexto de usuario

| Item | Definicion |
|---|---|
| Usuario objetivo | [quien usa esta feature] |
| Necesidad principal | [problema concreto que resuelve] |
| Momento de uso | [cuando aparece en el flujo] |

## UX/UI esperado (obligatorio)

> Referencia obligatoria: `spec_template/spec_template/README.md` → "Reglas UI/UX transversales".

| Area | Requisito |
|---|---|
| Mobile-first | La experiencia base se define en movil; web se adapta sin perder claridad. |
| Accesibilidad | Sin interacciones solo-hover para acciones criticas; controles visibles, labels claros y contraste suficiente. |
| Estados de UI | Definir `empty`, `loading`, `error`, `success/data`. |
| Legibilidad | Datos clave (ejercicio/series/reps/peso/fecha) con jerarquia y copy claro. |
| Navegacion | Comportamiento de volver/cancelar/cerrar consistente y predecible. |
| Tema | Usar tokens centralizados (`src/theme.ts`, `AppUi.tsx`), sin hardcode visual. |

## Criterios de aceptacion

### Funcionales

1. [criterio funcional 1]
2. [criterio funcional 2]

### UX/UI

1. [criterio UX verificable]
2. [criterio de estado visible: empty/loading/error/success]
3. [criterio de navegacion/back predecible]
4. [criterio de accesibilidad basica: no hover-only + contraste + labels]

### Tecnicos

1. TypeScript `strict` sin relajar reglas.
2. Sin romper arquitectura local-first (SQLite como fuente de verdad).
3. Sin introducir SQL de dominio en pantallas si corresponde a repositorio.

## Fuera de alcance

- [item fuera de alcance 1]
- [item fuera de alcance 2]

## Escenarios minimos (Given/When/Then)

### Escenario 1 - Exito principal

- **Given:** [estado inicial]
- **When:** [accion del usuario]
- **Then:** [resultado esperado + estado UI]

### Escenario 2 - Empty

- **Given:** [sin datos]
- **When:** [entrada a pantalla]
- **Then:** [mensaje/accion empty state]

### Escenario 3 - Error

- **Given:** [falla controlada]
- **When:** [operacion]
- **Then:** [feedback comprensible + accion de recuperacion]
