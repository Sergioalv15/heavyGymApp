# Tasks - NNN nombre feature

## Proposito

Checklist ejecutable para implementar y verificar la feature sin ambiguedad.

> Referencia obligatoria: `README.md` → "Reglas UI/UX transversales" + "Checklist UI/UX comun para todas las features".

## Estado de feature

Seleccionar uno y mantenerlo consistente con `constitution/roadmap.md`:

- [ ] pendiente
- [ ] implementado
- [ ] verificado

## Implementacion

- [ ] Definir/actualizar ruta en Expo Router (`app/...`) segun spec.
- [ ] Implementar logica de pantalla en TypeScript estricto (sin `any` injustificado).
- [ ] Integrar persistencia local-first via `src/db/gymRepository.ts` cuando aplique.
- [ ] Agregar o ajustar migracion en `src/db/migrations.ts` si cambia schema.
- [ ] Reusar `AppUi.tsx` y tokens de `src/theme.ts` para mantener consistencia visual.

## Verificacion funcional

- [ ] Flujo principal cumple criterios funcionales de `spec.md`.
- [ ] Escenario `empty` visible y accionable.
- [ ] Escenario `loading` visible con feedback claro.
- [ ] Escenario `error` visible con mensaje comprensible y recuperacion.
- [ ] Escenario `success/data` muestra informacion correcta.

## Verificacion UX/UI

- [ ] Mobile-first: experiencia base validada en movil.
- [ ] Responsive: layout usable en web sin romper jerarquia visual.
- [ ] Legibilidad: datos clave se entienden rapido (labels, contraste, jerarquia).
- [ ] Tema centralizado: sin colores/tokens hardcodeados fuera del sistema de tema.
- [ ] Navegacion predecible: volver/cancelar/cerrar/continuar se comportan de forma consistente.
- [ ] Accion principal visible y entendible sin explorar toda la pantalla.

## Verificacion accesibilidad

- [ ] Ninguna accion critica depende de hover.
- [ ] Controles interactivos visibles y con area tactil razonable.
- [ ] Mensajes de estado/error en español claro y accionable.
- [ ] La informacion no depende solo del color.

## Verificacion tecnica minima

- [ ] `npm run typecheck` ejecutado (o bloqueo documentado).
- [ ] Sin scripts inventados fuera de `package.json`.
- [ ] Cambios alineados con local-first + Expo Router + SQLite + TS strict.

## Evidencia de cierre

| Item | Evidencia |
|---|---|
| Feature status final | [pendiente/implementado/verificado] |
| Archivos principales tocados | [lista breve] |
| Riesgos abiertos | [si/no + detalle] |
| Pendientes post-merge | [si/no + detalle] |
