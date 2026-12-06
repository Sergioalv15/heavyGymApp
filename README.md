# Heavy

App de entrenamiento de fuerza **local-first** para iOS y Android. Construida con Expo SDK 56, SQLite local, TypeScript estricto y una obsesión por el dato bien registrado.

Los datos nunca salen del dispositivo. Sin cuenta, sin nube, sin humo.

## Stack

| Capa         | Tecnología                                                 |
| ------------ | ---------------------------------------------------------- |
| Framework    | Expo SDK 56 + React Native                                 |
| Navegación   | expo-router (file-based)                                   |
| Persistencia | expo-sqlite (local-first)                                  |
| Lenguaje     | TypeScript estricto                                        |
| UI           | Tokens semánticos + diseño minimalista                     |
| Salud        | expo-sensors (iOS) + react-native-health-connect (Android) |

## Funcionalidades

- **Biblioteca de ejercicios** — CRUD completo con nombre, descripción y categoría.
- **Rutinas** — Creación y edición de rutinas con ejercicios, series, repeticiones y RIR.
- **Entrenamiento** — Sesión activa con temporizador, registro de series y métricas en vivo. Solo puede haber una sesión activa; si empiezas una rutina por error, puedes **descartarla** (desde la sesión o desde Entrenar) y no queda en el historial.
- **Historial** — Calendario quincenal con detalle por día, festivos nacionales y modal de repaso. Cada entreno se puede **editar** (peso, reps y RIR, añadir o borrar series, quitar ejercicios, cambiar fecha y hora de inicio/fin) o **eliminar**.
- **Dashboard** — Resumen del estado actual con pasos del día, marcas destacadas y acceso rápido.
- **Modo oscuro** — Tema persistente con toggle.
- **Contenido offline** — 100% local. Sin conexión ni registro.

## Primeros pasos

```bash
npm install
npx expo prebuild
npx expo run:android  # o run:ios
```

Si querés desarrollo rápido sin build nativo:

```bash
npx expo start --web
```

## Build para producción

```bash
# AAB (Play Store)
eas build --platform android

# APK (instalación directa)
eas build --platform android --profile preview

# iOS (solo AAB/subida a App Store)
eas build --platform ios
```

El profile `preview` genera `.apk` en vez de `.aab`. El profile `production` (default) genera `.aab` para subir a Google Play. Los artifacts se descargan del dashboard de EAS o se instalan automáticamente vía el QR que muestra al terminar.

## Variables de entorno

Copiá `.env.example` a `.env` y completá los valores. Las variables `EXPO_PUBLIC_*` se embeden en el bundle — no pongas secretos ahí.

## Arquitectura

```
src/
├── components/   — UI compartida (Screen, Card, PrimaryButton, StatItem, etc.)
├── db/           — Repositorio SQLite con tipado estricto
├── hooks/        — Custom hooks (useDailySteps, etc.)
├── utils/        — Utilidades (fechas, logging, crash reporting, etc.)
└── theme.tsx     — Sistema de tokens semánticos (colores, spacing, modo)
```

Toda la lógica de negocio vive en `src/db/gymRepository.ts`. Las pantallas en `app/` solo orquestan UI y navegación.

## Requisitos

- Node >= 20.19
- EAS CLI para builds nativos
- Android: Health Connect app para conteo de pasos
- iOS: permiso de movimiento para conteo de pasos

## Licencia

Uso privado.
