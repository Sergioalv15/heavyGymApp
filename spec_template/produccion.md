# Auditoría de producción — Heavy

Esta auditoría evalúa el estado real del código actual de Heavy para responder una sola pregunta: **¿se puede publicar hoy para usuarios reales y sostenerlo en producción?**

La respuesta corta es **no**. La app tiene una base funcional razonable para un MVP local-first, pero todavía le faltan varias piezas obligatorias de producto real: build/release, identidad visual, error handling global, observabilidad, testing, CI/CD, endurecimiento de datos, textos de recovery para usuarios y documentación legal mínima.

---

## 0. Resumen ejecutivo

| Severidad | Cantidad | Qué significa en este contexto |
|---|---:|---|
| Bloqueante | 6 | No debería publicarse mientras exista |
| Crítico | 13 | Riesgo alto de mala UX, soporte manual o pérdida de confianza |
| Alto | 18 | Debe resolverse antes de un lanzamiento abierto |
| Medio | 13 | Mejora importante para estabilidad y mantenibilidad |
| Bajo | 7 | Pulido recomendado |

**Veredicto:** **NO está lista hoy para usuarios reales, pero Fase 0 ya fue ejecutada (ver §14).**

Motivos principales:

1. No existe configuración de release real (`app.json` incompleto, sin `eas.json`, sin `bundleIdentifier`, sin `android.package`, sin `runtimeVersion`, sin assets).
2. No hay **ErrorBoundary global** ni integración de crash reporting.
3. No hay testing automatizado, lint, CI ni proceso de release reproducible.
4. `src/utils/userError.ts` devuelve mensajes crudos y no traduce errores SQLite/restricciones.
5. La app promete una feature de historial “implementada”, pero `app/history/[sessionId].tsx` no es una pantalla real: es un redirect.
6. No hay política de privacidad, términos ni metadata de stores.
7. El modo tema persistido ignora el tema del sistema cuando no hay preferencia guardada.

### Top 10 ítems que SÍ o SÍ deben hacerse antes del primer release público

1. Completar `app.json` con identidad, builds, updates, deep linking y assets.
2. Crear `eas.json` y fijar proceso de builds `development` / `preview` / `production`.
3. Eliminar `expo-router/babel` de `babel.config.js`.
4. Agregar `ErrorBoundary` global + `logger` + Sentry.
5. Reemplazar `src/utils/userError.ts` por un mapper real de errores de negocio/SQLite.
6. Crear assets reales (`icon`, `adaptiveIcon`, `splash`, `favicon`).
7. Agregar tests mínimos de migraciones, repositorio y smoke flow.
8. Agregar GitHub Actions con `typecheck`, `lint`, `test` y build preview.
9. Definir Privacy Policy / Terms / About screen / metadata para App Store y Play Store.
10. Corregir validaciones de persistencia y endurecer schema con `CHECK` + índices faltantes.

### Roadmap recomendado

- **Fase 0 — Hotfix bloqueantes**
  - Configuración de build/release.
  - Error boundary global.
  - Textos de error para usuario.
  - Assets y metadata mínimas.
- **Fase 1 — Pre-release interno**
  - Tests base.
  - Lint + CI.
  - Crash reporting.
  - Correcciones de accesibilidad y teclado.
- **Fase 2 — Beta cerrada**
  - Analytics con opt-out.
  - Exportación manual de datos.
  - Hardening de migraciones e índices.
- **Fase 3 — Lanzamiento público**
  - OTA channels.
  - Checklist stores.
  - Soporte/feedback in-app.
- **Fase 4 — Post-launch**
  - Métricas locales de salud.
  - Refactor de performance en historial y pantallas largas.

---

## 1. Configuración del proyecto y build

### 1.1.1 [BLOQUEANTE] `app.json` está incompleto para una app publicable

**Severidad:** Bloqueante  
**Qué pasa hoy:** `app.json` solo define `name`, `slug`, `version`, `orientation`, `userInterfaceStyle`, `platforms`, `plugins` y `typedRoutes`.  
**Por qué importa en producción:** Sin `ios.bundleIdentifier`, `android.package`, `versionCode`, `buildNumber`, `icon`, `splash`, `adaptiveIcon`, `scheme`, `runtimeVersion` ni `updates`, no hay release serio, no hay OTA controlado y no podés subir a stores.  
**Evidencia (archivo:línea o búsqueda):** `app.json:1-20`.  
**Solución (con código completo):** usar este `app.json` base y reemplazar solo dominios/URLs finales.

```json
{
  "expo": {
    "name": "Heavy",
    "slug": "heavy",
    "version": "1.0.0",
    "orientation": "portrait",
    "userInterfaceStyle": "automatic",
    "scheme": "heavy",
    "platforms": ["ios", "android", "web"],
    "plugins": [
      "expo-router",
      [
        "expo-sqlite",
        {
          "enableFTS": true,
          "useSQLCipher": false
        }
      ],
      [
        "expo-build-properties",
        {
          "ios": {
            "deploymentTarget": "16.0"
          },
          "android": {
            "minSdkVersion": 24,
            "compileSdkVersion": 36,
            "targetSdkVersion": 36
          }
        }
      ]
    ],
    "experiments": {
      "typedRoutes": true
    },
    "icon": "./assets/icon.png",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#0D111A"
    },
    "assetBundlePatterns": ["**/*"],
    "ios": {
      "bundleIdentifier": "com.heavy.app",
      "buildNumber": "1",
      "supportsTablet": false,
      "infoPlist": {
        "ITSAppUsesNonExemptEncryption": false
      }
    },
    "android": {
      "package": "com.heavy.app",
      "versionCode": 1,
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#0D111A"
      },
      "edgeToEdgeEnabled": true,
      "predictiveBackGestureEnabled": true
    },
    "web": {
      "bundler": "metro",
      "favicon": "./assets/favicon.png"
    },
    "runtimeVersion": {
      "policy": "appVersion"
    },
    "updates": {
      "enabled": true,
      "checkAutomatically": "ON_LOAD",
      "fallbackToCacheTimeout": 0,
      "url": "https://u.expo.dev/REEMPLAZAR-PROJECT-ID"
    },
    "extra": {
      "eas": {
        "projectId": "REEMPLAZAR-PROJECT-ID"
      },
      "supportEmail": "soporte@heavy.app",
      "privacyUrl": "https://heavy.app/privacy",
      "termsUrl": "https://heavy.app/terms"
    }
  }
}
```

**Verificación:**

```sh
npx expo config --type public
```

Debe resolver sin warnings estructurales y mostrar `bundleIdentifier`, `package`, `runtimeVersion`, `updates` y assets.

### 1.2.1 [BLOQUEANTE] Falta `eas.json`

**Severidad:** Bloqueante  
**Qué pasa hoy:** El spec técnico menciona `eas.json`, pero el archivo no existe.  
**Por qué importa en producción:** Sin EAS profiles no hay build reproducible, no hay separación entre preview y production, y cada release queda manual.  
**Evidencia (archivo:línea o búsqueda):** raíz del proyecto: `eas.json` ausente.  
**Solución (con código completo):**

```json
{
  "cli": {
    "version": ">= 16.10.0",
    "appVersionSource": "remote"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "channel": "development"
    },
    "preview": {
      "distribution": "internal",
      "channel": "preview"
    },
    "production": {
      "autoIncrement": true,
      "channel": "production"
    }
  },
  "submit": {
    "production": {
      "ios": {
        "ascAppId": "REEMPLAZAR_ASC_APP_ID",
        "appleTeamId": "REEMPLAZAR_TEAM_ID"
      },
      "android": {
        "serviceAccountKeyPath": "./secrets/google-play-service-account.json",
        "track": "production"
      }
    }
  }
}
```

**Verificación:**

```sh
npx eas build:configure
npx eas build --platform android --profile preview
```

### 1.3.1 [CRÍTICO] `babel.config.js` usa `expo-router/babel` deprecado

**Severidad:** Crítico  
**Qué pasa hoy:** `babel.config.js` agrega `plugins: ['expo-router/babel']`.  
**Por qué importa en producción:** En Expo SDK 56 no corresponde mantenerlo; deja configuración vieja y aumenta riesgo de comportamiento raro en upgrades.  
**Evidencia (archivo:línea o búsqueda):** `babel.config.js:1-7`.  
**Solución (con código completo):**

```js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo']
  };
};
```

**Verificación:**

```sh
npm run typecheck
npx expo start --clear
```

### 1.4.1 [MEDIO] No hay `metro.config.js` explícito

**Severidad:** Medio  
**Qué pasa hoy:** Hoy no hace falta sí o sí porque el proyecto no usa SVG transformer ni custom resolver.  
**Por qué importa en producción:** No es un blocker, pero si vas a soportar web real y assets complejos conviene fijar configuración cuando aparezca la primera necesidad.  
**Evidencia (archivo:línea o búsqueda):** raíz: `metro.config.js` ausente.  
**Solución (con código completo):** si no agregás SVG/custom assets, **no crear** archivo todavía. Documentar explícitamente que hoy se mantiene el default de Expo para reducir superficie técnica.  
**Verificación:** no aplica.

### 1.5.1 [ALTO] Falta `.env.example` y política de configuración

**Severidad:** Alto  
**Qué pasa hoy:** No hay `.env`, `.env.example` ni política clara para `EXPO_PUBLIC_*`.  
**Por qué importa en producción:** Cuando sumes Sentry, analytics o URLs legales, sin convención de config terminás hardcodeando datos de entornos.  
**Evidencia (archivo:línea o búsqueda):** raíz: `.env` y `.env.example` ausentes.  
**Solución (con código completo):**

```dotenv
# .env.example
EXPO_PUBLIC_SENTRY_DSN=
EXPO_PUBLIC_POSTHOG_KEY=
EXPO_PUBLIC_POSTHOG_HOST=https://eu.i.posthog.com
EXPO_PUBLIC_SUPPORT_EMAIL=soporte@heavy.app
EXPO_PUBLIC_PRIVACY_URL=https://heavy.app/privacy
EXPO_PUBLIC_TERMS_URL=https://heavy.app/terms
```

Regla:

- `EXPO_PUBLIC_*`: datos públicos embebidos en bundle.
- Secrets reales: solo en EAS Secrets.

**Verificación:**

```sh
npx expo config --type public
```

### 1.6.1 [ALTO] Falta fijar versión de Node

**Severidad:** Alto  
**Qué pasa hoy:** no hay `.nvmrc` ni `engines` en `package.json`.  
**Por qué importa en producción:** builds inconsistentes entre máquinas y CI.  
**Evidencia (archivo:línea o búsqueda):** raíz y `package.json:1-36`.  
**Solución (con código completo):**

```txt
20.19.0
```

```json
{
  "engines": {
    "node": ">=20.19.0 <21"
  }
}
```

**Verificación:**

```sh
node -v
npm install
```

### 1.7.1 [ALTO] Faltan scripts de release

**Severidad:** Alto  
**Qué pasa hoy:** solo existen `start`, `android`, `ios`, `web`, `typecheck`.  
**Por qué importa en producción:** no hay pipeline reproducible de lint/test/build/submit.  
**Evidencia (archivo:línea o búsqueda):** `package.json:6-12`.  
**Solución (con código completo):** sumar mínimo:

```json
{
  "scripts": {
    "start": "expo start",
    "android": "expo start --android",
    "ios": "expo start --ios",
    "web": "expo start --web",
    "typecheck": "tsc --noEmit",
    "lint": "eslint . --ext .ts,.tsx,.js",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:ci": "jest --runInBand --coverage",
    "prepare:release": "npm run lint && npm run typecheck && npm run test:ci"
  }
}
```

**Verificación:** `npm run prepare:release`.

---

## 2. Identidad visual y assets

### 2.1.1 [BLOQUEANTE] No existen iconos ni splash

**Severidad:** Bloqueante  
**Qué pasa hoy:** no existe carpeta `assets/`.  
**Por qué importa en producción:** no podés publicar una app sin iconografía final; además iOS/Android/web esperan assets concretos.  
**Evidencia (archivo:línea o búsqueda):** raíz: `assets/` ausente.  
**Solución (con código completo):** crear:

- `assets/icon.png` — 1024x1024, PNG sin transparencia problemática.
- `assets/adaptive-icon.png` — 1024x1024 foreground.
- `assets/splash.png` — 1242x2436 o vector exportado a PNG centrado.
- `assets/favicon.png` — 48x48.

**Verificación:**

```sh
npx expo start
npx eas build --platform android --profile preview
```

### 2.2.1 [BAJO] Política de fuentes no documentada

**Severidad:** Bajo  
**Qué pasa hoy:** la app usa tipografía del sistema, lo cual es correcto, pero no está explicitado como decisión de producto.  
**Por qué importa en producción:** evita sumar peso innecesario y reduce problemas de render.  
**Evidencia (archivo:línea o búsqueda):** no hay carga de fuentes custom.  
**Solución (con código completo):** documentar: “Heavy usa system font en iOS/Android/Web para maximizar legibilidad, consistencia y performance”.  
**Verificación:** no aplica.

---

## 3. Legal y tiendas

### 3.1.1 [BLOQUEANTE] Falta Privacy Policy

**Severidad:** Bloqueante  
**Qué pasa hoy:** no existe `PRIVACY.md` ni URL pública.  
**Por qué importa en producción:** App Store y Play Store la exigen incluso para apps sin backend.  
**Evidencia (archivo:línea o búsqueda):** raíz: `PRIVACY.md` ausente.  
**Solución (con código completo):** usar la plantilla del apéndice `15.10` y publicarla en web estática.  
**Verificación:** URL accesible desde navegador y enlazada desde la app.

### 3.2.1 [ALTO] Falta Terms of Service

**Severidad:** Alto  
**Qué pasa hoy:** no existe `TERMS.md`.  
**Por qué importa en producción:** reduce ambigüedad legal y aclara que no es consejo médico.  
**Evidencia (archivo:línea o búsqueda):** raíz: `TERMS.md` ausente.  
**Solución (con código completo):** usar la plantilla del apéndice `15.10`.  
**Verificación:** URL accesible y enlazada desde la app.

### 3.3.1 [CRÍTICO] Falta pantalla “Acerca de” dentro de la app

**Severidad:** Crítico  
**Qué pasa hoy:** no existe pantalla de versión, build, links legales y contacto.  
**Por qué importa en producción:** soporte, confianza y troubleshooting quedan ciegos.  
**Evidencia (archivo:línea o búsqueda):** no hay ruta/settings/about.  
**Solución (con código completo):** crear una pantalla simple con:

- versión semántica,
- build number/version code,
- enlace a Privacy,
- enlace a Terms,
- mail de soporte,
- botón “Copiar datos de diagnóstico”.

**Verificación:** abrir la pantalla y comprobar que muestra versión/build reales.

### 3.4.1 [ALTO] Falta metadata de stores

**Severidad:** Alto  
**Qué pasa hoy:** no hay copy de store ni checklist de screenshots.  
**Por qué importa en producción:** retrasa release aunque el binario esté bien.  
**Evidencia (archivo:línea o búsqueda):** no existe documentación de stores.  
**Solución (con código completo):** plantilla inicial:

- **Nombre:** Heavy
- **Subtítulo iOS:** Registrá tu entrenamiento de fuerza
- **Descripción corta Android:** Rutinas, sesiones e historial de gym guardados en tu dispositivo.
- **Descripción larga:**

```md
Heavy te ayuda a organizar rutinas y registrar entrenamientos de fuerza sin depender de conexión ni de cuentas online.

Con Heavy podés:
- crear y ordenar ejercicios,
- armar rutinas repetibles,
- registrar series con peso, repeticiones y RIR,
- revisar tu historial por día y por sesión,
- mantener tus datos guardados localmente en tu dispositivo.

Heavy prioriza rapidez, claridad y control local de tus registros.

Importante: Heavy no ofrece consejo médico ni reemplaza a un profesional de salud o entrenamiento.
```

Screenshots mínimos:

- iPhone 6.7"
- iPhone 6.5"
- Android phone
- Tablet opcional si luego se soporta formalmente

**Verificación:** checklist completo antes de crear fichas en stores.

### 3.5.1 [MEDIO] Falta postura explícita de privacidad local-first

**Severidad:** Medio  
**Qué pasa hoy:** la app procesa hábitos de entrenamiento y potencialmente datos inferibles, pero no lo declara.  
**Por qué importa en producción:** aunque no haya backend, el tratamiento local también debe ser explicado.  
**Evidencia (archivo:línea o búsqueda):** ausencia de privacy docs.  
**Solución (con código completo):** dejar explícito que:

- los datos se almacenan localmente en SQLite del dispositivo,
- no se comparten con terceros por defecto,
- si luego se agrega analytics/crash reporting, será anónimo y configurable.

**Verificación:** revisar Privacy Policy y onboarding/about screen.

### 3.6.1 [ALTO] Falta disclaimer de salud

**Severidad:** Alto  
**Qué pasa hoy:** la app no aclara que no da consejo médico.  
**Por qué importa en producción:** reduce riesgo legal y expectativas erróneas.  
**Evidencia (archivo:línea o búsqueda):** no existe texto en app ni docs legales.  
**Solución (con código completo):** incluir en Terms/Privacy/About:

> Heavy es una herramienta de registro y organización de entrenamientos. No ofrece consejo médico, fisioterapéutico ni nutricional. Ante dolor, lesión o dudas de salud, consultá a un profesional.

**Verificación:** presente en Terms y pantalla About.

---

## 4. Seguridad de datos y privacidad técnica

### 4.1.1 [CRÍTICO] Los datos viven en SQLite sin cifrado

**Severidad:** Crítico  
**Qué pasa hoy:** la app usa `expo-sqlite` estándar, sin cifrado en reposo.  
**Por qué importa en producción:** si el dispositivo está comprometido o se extraen backups, los datos son legibles.  
**Evidencia (archivo:línea o búsqueda):** `app/_layout.tsx:41`, `src/db/*`.  
**Solución (con código completo):** como mínimo, **declararlo** en Privacy Policy. Si necesitás cifrado real, evaluar build nativo con SQLCipher o arquitectura con encrypted file export/import. No alcanza con “lo vemos después”.  
**Verificación:** privacy policy publicada y consistente con la implementación real.

### 4.2.1 [ALTO] No hay política de backup iCloud/Google Backup

**Severidad:** Alto  
**Qué pasa hoy:** no está documentado si la DB local entra en backups del sistema.  
**Por qué importa en producción:** impacta privacidad y continuidad de datos.  
**Evidencia (archivo:línea o búsqueda):** no hay configuración ni docs al respecto.  
**Solución (con código completo):** decidir una de dos:

1. **Permitir backup del sistema** y declararlo.
2. **Deshabilitarlo** si la política del producto requiere que los datos no salgan del dispositivo.

Recomendación inicial para Heavy: **permitir backup y declararlo**, porque el mayor riesgo de UX hoy es perder todo al cambiar de teléfono.

**Verificación:** decisión documentada en Privacy Policy.

### 4.3.1 [CRÍTICO] Validación de inputs incompleta en repositorio

**Severidad:** Crítico  
**Qué pasa hoy:** `normalizeRoutineInput` valida nombre vacío y rutina sin ejercicios, pero `normalizeExerciseInput` no rechaza nombre vacío; `validateSetMetrics` no bloquea negativos ni rangos absurdos.  
**Por qué importa en producción:** terminás guardando datos inconsistentes o dependiendo de que la UI siempre valide bien. Eso NO es producción.  
**Evidencia (archivo:línea o búsqueda):** `src/db/gymRepository.ts:281-295`, `359-371`, `557-585`.  
**Solución (con código completo):** endurecer:

```ts
const normalizeExerciseInput = (input: SaveExerciseInput): {
  name: string;
  notes: string | null;
  muscleGroup: string | null;
} => {
  const normalizedName = input.name.trim();
  const normalizedNotes = input.notes?.trim();
  const normalizedMuscleGroup = input.muscleGroup?.trim();

  if (normalizedName.length === 0) {
    throw new Error('El nombre del ejercicio es obligatorio.');
  }

  return {
    name: normalizedName,
    notes: normalizedNotes != null && normalizedNotes.length > 0 ? normalizedNotes : null,
    muscleGroup: normalizedMuscleGroup != null && normalizedMuscleGroup.length > 0 ? normalizedMuscleGroup : null
  };
};

const validateSetMetrics = (weight: number | null, reps: number | null, rir: number | null): void => {
  if (weight != null && (!Number.isFinite(weight) || weight < 0 || weight > 1000)) {
    throw new Error('El peso debe ser un número entre 0 y 1000.');
  }

  if (reps != null && (!Number.isInteger(reps) || reps < 0 || reps > 1000)) {
    throw new Error('Las repeticiones deben ser un entero entre 0 y 1000.');
  }

  if (rir != null && (!Number.isFinite(rir) || rir < 0 || rir > 10)) {
    throw new Error('El RIR debe ser un número entre 0 y 10.');
  }
};
```

**Verificación:** tests del repositorio con inputs vacíos, negativos y extremos.

### 4.4.1 [MEDIO] SQL injection mayormente controlado, con una excepción frágil

**Severidad:** Medio  
**Qué pasa hoy:** casi todo el SQL usa parámetros `?`, lo cual está bien. Pero `countFromTable` interpola el nombre de tabla.  
**Por qué importa en producción:** hoy el riesgo es bajo porque se usa internamente con literales conocidas, pero es una trampa para mantenimiento futuro.  
**Evidencia (archivo:línea o búsqueda):** `src/db/gymRepository.ts:253-255`.  
**Solución (con código completo):** cerrar el universo:

```ts
type CountableTable = 'exercises' | 'routines';

const countFromTable = async (db: SQLiteDatabase, tableName: CountableTable): Promise<number> => {
  const row = await db.getFirstAsync<CountRow>(`SELECT COUNT(*) AS count FROM ${tableName};`);
  return row?.count ?? 0;
};
```

**Verificación:** TypeScript no debe permitir otros nombres de tabla.

### 4.5.1 [BAJO] No hay fuga de PII en logs porque no hay logs, pero falta política de logging

**Severidad:** Bajo  
**Qué pasa hoy:** en `app/` y `src/` no aparecen `console.log/warn/error`.  
**Por qué importa en producción:** es bueno hoy, pero en cuanto se agregue observabilidad hay que evitar serializar payloads completos de usuario.  
**Evidencia (archivo:línea o búsqueda):** búsqueda en `app` y `src` sin resultados.  
**Solución (con código completo):** usar el `logger.ts` del apéndice y regla: nunca loguear notas del usuario ni dumps completos de tablas.  
**Verificación:** code review + lint rule opcional `no-console`.

---

## 5. Persistencia, migraciones y consistencia de datos

### 5.1.1 [CRÍTICO] Migraciones demasiado livianas para producción real

**Severidad:** Crítico  
**Qué pasa hoy:** `src/db/migrations.ts` crea schema inicial, agrega columnas y un índice, y luego fija `PRAGMA user_version = 1`. No hay plan de rollback ni recuperación explícita si se cae a mitad del proceso.  
**Por qué importa en producción:** en una app local-first, una migración rota equivale a usuarios que no pueden abrir o usar su historial.  
**Evidencia (archivo:línea o búsqueda):** `src/db/migrations.ts:5-67`.  
**Solución (con código completo):** migrar dentro de transacción y versionar pasos.

```ts
export const initDatabase = async (db: SQLiteDatabase): Promise<void> => {
  const currentVersionRow = await db.getFirstAsync<UserVersionRow>('PRAGMA user_version;');
  const currentVersion = currentVersionRow?.user_version ?? 0;

  await db.withTransactionAsync(async () => {
    if (currentVersion === 0) {
      await db.execAsync(schemaSql);
      await db.execAsync('PRAGMA user_version = 1;');
    }

    if (currentVersion < 2) {
      await ensureExercisesMuscleGroup(db);
      await ensureAppSettingsTable(db);
      await ensureWorkoutSessionRoutineSnapshot(db);
      await ensureIndexes(db);
      await db.execAsync('PRAGMA user_version = 2;');
    }
  });
};
```

**Verificación:** tests que suban de v0→v2, v1→v2 y rerun idempotente.

### 5.2.1 [CRÍTICO] Schema con constraints e índices faltantes

**Severidad:** Crítico  
**Qué pasa hoy:** faltan varios `CHECK` e índices importantes.  
**Por qué importa en producción:** el schema no protege suficientemente la integridad si en algún flujo falla la validación de UI.  
**Evidencia (archivo:línea o búsqueda):** `src/db/schema.ts:5-84`.  
**Solución (con código completo):** objetivo mínimo para próxima versión de schema:

```sql
CREATE TABLE IF NOT EXISTS routine_exercises (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  routine_id INTEGER NOT NULL,
  exercise_id INTEGER NOT NULL,
  position INTEGER NOT NULL CHECK(position >= 0),
  created_at TEXT NOT NULL,
  FOREIGN KEY (routine_id) REFERENCES routines(id) ON DELETE CASCADE,
  FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE RESTRICT,
  UNIQUE (routine_id, position)
);

CREATE TABLE IF NOT EXISTS session_exercises (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL,
  exercise_id INTEGER,
  exercise_name_snapshot TEXT NOT NULL,
  position INTEGER NOT NULL CHECK(position >= 0),
  created_at TEXT NOT NULL,
  FOREIGN KEY (session_id) REFERENCES workout_sessions(id) ON DELETE CASCADE,
  FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE SET NULL,
  UNIQUE (session_id, position)
);

CREATE TABLE IF NOT EXISTS sets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_exercise_id INTEGER NOT NULL,
  set_index INTEGER NOT NULL CHECK(set_index > 0),
  weight REAL CHECK(weight IS NULL OR weight >= 0),
  reps INTEGER CHECK(reps IS NULL OR reps >= 0),
  rir REAL CHECK(rir IS NULL OR rir >= 0),
  completed_at TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (session_exercise_id) REFERENCES session_exercises(id) ON DELETE CASCADE,
  UNIQUE (session_exercise_id, set_index)
);

CREATE INDEX IF NOT EXISTS idx_workout_sessions_started_at ON workout_sessions(started_at);
CREATE INDEX IF NOT EXISTS idx_routine_exercises_exercise_id ON routine_exercises(exercise_id);
CREATE INDEX IF NOT EXISTS idx_sets_completed_at ON sets(completed_at);
```

**Verificación:** migración incremental que preserve datos existentes + tests de constraint violation.

### 5.3.1 [MEDIO] Las operaciones críticas sí usan transacción, pero con implementación manual

**Severidad:** Medio  
**Qué pasa hoy:** `saveRoutine`, `startWorkoutSession`, `addSetToSessionExercise`, `updateSet`, `deleteSet`, `finishWorkoutSession` usan `runExclusiveTransaction`.  
**Por qué importa en producción:** está bien conceptualmente, pero conviene usar el helper oficial cuando sea viable para reducir manejo manual de `BEGIN/COMMIT/ROLLBACK`.  
**Evidencia (archivo:línea o búsqueda):** `src/db/gymRepository.ts:241-251`, `592-640`, `854-1068`.  
**Solución (con código completo):** migrar gradualmente a `db.withTransactionAsync` y dejar wrapper de dominio solo si necesitás exclusividad.  
**Verificación:** tests concurrentes básicos de creación/finalización.

### 5.4.1 [BLOQUEANTE] No existe estrategia de backup/export/import

**Severidad:** Bloqueante  
**Qué pasa hoy:** el roadmap lo lista como backlog.  
**Por qué importa en producción:** un usuario real cambia de teléfono, reinstala o pierde el dispositivo. Si no puede exportar nada, Heavy le destruye el valor acumulado.  
**Evidencia (archivo:línea o búsqueda):** `constitution/roadmap.md:30-35`.  
**Solución (con código completo):** para el primer release público, al menos exportación manual a JSON:

- botón “Exportar datos” en About/Settings,
- serializar `exercises`, `routines`, `routine_exercises`, `workout_sessions`, `session_exercises`, `sets`, `app_settings`,
- guardar con `expo-file-system` y compartir con `expo-sharing`.

**Verificación:** crear datos, exportar, abrir JSON y verificar consistencia.

### 5.5.1 [ALTO] No hay limpieza de sesiones activas zombis

**Severidad:** Alto  
**Qué pasa hoy:** si la app se cierra a mitad de sesión, la sesión queda `active` indefinidamente.  
**Por qué importa en producción:** puede ser correcto funcionalmente, pero hay que explicarlo y controlar reanudación.  
**Evidencia (archivo:línea o búsqueda):** `getActiveWorkoutSession`, `startWorkoutSession` en `src/db/gymRepository.ts`.  
**Solución (con código completo):** política recomendada:

- mantener la sesión activa para reanudar,
- si supera N días, ofrecer “reanudar” o “cerrar sin registrar más cambios”,
- al abrir `Train`, detectar antigüedad y mostrar copy claro.

**Verificación:** crear sesión, cerrar app, reabrir, comprobar reanudación y mensaje.

---

## 6. Manejo de errores y experiencia ante fallos

### 6.1.1 [BLOQUEANTE] Falta ErrorBoundary global

**Severidad:** Bloqueante  
**Qué pasa hoy:** `app/_layout.tsx` monta `SQLiteProvider` y `ThemeProvider`, pero no hay `ErrorBoundary`, `GestureHandlerRootView` ni `StatusBar`.  
**Por qué importa en producción:** cualquier error de render rompe la app sin UX de recovery.  
**Evidencia (archivo:línea o búsqueda):** `app/_layout.tsx:1-47`.  
**Solución (con código completo):** usar el componente del apéndice `15.4` y cablearlo así:

```tsx
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';

import { AppErrorBoundary } from '@/src/components/ErrorBoundary';

export default function RootLayout(): React.JSX.Element {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SQLiteProvider databaseName="heavy.db" onInit={initDatabase}>
        <ThemeProvider>
          <AppErrorBoundary>
            <StatusBar style="auto" />
            <RootNavigator />
          </AppErrorBoundary>
        </ThemeProvider>
      </SQLiteProvider>
    </GestureHandlerRootView>
  );
}
```

**Verificación:** forzar un error en una pantalla y validar que aparece UI de recovery en español.

### 6.2.1 [BLOQUEANTE] `src/utils/userError.ts` es insuficiente

**Severidad:** Bloqueante  
**Qué pasa hoy:** devuelve `error.message` si existe.  
**Por qué importa en producción:** un error de SQLite puede quedar crudo en inglés o técnico para el usuario.  
**Evidencia (archivo:línea o búsqueda):** `src/utils/userError.ts:1-10`.  
**Solución (con código completo):** reemplazar por la versión del apéndice `15.5`.  
**Verificación:** simular `UNIQUE constraint failed`, `FOREIGN KEY constraint failed`, `NOT NULL constraint failed` y errores de sesión finalizada.

### 6.3.1 [BAJO] No hay `console.*` en código propio, pero sí falta logger central

**Severidad:** Bajo  
**Qué pasa hoy:** búsqueda en `app/` y `src/` sin resultados.  
**Por qué importa en producción:** cuando agregues Sentry/analytics necesitás un lugar único para emitir breadcrumbs y logs de desarrollo.  
**Evidencia (archivo:línea o búsqueda):** búsquedas sin match.  
**Solución (con código completo):** usar `src/utils/logger.ts` del apéndice `15.6`.  
**Verificación:** `logger.debug` no debe emitir en producción.

### 6.4.1 [ALTO] Hay mensajes técnicamente correctos pero poco humanos

**Severidad:** Alto  
**Qué pasa hoy:** por ejemplo `El identificador de sesión no es válido.`  
**Por qué importa en producción:** el usuario no piensa en “identificadores”; piensa en “no pude abrir la sesión”.  
**Evidencia (archivo:línea o búsqueda):** `app/train/session/[sessionId].tsx:68-72`.  
**Solución (con código completo):** reescribir:

- **antes:** `El identificador de sesión no es válido.`
- **después:** `No pudimos abrir esta sesión. Volvé a Entrenar e intentá reanudarla desde allí.`

También revisar copy técnica similar en otros formularios.  
**Verificación:** recorrido manual de errores con QA de copy.

### 6.5.1 [MEDIO] Falta estrategia de errores de disco/SQLite

**Severidad:** Medio  
**Qué pasa hoy:** el fallback genérico existe, pero no distingue falta de espacio, corrupción o base bloqueada.  
**Por qué importa en producción:** sin un mensaje útil, soporte no sabe guiar al usuario.  
**Evidencia (archivo:línea o búsqueda):** uso extendido de `toUserMessage(error, fallback)`.  
**Solución (con código completo):** mapear:

- `database is locked` → “La app no pudo acceder a tus datos en este momento. Cerrala por completo y volvé a abrirla.”
- `disk I/O error` / `database or disk is full` → “Tu dispositivo no tiene espacio suficiente para guardar cambios.”
- `malformed` / `corrupt` → “Detectamos un problema en los datos guardados. No sigas registrando cambios hasta exportar o revisar el dispositivo.”

**Verificación:** tests unitarios de mapping.

---

## 7. UX, copy y accesibilidad para usuarios reales

### 7.1 Estado por pantalla

| Pantalla | Empty | Loading | Error | Success/Data | Veredicto |
|---|---|---|---|---|---|
| Home `app/(tabs)/index.tsx` | Sí | Sí | Sí | Sí | Bien |
| Exercises tab `app/(tabs)/exercises/index.tsx` | Sí | Sí | Sí | Sí | Bien |
| Exercise browser `app/exercises/browser.tsx` | Sí | Sí | Sí | Sí | Bien |
| Exercise form `app/exercises/[exerciseId].tsx` | Parcial | Sí | Sí | Sí | Falta mejor recovery de save |
| Routines tab `app/(tabs)/routines.tsx` | Sí | Sí | Sí | Sí | Bien |
| Routine form `app/routines/[routineId].tsx` | Parcial | Sí | Sí | Sí | Falta keyboard UX y confirmaciones |
| Train tab `app/(tabs)/train.tsx` | Sí | Sí | Sí | Sí | Bien |
| Session detail `app/train/session/[sessionId].tsx` | Parcial | Sí | Sí | Sí | Falta confirmación destructiva |
| History tab `app/(tabs)/history/index.tsx` | Sí | Sí | Sí | Sí | Bien funcionalmente, pesada |
| History route `app/history/[sessionId].tsx` | No aplica | No aplica | Parcial | Redirect | No es vista real |

### 7.1.1 [CRÍTICO] `app/history/[sessionId].tsx` no es detalle de sesión dedicado

**Severidad:** Crítico  
**Qué pasa hoy:** la ruta existe solo como redirect al tab con query params.  
**Por qué importa en producción:** el spec lo documenta como entrada al detalle, pero no hay pantalla profunda real. Eso es aceptable si se documenta, no si se vende como detalle independiente implementado.  
**Evidencia (archivo:línea o búsqueda):** `app/history/[sessionId].tsx:1-13`, `features/006-historial-sesiones/spec.md:15-18`.  
**Solución (con código completo):** decidir una:

1. **Corregir spec** para decir que la ruta es un redirect interno.
2. **Crear pantalla real** de detalle de sesión si querés deep link estable.

**Verificación:** documentación consistente con código final.

### 7.2.1 [ALTO] Falta centralización de copy visible

**Severidad:** Alto  
**Qué pasa hoy:** la app está bastante bien en español, pero los textos viven dispersos por pantallas.  
**Por qué importa en producción:** cuando tengas que unificar tono o eliminar lenguaje técnico, vas a perseguir strings sueltas.  
**Evidencia (archivo:línea o búsqueda):** strings inline en `app/(tabs)/*`, `app/exercises/*`, `app/routines/*`, `app/train/*`.  
**Solución (con código completo):** crear `src/copy/es.ts` y mover textos de UI y errores comunes.  
**Verificación:** búsqueda de strings críticas solo en módulo de copy.

### 7.3.1 [ALTO] Accesibilidad parcial, no suficiente todavía

**Severidad:** Alto  
**Qué pasa hoy:** hay varios `accessibilityRole` y algunos `accessibilityLabel`, pero faltan `accessibilityHint`, foco consistente y revisión de `TextInput`/cards. `AppUi.tsx` no expone primitives accesibles más allá de botón básico.  
**Por qué importa en producción:** accesibilidad no es maquillaje; impacta usuarios reales y calidad de stores.  
**Evidencia (archivo:línea o búsqueda):** `src/components/AppUi.tsx:33-117`, múltiples matches en `app/*`.  
**Solución (con código completo):** mínimo:

- `PrimaryButton` debe aceptar `accessibilityLabel` además de `Hint`.
- chips y botones de orden en rutinas deben tener labels más descriptivos.
- modal del historial debe marcar título y acción de cierre con mejor hint.

**Verificación:** VoiceOver/TalkBack manual en flujos principales.

### 7.4.1 [CRÍTICO] Inputs numéricos mejorables para uso real

**Severidad:** Crítico  
**Qué pasa hoy:** `MetricInput` usa `keyboardType="decimal-pad"` para **peso, reps y RIR**. `reps` debería ser entero; no hay `returnKeyType`; no hay límites visibles; no hay helper de formato local.  
**Por qué importa en producción:** es un flujo central de entrenamiento. Si acá molestás, la app fracasa en el gimnasio.  
**Evidencia (archivo:línea o búsqueda):** `app/train/session/[sessionId].tsx:367-389`.  
**Solución (con código completo):**

```tsx
<TextInput
  accessibilityLabel={label}
  keyboardType={label === 'Reps' ? 'number-pad' : 'decimal-pad'}
  returnKeyType="done"
  inputMode={label === 'Reps' ? 'numeric' : 'decimal'}
  value={value}
  placeholder={placeholder}
  placeholderTextColor={theme.colors.textMuted}
  onChangeText={onChangeText}
/>
```

Y helper visible: “Podés escribir decimales con coma o punto”.  
**Verificación:** probar `12,5`, `12.5`, `10`, vacío, negativo, texto inválido.

### 7.5.1 [ALTO] No hay `KeyboardAvoidingView` ni estrategia de teclado

**Severidad:** Alto  
**Qué pasa hoy:** formularios y sesión activa usan `ScrollView`, pero no `KeyboardAvoidingView` ni dismiss on tap global.  
**Por qué importa en producción:** en móvil real el teclado tapa inputs y botones de guardado.  
**Evidencia (archivo:línea o búsqueda):** `app/exercises/[exerciseId].tsx`, `app/routines/[routineId].tsx`, `app/train/session/[sessionId].tsx`; búsqueda sin `KeyboardAvoidingView`.  
**Solución (con código completo):** envolver formularios con `KeyboardAvoidingView` + `TouchableWithoutFeedback` o componente shared de screen con teclado.  
**Verificación:** probar en iPhone pequeño y Android con teclado abierto.

### 7.6.1 [CRÍTICO] Faltan confirmaciones destructivas

**Severidad:** Crítico  
**Qué pasa hoy:** borrar serie y finalizar sesión se ejecuta directo.  
**Por qué importa en producción:** un tap equivocado en medio del entrenamiento destruye datos.  
**Evidencia (archivo:línea o búsqueda):** `app/train/session/[sessionId].tsx:178-195`, `294-328`, `347-352`.  
**Solución (con código completo):** antes de borrar/finalizar, mostrar confirmación modal o `Alert.alert` con copy final de usuario.  
**Verificación:** el usuario debe confirmar explícitamente ambas acciones.

### 7.7.1 [BAJO] No hay interacciones hover-only

**Severidad:** Bajo  
**Qué pasa hoy:** las acciones principales son táctiles/pressables.  
**Por qué importa en producción:** cumple bien con mobile-first.  
**Evidencia (archivo:línea o búsqueda):** pantallas usan `Pressable`, no hay dependencia de hover.  
**Solución (con código completo):** mantener esta regla.  
**Verificación:** no aplica.

### 7.8.1 [CRÍTICO] Tema persistido no respeta el sistema cuando no hay preferencia guardada

**Severidad:** Crítico  
**Qué pasa hoy:** `src/theme.tsx` resuelve `const mode = persistedMode ?? 'light';`.  
**Por qué importa en producción:** contradice la constitución del producto, que dice que si no hay preferencia guardada se debe heredar el tema del sistema.  
**Evidencia (archivo:línea o búsqueda):** `src/theme.tsx:117`.  
**Solución (con código completo):**

```ts
import { useColorScheme } from 'react-native';

const systemColorScheme = useColorScheme();
const mode: AppThemeMode = persistedMode ?? (systemColorScheme === 'dark' ? 'dark' : 'light');
```

**Verificación:** borrar preferencia local, cambiar tema del sistema y reabrir la app.

### 7.9.1 [MEDIO] Jerarquía tipográfica aceptable pero ajustada para contexto de gym

**Severidad:** Medio  
**Qué pasa hoy:** muchos textos están entre 13 y 15 px.  
**Por qué importa en producción:** con fatiga, brillo bajo y uso rápido, los números del entrenamiento deberían priorizarse todavía más.  
**Evidencia (archivo:línea o búsqueda):** `AppUi.tsx`, `train/session`, `history/index`.  
**Solución (con código completo):** subir targets centrales de sesión a 16/17 para inputs y 15/16 para previews de sets.  
**Verificación:** test manual en móvil a un brazo de distancia.

---

## 8. Performance y estabilidad en runtime

### 8.1.1 [ALTO] Historial usa `ScrollView` y render pesado

**Severidad:** Alto  
**Qué pasa hoy:** `app/(tabs)/history/index.tsx` es una pantalla grande con `ScrollView`, modal, calendario y detalle de sesiones.  
**Por qué importa en producción:** con suficiente historial va a rerenderizar demasiado y degradar memoria/fluidez.  
**Evidencia (archivo:línea o búsqueda):** `app/(tabs)/history/index.tsx:1-727`, `ScrollView` importado en línea 3.  
**Solución (con código completo):** mantener el calendario fuera de lista y mover el detalle del día a `FlatList`/subcomponent memoizado.  
**Verificación:** seed de 200+ sesiones y prueba de scroll.

### 8.2.1 [MEDIO] Falta memoización fina en filas de sets

**Severidad:** Medio  
**Qué pasa hoy:** cada cambio en `draftsBySetId` puede rerenderizar toda la sesión.  
**Por qué importa en producción:** durante entrenamiento, la latencia percibida importa mucho.  
**Evidencia (archivo:línea o búsqueda):** `app/train/session/[sessionId].tsx:237-344`.  
**Solución (con código completo):** extraer `SetEditorRow` y `SessionExerciseCard` con `React.memo`.  
**Verificación:** React DevTools profiler o prueba manual con sesiones largas.

### 8.3.1 [MEDIO] No se observan N+1 graves en dashboard, pero sí queries repetibles

**Severidad:** Medio  
**Qué pasa hoy:** `getDashboardSummary` corre varias queries en paralelo; está bien para el tamaño actual. `History` sí dispara `getWorkoutSessionById` por cada sesión del día al abrir modal.  
**Por qué importa en producción:** a más historial por día, más latencia de apertura.  
**Evidencia (archivo:línea o búsqueda):** `gymRepository.ts:374-410`, `history/index.tsx:164-166`.  
**Solución (con código completo):** optimizar más adelante con un método de repositorio `listWorkoutSessionsByIds(ids)` o `listWorkoutSessionsByDate(dateKey)`.  
**Verificación:** medir tiempos de apertura del modal con 10+ sesiones en un mismo día.

### 8.4.1 [MEDIO] Hidratación del tema puede re-renderizar y hoy no usa sistema

**Severidad:** Medio  
**Qué pasa hoy:** el provider espera a SQLite y luego renderiza. Funciona, pero puede mejorarse con tema del sistema inmediato.  
**Por qué importa en producción:** mejor primera impresión visual.  
**Evidencia (archivo:línea o búsqueda):** `src/theme.tsx:92-140`.  
**Solución (con código completo):** iniciar desde `useColorScheme()` y luego sobreescribir con preferencia persistida si existe.  
**Verificación:** boot sin flash de tema incorrecto.

### 8.5.1 [MEDIO] Web no está endurecida como producto real

**Severidad:** Medio  
**Qué pasa hoy:** `platforms` incluye web, pero no hay estrategia de bundle, PWA, SEO ni validación de soporte real.  
**Por qué importa en producción:** no prometas “web” al usuario si no la vas a cuidar.  
**Evidencia (archivo:línea o búsqueda):** `app.json:8-18`.  
**Solución (con código completo):** decidir una:

1. soportar web de verdad y sumar QA/web build pipeline,
2. o sacar web de la primera etapa pública.

**Verificación:** decisión explícita en roadmap de release.

### 8.6.1 [BAJO] No se ven listeners huérfanos ni `setState` claramente peligrosos

**Severidad:** Bajo  
**Qué pasa hoy:** no aparecen subscriptions complejas; en theme hay un guard `cancelled`.  
**Por qué importa en producción:** buen punto de partida.  
**Evidencia (archivo:línea o búsqueda):** `src/theme.tsx:92-115`.  
**Solución (con código completo):** mantener patrón similar en futuras cargas async.  
**Verificación:** no aplica.

---

## 9. Testing y verificación

### 9.1.1 [BLOQUEANTE] No existe suite de tests

**Severidad:** Bloqueante  
**Qué pasa hoy:** solo existe `npm run typecheck`.  
**Por qué importa en producción:** en una app local-first, migraciones y persistencia sin tests son una bomba de tiempo.  
**Evidencia (archivo:línea o búsqueda):** `package.json:6-12`.  
**Solución (con código completo):** agregar `jest-expo`, `@testing-library/react-native`, `@testing-library/jest-native`, configuración del apéndice `15.8`.  
**Verificación:** `npm run test` y `npm run test:ci`.

### 9.2.1 [CRÍTICO] Faltan tests de migraciones

**Severidad:** Crítico  
**Qué pasa hoy:** no hay garantía de upgrade seguro de base.  
**Por qué importa en producción:** cualquier release puede romper datos existentes.  
**Evidencia (archivo:línea o búsqueda):** ausencia de tests.  
**Solución (con código completo):** tests que cubran:

- init desde cero,
- rerun idempotente,
- upgrade desde user_version anterior,
- preservación de datos.  
**Verificación:** suite dedicada de `migrations.test.ts`.

### 9.3.1 [CRÍTICO] Faltan tests del repositorio

**Severidad:** Crítico  
**Qué pasa hoy:** `gymRepository.ts` concentra lógica crítica sin cobertura.  
**Por qué importa en producción:** ahí vive el corazón del producto.  
**Evidencia (archivo:línea o búsqueda):** `src/db/gymRepository.ts:1-1092`.  
**Solución (con código completo):** cubrir mínimo:

- `saveExercise` / `getExerciseById`
- `saveRoutine` / `getRoutineById`
- `startWorkoutSession`
- `addSetToSessionExercise`
- `updateSet`
- `deleteSet`
- `finishWorkoutSession`
- `listCompletedSessions`

**Verificación:** tests verdes en CI.

### 9.4.1 [ALTO] Falta smoke E2E del flujo principal

**Severidad:** Alto  
**Qué pasa hoy:** no hay Detox ni Maestro.  
**Por qué importa en producción:** el flujo central debe poder verificarse de punta a punta antes de cada release.  
**Evidencia (archivo:línea o búsqueda):** ausencia de tooling E2E.  
**Solución (con código completo):** primer smoke con Maestro:

1. crear ejercicio,
2. crear rutina,
3. iniciar sesión,
4. registrar serie,
5. finalizar sesión,
6. verla en historial.

**Verificación:** corrida en preview build interna.

### 9.5.1 [MEDIO] Falta política de cobertura mínima

**Severidad:** Medio  
**Qué pasa hoy:** no existe threshold.  
**Por qué importa en producción:** sin umbral, coverage deja de servir como gate.  
**Evidencia (archivo:línea o búsqueda):** no hay Jest config.  
**Solución (con código completo):** mínimo inicial:

- global 70%,
- `src/db/*` 85%,
- `src/utils/userError.ts` 100%.  
**Verificación:** thresholds en `jest.config.js`.

---

## 10. CI/CD y release

### 10.1.1 [BLOQUEANTE] No existe workflow de CI

**Severidad:** Bloqueante  
**Qué pasa hoy:** no existe `.github/workflows/ci.yml`.  
**Por qué importa en producción:** no hay gate automático antes de merge/release.  
**Evidencia (archivo:línea o búsqueda):** `.github/` ausente.  
**Solución (con código completo):** usar el workflow del apéndice `15.7`.  
**Verificación:** PR con checks obligatorios verdes.

### 10.2.1 [ALTO] Versionado todavía en `0.1.0`

**Severidad:** Alto  
**Qué pasa hoy:** `package.json` y `app.json` siguen en `0.1.0`.  
**Por qué importa en producción:** para app pública necesitás SemVer claro y autoincremento mobile.  
**Evidencia (archivo:línea o búsqueda):** `package.json:3`, `app.json:5`.  
**Solución (con código completo):** arrancar en `1.0.0` si el alcance es público inicial, con `autoIncrement` en EAS production.  
**Verificación:** builds consecutivos deben subir `versionCode/buildNumber`.

### 10.3.1 [CRÍTICO] Falta estrategia de OTA con `expo-updates`

**Severidad:** Crítico  
**Qué pasa hoy:** no hay configuración operativa de canales ni rollback.  
**Por qué importa en producción:** OTA sin estrategia puede romper usuarios silenciosamente.  
**Evidencia (archivo:línea o búsqueda):** `app.json` sin `updates.url`; `eas.json` ausente.  
**Solución (con código completo):**

- `development` → channel `development`
- `preview` → channel `preview`
- `production` → channel `production`
- `runtimeVersion.policy = appVersion`

**Verificación:** publish a `preview`, validar en build preview, recién después publicar a `production`.

### 10.4.1 [ALTO] Falta manejo formal de secretos

**Severidad:** Alto  
**Qué pasa hoy:** no hay política ni placeholders de secrets.  
**Por qué importa en producción:** cuando sumes DSNs/keys, podés terminar filtrándolos.  
**Evidencia (archivo:línea o búsqueda):** `.env*` ausente, EAS no configurado.  
**Solución (con código completo):**

```sh
npx eas secret:create --scope project --name SENTRY_AUTH_TOKEN --value "..."
```

**Verificación:** build EAS lee secrets sin commitearlos.

### 10.5.1 [ALTO] Falta checklist de submit

**Severidad:** Alto  
**Qué pasa hoy:** no hay procedimiento paso a paso a TestFlight / Play Internal Testing.  
**Por qué importa en producción:** dispara errores operativos tontos.  
**Evidencia (archivo:línea o búsqueda):** docs ausentes.  
**Solución (con código completo):** checklist mínimo:

1. `npm run prepare:release`
2. `npx eas build --platform ios --profile preview`
3. `npx eas build --platform android --profile preview`
4. QA interna
5. `npx eas build --platform all --profile production`
6. `npx eas submit --platform ios --profile production`
7. `npx eas submit --platform android --profile production`

**Verificación:** primera release interna exitosa en ambas stores.

---

## 11. Observabilidad post-lanzamiento

### 11.1.1 [CRÍTICO] Falta crash reporting

**Severidad:** Crítico  
**Qué pasa hoy:** no hay Sentry ni equivalente.  
**Por qué importa en producción:** si algo explota en un dispositivo real, hoy no te enterás.  
**Evidencia (archivo:línea o búsqueda):** dependencias y código actuales.  
**Solución (con código completo):** integrar Sentry en Expo con init en root y error boundary reportando.  
**Verificación:** evento de prueba visible en proyecto Sentry.

### 11.2.1 [MEDIO] Falta analytics mínima y respetuosa del modelo local-first

**Severidad:** Medio  
**Qué pasa hoy:** no hay medición de activación ni uso.  
**Por qué importa en producción:** sin métricas, no sabés si los usuarios completan el flujo base.  
**Evidencia (archivo:línea o búsqueda):** sin analytics.  
**Solución (con código completo):** PostHog o similar, con eventos anónimos:

- `exercise_created`
- `routine_created`
- `workout_started`
- `workout_completed`
- `history_opened`

Recomendación: opt-out disponible desde About/Settings.  
**Verificación:** eventos visibles en entorno preview.

### 11.3.1 [ALTO] Falta canal de soporte y feedback

**Severidad:** Alto  
**Qué pasa hoy:** no hay mailto ni formulario de contacto.  
**Por qué importa en producción:** cuando falle algo, el usuario no tiene adónde ir.  
**Evidencia (archivo:línea o búsqueda):** no existe About/support screen.  
**Solución (con código completo):** botón `mailto:soporte@heavy.app?subject=Soporte%20Heavy`.  
**Verificación:** link abre cliente de correo correctamente.

### 11.4.1 [MEDIO] Faltan métricas locales de salud

**Severidad:** Medio  
**Qué pasa hoy:** no se mide tiempo de boot ni duración de queries críticas.  
**Por qué importa en producción:** ayuda a detectar degradación sin invadir privacidad.  
**Evidencia (archivo:línea o búsqueda):** no existe instrumentación.  
**Solución (con código completo):** loggear internamente y enviar agregado/anonimizado solo si el usuario acepta analytics.  
**Verificación:** dashboard interno con métricas básicas.

---

## 12. Internacionalización y formato

### 12.1.1 [ALTO] La app puede salir solo en español, pero igual debe centralizar copy

**Severidad:** Alto  
**Qué pasa hoy:** todo está inline.  
**Por qué importa en producción:** aunque Heavy apunte solo a hispanohablantes, la gobernanza del copy sigue importando.  
**Evidencia (archivo:línea o búsqueda):** strings embebidos en muchas pantallas.  
**Solución (con código completo):** crear `src/copy/es.ts`; no hace falta internacionalizar todavía si el mercado inicial es España/LatAm hispanohablante.  
**Verificación:** búsqueda de strings claves solo en el módulo de copy.

### 12.2.1 [MEDIO] Formatos apuntan a España, pero no está declarado como política

**Severidad:** Medio  
**Qué pasa hoy:** `Intl.DateTimeFormat('es-ES')` y `spainHolidays.ts` apuntan a España.  
**Por qué importa en producción:** perfecto si ese es el mercado inicial, pero hay que decirlo.  
**Evidencia (archivo:línea o búsqueda):** `src/utils/date.ts:61-69`, `src/utils/spainHolidays.ts`.  
**Solución (con código completo):** documentar explícitamente: “mercado inicial: España; fechas y festivos en formato `es-ES`”.  
**Verificación:** README/product docs alineadas.

---

## 13. Coherencia con la constitución y el spec

### 13.1.1 [CRÍTICO] Discrepancias entre spec y código real

**Severidad:** Crítico  
**Qué pasa hoy:**

- `tech-stack.md` dice que `eas.json` existe, pero no existe.
- `tech-stack.md` menciona `getUserErrorMessage`, el código usa `toUserMessage`.
- `roadmap.md` lista `app/(tabs)/routines/index.tsx` y `app/(tabs)/train/index.tsx`, pero el código tiene `app/(tabs)/routines.tsx` y `app/(tabs)/train.tsx`.

**Por qué importa en producción:** el spec deja de servir como fuente de verdad.  
**Evidencia (archivo:línea o búsqueda):** `constitution/tech-stack.md`, `constitution/roadmap.md`, árbol real del repo.  
**Solución (con código completo):** corregir la documentación para que describa el código real o refactorizar las rutas al formato documentado. Mi recomendación: **corregir la documentación**, porque el routing actual funciona con Expo Router.  
**Verificación:** README/specs sin referencias a paths inexistentes.

### 13.2.1 [MEDIO] La ruta `/history/[sessionId]` es redirect-only

**Severidad:** Medio (corregido desde Bloqueante en una iteración previa — releyendo `features/006-historial-sesiones/spec.md` líneas 16 y 35, el spec ya dice explícitamente que la ruta redirige al calendario; no hay discrepancia con la documentación, solo es un punto de decisión de producto).
**Qué pasa hoy:** `app/history/[sessionId].tsx` no renderiza un detalle propio: redirige al tab de historial con `openSessionId` y `openRequest`.
**Por qué importa en producción:** funcionalmente está cubierto por el modal del calendario, pero limita deep links externos (ej. compartir, notificaciones) que esperen una pantalla independiente.
**Evidencia (archivo:línea o búsqueda):** `app/history/[sessionId].tsx:1-13`, `features/006-historial-sesiones/spec.md:16,35`.
**Solución (con código completo):** decidir más adelante si:

1. Se mantiene la ruta como redirect (ok como está hoy).
2. Se implementa una pantalla independiente de detalle si se necesita deep linking real.

**Verificación:** decisión documentada cuando se aborde el roadmap post-MVP.

---

## 14. Plan de aplicación priorizado

### Fase 0 — Hotfix bloqueantes (✅ EJECUTADA)

> Estado: aplicada el día de la auditoría. `npm run typecheck` queda en verde.

1. **Configuración de release** — ✅
   - `babel.config.js` ya no incluye `expo-router/babel`.
   - `app.json` ahora tiene `scheme`, `ios.bundleIdentifier`, `ios.buildNumber`, `ios.supportsTablet`, `ios.infoPlist.ITSAppUsesNonExemptEncryption`, `android.package`, `android.versionCode`, `android.edgeToEdgeEnabled`, `android.predictiveBackGestureEnabled`, `web.bundler`, `runtimeVersion.policy = appVersion`, `updates.enabled = false` (a habilitar al sumar EAS project), y `extra.eas.projectId` / `extra.supportEmail` / `extra.privacyUrl` / `extra.termsUrl` con placeholders explícitos.
   - `eas.json` creado con perfiles `development` / `preview` / `production` y `submit.production` para iOS y Android.
   - `.nvmrc` y `.env.example` creados.
   - **Pendiente manual:** reemplazar `REEMPLAZAR-PROJECT-ID`, `com.heavy.app`, `REEMPLAZAR_ASC_APP_ID`, `REEMPLAZAR_TEAM_ID` por valores reales antes del primer build.

2. **Assets reales** — 🔲 Pendiente (no se pueden generar desde editor de código)
   - Crear `assets/icon.png` (1024x1024), `assets/adaptive-icon.png` (1024x1024), `assets/splash.png`, `assets/favicon.png`.
   - Después agregar las referencias `icon`, `splash`, `android.adaptiveIcon` y `web.favicon` al `app.json`.
   - Hasta que existan, Expo usa los assets por defecto y la app compila igual.

3. **ErrorBoundary + root hardening** — ✅
   - Nuevo `src/components/ErrorBoundary.tsx` con copy en español y botón Reintentar.
   - `app/_layout.tsx` ahora envuelve la app en `GestureHandlerRootView` + `AppErrorBoundary` + `SQLiteProvider` + `ThemeProvider` + `StatusBar`.

4. **Reemplazo de `userError.ts`** — ✅
   - Nuevo `src/utils/userError.ts` mapea UNIQUE / NOT NULL / FOREIGN KEY / CHECK / database locked / disk full / corrupción a copy en español.
   - Errores de negocio del repositorio (sesión activa, sesión finalizada, rutina vacía, etc.) se respetan tal cual.
   - Si no matchea, se usa el `fallbackMessage` que cada pantalla ya pasa — nunca se filtra texto técnico crudo.

5. **Logger central** — ✅
   - Nuevo `src/utils/logger.ts` silencia los logs en producción y queda listo para Sentry.

6. **Spec/documentación inconsistente** — ✅
   - `constitution/tech-stack.md`: rutas de routines y train corregidas; `getUserErrorMessage` → `toUserMessage`.
   - `constitution/roadmap.md`: rutas de routines y train corregidas.
   - Esta auditoría: ítem 13.2.1 corregido a severidad real (no era discrepancia con el spec).

### Fase 1 — Pre-release interno (20 a 32 horas)

6. **Instalar lint y tests base**  
   - Archivo: `package.json`, `.eslintrc.json`, `jest.config.js`, `jest.setup.ts`  
   - Comando: `npm install -D eslint jest jest-expo @testing-library/react-native @testing-library/jest-native`  
   - Verificación: `npm run lint && npm run test:ci`

7. **Tests de repositorio y migraciones**  
   - Archivo: `src/db/*.test.ts`  
   - Comando: `npm run test:ci`  
   - Verificación: suite verde

8. **Agregar CI**  
   - Archivo: `.github/workflows/ci.yml`  
   - Comando: push a branch  
   - Verificación: checks verdes en PR

9. **Corregir UX de teclado y confirmaciones destructivas**  
   - Archivo: `app/train/session/[sessionId].tsx`, formularios  
   - Comando: `npm run typecheck`  
   - Verificación: QA móvil manual

### Fase 2 — Beta cerrada (18 a 28 horas)

10. **Sentry + logger**  
    - Archivo: root init + `src/utils/logger.ts`  
    - Comando: `npx expo install @sentry/react-native`  
    - Verificación: evento de prueba

11. **Exportación manual de datos**  
    - Archivo: nueva feature settings/about/export  
    - Comando: `npx expo install expo-file-system expo-sharing`  
    - Verificación: JSON exportado y legible

12. **Schema hardening con migración nueva**  
    - Archivo: `src/db/schema.ts`, `src/db/migrations.ts`  
    - Comando: `npm run test:ci`  
    - Verificación: upgrade seguro de bases previas

### Fase 3 — Lanzamiento público (8 a 16 horas)

13. **Metadata stores + legal**  
    - Archivo: `PRIVACY.md`, `TERMS.md`, página pública  
    - Comando: no aplica  
    - Verificación: links activos en About y fichas de stores

14. **Release candidate real**  
    - Archivo: todo lo anterior  
    - Comando: `npm run prepare:release && npx eas build --platform all --profile production`  
    - Verificación: QA final en TestFlight/Internal Testing

### Fase 4 — Post-launch (continuo)

15. **Analytics anónimos + feedback in-app**  
    - Archivo: módulo analytics y About  
    - Comando: según proveedor  
    - Verificación: eventos y canal de soporte funcionando

16. **Performance del historial**  
    - Archivo: `app/(tabs)/history/index.tsx`  
    - Comando: profiling manual  
    - Verificación: scroll y apertura de modal fluidos con dataset grande

---

## 15. Apéndices

### 15.1 `app.json` final propuesto

```json
{
  "expo": {
    "name": "Heavy",
    "slug": "heavy",
    "version": "1.0.0",
    "orientation": "portrait",
    "userInterfaceStyle": "automatic",
    "scheme": "heavy",
    "platforms": ["ios", "android", "web"],
    "plugins": [
      "expo-router",
      "expo-sqlite",
      [
        "expo-build-properties",
        {
          "ios": { "deploymentTarget": "16.0" },
          "android": {
            "minSdkVersion": 24,
            "compileSdkVersion": 36,
            "targetSdkVersion": 36
          }
        }
      ]
    ],
    "experiments": {
      "typedRoutes": true
    },
    "icon": "./assets/icon.png",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#0D111A"
    },
    "assetBundlePatterns": ["**/*"],
    "ios": {
      "bundleIdentifier": "com.heavy.app",
      "buildNumber": "1",
      "supportsTablet": false,
      "infoPlist": {
        "ITSAppUsesNonExemptEncryption": false
      }
    },
    "android": {
      "package": "com.heavy.app",
      "versionCode": 1,
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#0D111A"
      },
      "edgeToEdgeEnabled": true,
      "predictiveBackGestureEnabled": true
    },
    "web": {
      "bundler": "metro",
      "favicon": "./assets/favicon.png"
    },
    "runtimeVersion": {
      "policy": "appVersion"
    },
    "updates": {
      "enabled": true,
      "checkAutomatically": "ON_LOAD",
      "fallbackToCacheTimeout": 0,
      "url": "https://u.expo.dev/REEMPLAZAR-PROJECT-ID"
    },
    "extra": {
      "eas": {
        "projectId": "REEMPLAZAR-PROJECT-ID"
      },
      "supportEmail": "soporte@heavy.app",
      "privacyUrl": "https://heavy.app/privacy",
      "termsUrl": "https://heavy.app/terms"
    }
  }
}
```

### 15.2 `eas.json` final propuesto

```json
{
  "cli": {
    "version": ">= 16.10.0",
    "appVersionSource": "remote"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "channel": "development"
    },
    "preview": {
      "distribution": "internal",
      "channel": "preview"
    },
    "production": {
      "autoIncrement": true,
      "channel": "production"
    }
  },
  "submit": {
    "production": {
      "ios": {
        "ascAppId": "REEMPLAZAR_ASC_APP_ID",
        "appleTeamId": "REEMPLAZAR_TEAM_ID"
      },
      "android": {
        "serviceAccountKeyPath": "./secrets/google-play-service-account.json",
        "track": "production"
      }
    }
  }
}
```

### 15.3 `babel.config.js` corregido

```js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo']
  };
};
```

### 15.4 `src/components/ErrorBoundary.tsx` completo

```tsx
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = React.PropsWithChildren;
type State = { hasError: boolean };

export class AppErrorBoundary extends React.Component<Props, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error): void {
    if (__DEV__) {
      console.error(error);
    }
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false });
  };

  public render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <View style={styles.container}>
        <Text style={styles.title}>Algo salió mal</Text>
        <Text style={styles.description}>
          Heavy no pudo mostrar esta pantalla correctamente. Probá volver a intentar.
        </Text>
        <Pressable onPress={this.handleRetry} style={styles.button} accessibilityRole="button">
          <Text style={styles.buttonText}>Reintentar</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    backgroundColor: '#0D111A',
    gap: 12
  },
  title: {
    color: '#F2F5FF',
    fontSize: 24,
    fontWeight: '800'
  },
  description: {
    color: '#AAB6D2',
    fontSize: 16,
    lineHeight: 24
  },
  button: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: '#7D96FF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16
  },
  buttonText: {
    color: '#0D111A',
    fontSize: 16,
    fontWeight: '700'
  }
});
```

### 15.5 `src/utils/userError.ts` expandido

```ts
const includesAny = (value: string, tokens: string[]): boolean =>
  tokens.some((token) => value.includes(token));

export const toUserMessage = (error: unknown, fallbackMessage: string): string => {
  if (!(error instanceof Error)) {
    return fallbackMessage;
  }

  const rawMessage = error.message.trim();
  const message = rawMessage.toLowerCase();

  if (rawMessage.length === 0) {
    return fallbackMessage;
  }

  if (includesAny(message, ['unique constraint failed'])) {
    return 'Ya existe un registro con esos datos. Revisá y volvé a intentar.';
  }

  if (includesAny(message, ['not null constraint failed'])) {
    return 'Faltan datos obligatorios para completar esta acción.';
  }

  if (includesAny(message, ['foreign key constraint failed'])) {
    return 'No pudimos relacionar correctamente estos datos. Reintentá desde la pantalla anterior.';
  }

  if (includesAny(message, ['database is locked'])) {
    return 'La app no pudo acceder a tus datos en este momento. Cerrala por completo y volvé a abrirla.';
  }

  if (includesAny(message, ['disk i/o error', 'database or disk is full'])) {
    return 'No hay espacio suficiente en el dispositivo para guardar cambios.';
  }

  if (includesAny(message, ['malformed', 'corrupt'])) {
    return 'Detectamos un problema en los datos guardados. Evitá seguir editando y hacé una copia de seguridad si es posible.';
  }

  if (includesAny(message, ['ya existe una sesión activa'])) {
    return 'Ya tenés una sesión en curso. Reanudala o finalizala antes de iniciar otra.';
  }

  if (includesAny(message, ['no se puede modificar una sesión ya finalizada'])) {
    return 'Esta sesión ya fue finalizada y no se puede editar.';
  }

  if (includesAny(message, ['la sesión ya fue finalizada'])) {
    return 'Esta sesión ya estaba finalizada.';
  }

  if (includesAny(message, ['no encontramos la sesión'])) {
    return 'No pudimos encontrar la sesión que querías abrir.';
  }

  if (includesAny(message, ['el nombre de la rutina es obligatorio'])) {
    return 'Escribí un nombre para la rutina antes de guardarla.';
  }

  if (includesAny(message, ['la rutina debe incluir al menos un ejercicio'])) {
    return 'Agregá al menos un ejercicio para guardar la rutina.';
  }

  return rawMessage;
};
```

### 15.6 `src/utils/logger.ts`

```ts
export const logger = {
  debug: (...args: unknown[]): void => {
    if (__DEV__) {
      console.log('[debug]', ...args);
    }
  },
  warn: (...args: unknown[]): void => {
    if (__DEV__) {
      console.warn('[warn]', ...args);
    }
  },
  error: (...args: unknown[]): void => {
    if (__DEV__) {
      console.error('[error]', ...args);
    }
  }
};
```

### 15.7 `.github/workflows/ci.yml`

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20.19.0
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm run test:ci
```

### 15.8 `jest.config.js` y `jest.setup.ts`

```js
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testPathIgnorePatterns: ['/node_modules/', '/.expo/'],
  collectCoverageFrom: ['src/**/*.{ts,tsx}', 'app/**/*.{ts,tsx}', '!**/*.d.ts'],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70
    }
  }
};
```

```ts
import '@testing-library/jest-native/extend-expect';
```

### 15.9 `.eslintrc.json` y `.prettierrc`

```json
{
  "root": true,
  "extends": ["expo", "prettier"],
  "rules": {
    "no-console": ["error", { "allow": ["warn", "error"] }]
  }
}
```

```json
{
  "singleQuote": true,
  "semi": true,
  "trailingComma": "none",
  "printWidth": 100
}
```

### 15.10 Plantilla `PRIVACY.md` y `TERMS.md`

```md
# Política de privacidad — Heavy

Última actualización: REEMPLAZAR_FECHA

Heavy es una aplicación local para registrar entrenamientos de fuerza.

## Qué datos guarda

- ejercicios creados por el usuario,
- rutinas,
- sesiones de entrenamiento,
- series, pesos, repeticiones y RIR,
- preferencia de tema.

## Dónde se guardan

Estos datos se guardan localmente en el dispositivo del usuario mediante SQLite.

## Qué no hacemos por defecto

- No pedimos cuenta.
- No sincronizamos con servidores propios.
- No vendemos datos personales.

## Backups del sistema

Dependiendo de la configuración del dispositivo y del sistema operativo, algunos datos locales podrían formar parte de backups automáticos del sistema.

## Servicios de terceros

Si Heavy incorpora crash reporting o analytics, se informará en esta política y se actualizará la fecha de vigencia.

## Contacto

soporte@heavy.app
```

```md
# Términos de uso — Heavy

Última actualización: REEMPLAZAR_FECHA

Heavy es una herramienta de organización y registro de entrenamientos.

## Uso permitido

Podés usar Heavy para crear rutinas, registrar sesiones y revisar tu progreso personal.

## Limitaciones

Heavy no ofrece consejo médico, fisioterapéutico, nutricional ni profesional de salud.

## Disponibilidad

Hacemos esfuerzos razonables para que la app funcione correctamente, pero no garantizamos ausencia total de errores.

## Responsabilidad del usuario

El usuario es responsable de revisar su entrenamiento y consultar a un profesional si tiene dolor, lesiones o dudas de salud.

## Contacto

soporte@heavy.app
```
