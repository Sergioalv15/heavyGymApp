# 002 · Inicio y resumen de progreso — Plan

## Enfoque

Mantener Inicio como pantalla de lectura y navegacion. La logica de agregacion vive en el repositorio; la pantalla solo presenta datos y rutas.

## Archivos principales

| Archivo | Responsabilidad |
|---------|-----------------|
| `app/(tabs)/index.tsx` | UI de dashboard, acciones rapidas, estado activo, ultima sesion y tema. |
| `src/db/gymRepository.ts` | `getDashboardSummary` y `listTopBestMarks`. |
| `src/utils/date.ts` | Formato de fechas para sesion activa y ultima sesion. |
| `src/theme.ts` | Colores y toggle consumido por Inicio. |

## Decisiones

- Inicio no duplica calculos SQL: usa APIs de repositorio.
- Las mejores marcas se muestran como una vista compacta de maximo tres entradas.
- La sesion activa y la ultima sesion son accesos directos, no editores embebidos.
- El cambio de tema se ubica en Inicio porque no existe pantalla de ajustes.

## Riesgos y mitigaciones

| Riesgo | Mitigacion actual |
|--------|-------------------|
| Datos obsoletos al volver de otra tab | `useFocusEffect` recarga cada vez que Inicio gana foco. |
| Dashboard demasiado cargado | Se agrupa en tarjetas: resumen, marcas, acciones, sesion activa y ultima sesion. |
| Deep link interno a historial repetido | Se pasa `openRequest=Date.now()` para forzar nueva apertura. |

## Verificacion

- Crear datos base y confirmar que los contadores cambian.
- Registrar una serie con peso y confirmar que aparece en mejores marcas.
- Iniciar una sesion y confirmar que Inicio ofrece reanudar.
- Completar una sesion y confirmar que Inicio ofrece abrirla en Historial.

## Checklist UI/UX aplicado

- [ ] Mobile-first validado: CTA principal visible sin depender de hover.
- [ ] Estados `empty/loading/error/success` comprobados en resumen y mejores marcas.
- [ ] Legibilidad validada para peso/reps/RIR/fechas en claro y oscuro.
- [ ] Navegacion/back mantiene comportamiento consistente al entrar/salir de rutas enlazadas.
- [ ] Tema centralizado respetado sin colores hardcodeados.
