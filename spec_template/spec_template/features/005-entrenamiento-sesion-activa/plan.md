# 005 · Entrenamiento y sesion activa — Plan

## Enfoque

Separar seleccion de rutina y ejecucion de sesion. La seleccion vive en la tab Entrenar; la sesion activa vive en una ruta dedicada y persiste cada accion relevante en SQLite.

## Archivos principales

| Archivo | Responsabilidad |
|---------|-----------------|
| `app/(tabs)/train/index.tsx` | Lista rutinas, muestra sesion activa e inicia entrenamientos. |
| `app/train/session/[sessionId].tsx` | UI de sesion, edicion de series y finalizacion. |
| `src/db/gymRepository.ts` | APIs de sesiones activas, series y finalizacion. |
| `src/utils/userError.ts` | Mensajes de error seguros para alertas. |
| `src/utils/date.ts` | Formato de fecha/hora. |

## Decisiones

- Solo una sesion activa evita conflictos de continuidad.
- Los nombres de rutina y ejercicios se copian al iniciar para preservar historial.
- Las series se guardan individualmente para reducir perdida de datos durante el entrenamiento.
- Al finalizar se navega a Historial con parametros para abrir la sesion recien completada.

## Riesgos y mitigaciones

| Riesgo | Mitigacion actual |
|--------|-------------------|
| Doble inicio de sesion | Validacion transaccional en `startWorkoutSession`. |
| Edicion de historial | Guards de repositorio antes de insertar/actualizar/borrar sets. |
| Entrada decimal con coma | Parseo `value.replace(',', '.')` en UI. |
| Reps decimales | UI marca `NaN` y repositorio exige entero. |
| Perdida por navegar | Cada add/save/delete escribe en SQLite y recarga detalle. |

## Verificacion

- Iniciar sesion desde una rutina con varios ejercicios.
- Añadir varias series y confirmar indices incrementales.
- Confirmar que una serie nueva hereda valores de la anterior.
- Editar peso, reps y RIR.
- Intentar guardar reps decimales y revisar error.
- Finalizar y confirmar apertura en Historial.

## Checklist UI/UX aplicado

- [ ] Mobile-first validado en seleccion de rutina y sesion activa.
- [ ] Estados `empty/loading/error/success` revisados en Entrenar y detalle de sesion.
- [ ] Sin hover-only para acciones criticas de entrenamiento.
- [ ] Legibilidad validada para peso/reps/RIR/tiempos durante registro.
- [ ] Navegacion/back/continuar consistente al reanudar y finalizar.
- [ ] Consistencia de tema centralizado en todo el flujo.
