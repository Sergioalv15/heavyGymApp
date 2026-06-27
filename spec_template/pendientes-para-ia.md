# Pendientes de producción — instrucciones para otra IA

Este archivo es el handoff corto. Seguí los pasos en orden. No improvises.

## Estado actual confirmado

Ya está hecho:

- `babel.config.js` sin `expo-router/babel`.
- `app.json` con config base de release y placeholders.
- `eas.json` creado.
- `.nvmrc` y `.env.example` creados.
- `src/components/ErrorBoundary.tsx` creado.
- `src/utils/logger.ts` creado.
- `src/utils/userError.ts` expandido.
- `app/_layout.tsx` cableado con `GestureHandlerRootView`, `AppErrorBoundary`, `SQLiteProvider`, `ThemeProvider`, `StatusBar`.
- `src/theme.tsx` respeta tema del sistema si no hay preferencia persistida.
- `app/train/session/[sessionId].tsx` tiene confirmación antes de borrar serie y finalizar sesión.
- `src/components/AppUi.tsx` usa `KeyboardAvoidingView` en `Screen`.
- ESLint 9 flat config creado en `eslint.config.js`.
- Jest configurado en `jest.config.js`.
- Tests creados:
  - `src/utils/userError.test.ts`
  - `src/utils/date.test.ts`
  - `src/constants/muscleGroups.test.ts`
- CI creado en `.github/workflows/ci.yml`.
- `globals.d.ts` creado para que TypeScript reconozca globals de Jest.
- Sentry instalado y cableado de forma segura cuando `EXPO_PUBLIC_SENTRY_DSN` existe.
- `PRIVACY.md` y `TERMS.md` creados en la raíz.

Verificaciones ya vistas:

```sh
npm run lint
npm run typecheck
npm test
```

Las tres llegaron a verde durante la sesión. Si tocás algo, corré todo de nuevo.

---

## Pendiente 1 — Ejecutar verificación final completa

### Objetivo

Confirmar que el estado actual queda verde antes de seguir.

### Pasos

1. Abrí terminal en la raíz del proyecto.
2. Ejecutá:

```sh
npm run lint
npm run typecheck
npm test
```

3. Si falla algo, arreglalo antes de pasar al siguiente pendiente.
4. No cambies configuración si no entendés el error.

### Resultado esperado

- ESLint sin errores.
- TypeScript sin errores.
- Jest con 3 suites pasando y 53 tests pasando.

---

## Pendiente 2 — Instalar y cablear Sentry

### Estado

✅ Hecho.

### Objetivo

Tener crash reporting real sin romper builds si falta DSN.

### Pasos

1. Instalá Sentry con Expo:

```sh
npx expo install @sentry/react-native
```

2. Creá `src/utils/crashReporting.ts`:

```ts
import * as Sentry from '@sentry/react-native';

const sentryDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

export const initCrashReporting = (): void => {
  if (sentryDsn == null || sentryDsn.trim().length === 0) {
    return;
  }

  Sentry.init({
    dsn: sentryDsn,
    tracesSampleRate: __DEV__ ? 1.0 : 0.1,
    enableNative: true,
    environment: __DEV__ ? 'development' : 'production'
  });
};

export const captureException = (error: unknown): void => {
  if (error instanceof Error) {
    Sentry.captureException(error);
  }
};
```

3. En `app/_layout.tsx`, importá y llamá `initCrashReporting()` una sola vez, fuera del componente:

```ts
import { initCrashReporting } from '@/src/utils/crashReporting';

initCrashReporting();
```

4. En `src/components/ErrorBoundary.tsx`, importá `captureException`:

```ts
import { captureException } from '@/src/utils/crashReporting';
```

5. Dentro de `componentDidCatch`, después del `console.error`, agregá:

```ts
captureException(error);
```

6. En `app.json`, agregá el plugin si la doc actual de Sentry para Expo SDK 56 lo pide. Si no estás seguro, consultá docs antes.

7. Verificá:

```sh
npm run typecheck
npm run lint
```

### Resultado esperado

- Si `EXPO_PUBLIC_SENTRY_DSN` está vacío, la app no crashea.
- Si hay DSN real, Sentry recibe errores.

---

## Pendiente 3 — Crear assets reales

### Objetivo

Dejar la app lista para stores visualmente.

### Archivos a crear

Crear carpeta:

```txt
assets/
```

Crear estos archivos:

```txt
assets/icon.png              # 1024x1024
assets/adaptive-icon.png     # 1024x1024
assets/splash.png            # splash centrado
assets/favicon.png           # 48x48 o 64x64
```

### Después editar `app.json`

Agregar:

```json
"icon": "./assets/icon.png",
"splash": {
  "image": "./assets/splash.png",
  "resizeMode": "contain",
  "backgroundColor": "#0D111A"
},
"android": {
  "adaptiveIcon": {
    "foregroundImage": "./assets/adaptive-icon.png",
    "backgroundColor": "#0D111A"
  }
},
"web": {
  "bundler": "metro",
  "favicon": "./assets/favicon.png"
}
```

Ojo: no dupliques keys. Fusioná con las keys existentes.

### Verificación

```sh
npx expo config --type public
```

---

## Pendiente 4 — Reemplazar placeholders de EAS

### Objetivo

Tener builds reales, no config con placeholders.

### Buscar placeholders

Buscar en el repo:

```txt
REEMPLAZAR-PROJECT-ID
REEMPLAZAR_ASC_APP_ID
REEMPLAZAR_TEAM_ID
com.heavy.app
soporte@heavy.app
https://heavy.app/privacy
https://heavy.app/terms
```

### Pasos

1. Ejecutar:

```sh
npx eas init
```

2. Copiar el `projectId` real a `app.json`.
3. Confirmar si `com.heavy.app` es el bundle/package definitivo.
4. Reemplazar Apple ASC App ID y Team ID en `eas.json`.
5. Reemplazar URLs legales y email real.

### Verificación

```sh
npx expo config --type public
npx eas build --platform android --profile preview
```

---

## Pendiente 5 — Crear documentos legales mínimos

### Estado

✅ Hecho.

### Objetivo

Tener Privacy y Terms para stores.

### Archivos

Crear:

```txt
PRIVACY.md
TERMS.md
```

### Contenido mínimo

Usá las plantillas que ya están en:

```txt
spec_template/produccion.md
```

Buscá la sección:

```txt
15.10 Plantilla PRIVACY.md y TERMS.md
```

### Verificación

- Los archivos existen.
- No dicen que hay backend/sync si no existe.
- Declaran que SQLite local no está cifrado.
- Incluyen disclaimer médico.

---

## Pendiente 6 — Crear pantalla “Acerca de”

### Objetivo

Dar soporte real al usuario.

### Archivo sugerido

```txt
app/about.tsx
```

### Debe mostrar

- Nombre de app: Heavy.
- Versión desde `expo-constants`.
- Email soporte.
- Link a Privacy.
- Link a Terms.
- Copy: “Heavy no ofrece consejo médico”.

### Verificación

Abrir la pantalla desde algún lugar visible, idealmente desde Inicio.

---

## Pendiente 7 — Endurecer validaciones del repositorio

### Objetivo

No depender solo de la UI para guardar datos válidos.

### Archivo

```txt
src/db/gymRepository.ts
```

### Cambios

1. En `normalizeExerciseInput`, rechazar nombre vacío:

```ts
if (normalizedName.length === 0) {
  throw new Error('El nombre del ejercicio es obligatorio.');
}
```

2. En `validateSetMetrics`, bloquear negativos y rangos absurdos:

```ts
if (weight != null && (!Number.isFinite(weight) || weight < 0 || weight > 1000)) {
  throw new Error('El peso debe ser un número entre 0 y 1000.');
}

if (reps != null && (!Number.isInteger(reps) || reps < 0 || reps > 1000)) {
  throw new Error('Las repeticiones deben ser un entero entre 0 y 1000.');
}

if (rir != null && (!Number.isFinite(rir) || rir < 0 || rir > 10)) {
  throw new Error('El RIR debe ser un número entre 0 y 10.');
}
```

3. Actualizar `src/utils/userError.test.ts` para incluir esos mensajes nuevos.

### Verificación

```sh
npm run typecheck
npm test
```

---

## Pendiente 8 — Schema hardening + migración

### Objetivo

Que SQLite proteja datos inválidos aunque la UI falle.

### Archivos

```txt
src/db/schema.ts
src/db/migrations.ts
```

### Cambios esperados

Agregar `CHECK` en schema nuevo:

- `position >= 0`
- `set_index > 0`
- `weight >= 0`
- `reps >= 0`
- `rir >= 0`

Agregar índices:

- `idx_workout_sessions_started_at`
- `idx_routine_exercises_exercise_id`
- `idx_sets_completed_at`

### Importante

SQLite no permite modificar constraints fácilmente con `ALTER TABLE`. Para bases existentes, hacé migración segura:

1. crear tabla nueva,
2. copiar datos válidos,
3. dropear tabla vieja,
4. renombrar tabla nueva,
5. recrear índices.

No lo hagas si no vas a escribir tests.

### Verificación

Crear tests de migración antes de tocar esto.

---

## Pendiente 9 — Tests de base de datos

### Objetivo

Cubrir `gymRepository.ts` y migraciones.

### Problema actual

`expo-sqlite` es nativo y no corre directo en Node/Jest.

### Resolver así

Opción recomendada:

1. Instalar adaptador SQLite para Node:

```sh
npm install -D better-sqlite3 @types/better-sqlite3
```

2. Crear un fake que implemente el subset de `SQLiteDatabase` usado por `gymRepository.ts`:

- `execAsync`
- `getFirstAsync`
- `getAllAsync`
- `runAsync`

3. Tests mínimos:

- crear ejercicio,
- crear rutina,
- iniciar sesión,
- agregar serie,
- editar serie,
- borrar serie,
- finalizar sesión,
- listar historial.

### Verificación

```sh
npm test
```

---

## Pendiente 10 — Exportación manual de datos

### Objetivo

Que un usuario no pierda todo si cambia de teléfono.

### Dependencias

```sh
npx expo install expo-file-system expo-sharing
```

### Implementación mínima

1. Crear función en repositorio:

```ts
exportAllData(): Promise<object>
```

2. Exportar tablas:

- `exercises`
- `routines`
- `routine_exercises`
- `workout_sessions`
- `session_exercises`
- `sets`
- `app_settings`

3. Crear botón en “Acerca de”:

```txt
Exportar datos
```

4. Guardar JSON y abrir share sheet.

### Verificación

- Crear datos.
- Exportar JSON.
- Abrirlo y confirmar que contiene todas las tablas.

---

## Pendiente 11 — Actualizar `produccion.md`

### Objetivo

Mantener la auditoría sincronizada con lo hecho.

### Pasos

1. Abrir:

```txt
spec_template/produccion.md
```

2. Marcar Fase 1 como ejecutada parcialmente o completa según lo terminado.
3. Si completaste Sentry, marcar crash reporting como hecho.
4. Si completaste assets, marcar assets como hecho.
5. No digas “listo” si algo sigue pendiente.

---

## Orden recomendado para seguir

1. Verificación final actual.
2. Sentry.
3. Assets.
4. EAS placeholders.
5. Legal docs.
6. Pantalla About.
7. Validaciones repositorio.
8. Schema + migraciones.
9. Tests de DB.
10. Exportación manual.
11. Actualizar `produccion.md`.

---

## Regla para la próxima IA

Después de cada bloque, correr:

```sh
npm run lint
npm run typecheck
npm test
```

Si algo falla, no sigas. Arreglá eso primero.
