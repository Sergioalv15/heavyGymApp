# 008 · Conteo de pasos diarios desde salud del dispositivo

**Estado:** implementado

## Que hace

Obtiene el conteo de pasos del día actual desde las APIs nativas de salud del dispositivo y lo muestra en el dashboard de inicio, reemplazando el contador de ejercicios guardados.

## Por que

El usuario quiere ver su actividad física diaria sin salir de Heavy. Integrar los pasos desde Health Connect (Android) o HealthKit (iOS) evita tener que abrir otra app.

## Alcance actual

- Plataforma iOS: `Pedometer.getStepCountAsync` desde `expo-sensors`.
- Plataforma Android: `react-native-health-connect` con permisos `Steps` lectura.
- Hook `useDailySteps` con estados loading, disponible, error.
- StatItem "Pasos hoy" en inicio reemplaza a "Ejercicios".
- Fallo silencioso: si no hay permisos o Health Connect no está disponible, muestra `—`.

## Criterios de aceptacion

- [x] Muestra `...` mientras consulta el paso.
- [x] Muestra número de pasos cuando el permiso está concedido y el SDK disponible.
- [x] Muestra `—` si no hay permiso, SDK no disponible, o error.
- [x] No crashea si Health Connect no está instalado (Android).
- [x] No crashea si el permiso de movimiento no está concedido (iOS).
- [x] El contador se refresca al enfocar la pantalla de inicio.

## Archivos tocados

- `src/utils/dailySteps.ts` — lógica cross-platform
- `src/hooks/useDailySteps.ts` — hook React
- `app/(tabs)/index.tsx` — StatItem reemplazado
- `app.json` — `NSMotionUsageDescription`, plugins `expo-health-connect` y `react-native-health-connect`
