# Tech stack y convenciones

Esta es la referencia técnica para cualquier spec de Heavy. Si un plan necesita romper una regla de esta página, debe explicarlo antes de implementar.

## Tecnologías

- **Lenguaje:** TypeScript en modo `strict`.
- **Framework:** Expo SDK 56 con React Native 0.85 y React 19.
- **Navegación:** Expo Router desde `app/`; `app.json` registra el plugin `expo-router`.
- **Persistencia:** `expo-sqlite`; SQLite local es la fuente de verdad.
- **UI:** React Native, componentes compartidos en `src/components/AppUi.tsx` y tema en `src/theme.ts`.
- **Plataformas:** iOS, Android y web, según `app.json`.
- **Verificación:** `npm run typecheck`; no hay scripts versionados de test ni lint.
- **Build/distribución:** Expo/EAS configurado con perfiles en `eas.json`.

## Archivos / módulos clave

- `app/_layout.tsx` — wiring raíz: gesture handler, SQLite provider, theme provider y stack.
- `app/(tabs)/_layout.tsx` — navegación principal por pestañas.
- `app/(tabs)/index.tsx` — entrada de dashboard/resumen.
- `app/(tabs)/exercises/index.tsx` y `app/exercises/*` — listado, búsqueda y detalle de ejercicios.
- `app/(tabs)/routines.tsx` y `app/routines/[routineId].tsx` — listado y edición de rutinas.
- `app/(tabs)/train.tsx` y `app/train/session/[sessionId].tsx` — inicio y ejecución de entrenamientos.
- `app/(tabs)/history/index.tsx` y `app/history/[sessionId].tsx` — historial y detalle de sesiones completadas.
- `src/db/schema.ts` — schema base de SQLite.
- `src/db/migrations.ts` — inicialización y migraciones incrementales.
- `src/db/gymRepository.ts` — frontera principal de acceso a datos del dominio.
- `src/components/AppUi.tsx` — primitivas reutilizables de UI.
- `src/theme.ts` — tokens visuales, colores, spacing y persistencia del modo de tema.

## Comandos

- `npm install` — instala dependencias.
- `npm run start` — arranca Expo para desarrollo.
- `npm run android` — arranca Expo apuntando a Android.
- `npm run ios` — arranca Expo apuntando a iOS.
- `npm run typecheck` — ejecuta `tsc --noEmit`; verificación mínima antes de cerrar cambios.

## Modelo de datos / dominio

- `exercises` — catálogo local de ejercicios; `name` es obligatorio, `notes` y `muscle_group` son opcionales.
- `routines` — rutina editable con nombre y notas.
- `routine_exercises` — une rutina y ejercicio con `position`; cada posición es única por rutina.
- `workout_sessions` — sesión iniciada desde una rutina o snapshot; `status` solo puede ser `active` o `completed`.
- `session_exercises` — snapshot de los ejercicios de la sesión; conserva `exercise_name_snapshot` aunque cambie el catálogo.
- `sets` — series registradas; `weight`, `reps` y `rir` pueden ser nulos para permitir registro progresivo.
- `app_settings` — ajustes locales por clave, como el modo de tema.

## Convenciones

- Mantener TypeScript estricto: evitar `any`, modelar nulos explícitamente y validar ids de rutas antes de consultar.
- No escribir SQL de dominio dentro de pantallas si puede vivir en `src/db/gymRepository.ts`.
- Si cambia el schema, añadir migración incremental con guard en `src/db/migrations.ts`.
- Mantener las pantallas como coordinadoras de estado, navegación y feedback de usuario.
- Reutilizar `AppUi.tsx` para UI común antes de crear componentes aislados.
- Usar textos de usuario en español y errores comprensibles con `toUserMessage` cuando aplique.
- Mantener nombres descriptivos en inglés para código y copy visible en español.
- No añadir scripts, dependencias o bootstrap de fuentes sin necesidad clara.

## Estilo visual

- Usar el tema centralizado en `src/theme.ts`; no duplicar colores sueltos en nuevas pantallas.
- Respetar el estilo actual: tarjetas, espaciado consistente, tipografía del sistema y jerarquía clara.
- Mantener layouts útiles en móvil primero y funcionales en web.
- Preservar `userInterfaceStyle: automatic` y la persistencia local del modo cuando se toque el tema.
- Priorizar legibilidad de datos de entrenamiento sobre ornamentación.

## Reglas UX/UI obligatorias

Estas reglas son mandatorias para nuevas specs, planes y tareas. Si una feature no las cumple, no se considera cerrada.

| Area | Regla obligatoria | Verificacion minima |
|---|---|---|
| Mobile-first | Diseñar y decidir primero para viewport movil; web es adaptacion sin romper jerarquia ni lectura. | Capturas o descripcion de layout movil + comportamiento web equivalente. |
| Interacciones accesibles | Todo control interactivo debe ser alcanzable sin hover y con target tactil claro. | Revisar que no existan acciones solo por hover y que botones/acciones sean visibles. |
| Estados de UI | Cada pantalla con datos debe definir estados `empty`, `loading`, `error`, `success/data`. | `spec.md` y `plan.md` listan estados; `tasks.md` los verifica explicitamente. |
| Legibilidad de datos | Datos de entrenamiento (series, reps, peso, fecha) deben tener contraste, jerarquia y labels claros. | Checklist UX confirma lectura rapida y comprension sin ambiguedad. |
| Tema centralizado | Colores, spacing y tokens salen de `src/theme.ts`/`AppUi.tsx`; no hardcode por pantalla. | Revisar cambios visuales contra tokens y componentes compartidos. |
| Feedback de errores | Errores deben usar copy comprensible en español y accion sugerida cuando aplique. | Escenarios de error documentados y comprobables en tareas. |

### Tema del sistema vs tema persistido

- `userInterfaceStyle: automatic` define que la app puede seguir el tema del sistema operativo.
- El ajuste persistido en `app_settings` (modo de tema en `src/theme.ts`) define preferencia explicita del usuario dentro de la app.
- Regla de prioridad: si existe preferencia persistida valida, esa preferencia manda; si no existe, la app hereda tema del sistema.
- Toda spec/plan que toque tema debe declarar esta prioridad para evitar comportamiento ambiguo.

## Límites duros

- No asumir backend, autenticación remota ni sincronización cloud dentro de una feature si no está especificado.
- No introducir SQL nuevo en pantallas para operaciones persistentes del dominio.
- No romper compatibilidad con Expo SDK 56 sin documentar migración y revisar docs de esa versión.
- No inventar scripts de test/lint que no existan en `package.json`.
- No añadir fuentes personalizadas ni dependencias visuales pesadas sin un caso de uso explícito.
- No cerrar una feature que cambia código sin intentar `npm run typecheck`.
