# 008 · Plan: Conteo de pasos diarios

## Flujo de usuario

1. El usuario abre Heavy y va a la pantalla de inicio.
2. Donde antes veía "Ejercicios: N", ahora ve "Pasos hoy: ..." (cargando).
3. Internamente:
   - **iOS**: consulta `Pedometer.isAvailableAsync()` → `Pedometer.getStepCountAsync(start, now)`.
   - **Android**: `getSdkStatus()` → `initialize()` → `requestPermission({read, Steps})` → `readRecords('Steps', timeRangeFilter)`.
4. Si todo ok → muestra pasos. Si falla → muestra `—`.

## Matriz de estados

| Estado | UI | Causa |
|--------|----|-------|
| Loading | `Pasos hoy: ...` | Consulta inicial |
| Success | `Pasos hoy: 7234` | Datos obtenidos |
| No disponible | `Pasos hoy: —` | SDK no disponible / permiso denegado / catch |
