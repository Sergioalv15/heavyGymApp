# 008 · Tasks: Conteo de pasos diarios

## Implementacion

- [x] Instalar `expo-sensors` (iOS Pedometer).
- [x] Instalar `expo-health-connect` (build-time plugin).
- [x] Instalar `react-native-health-connect` (Android runtime).
- [x] Crear `src/utils/dailySteps.ts` con `getDailySteps()`.
- [x] Crear `src/hooks/useDailySteps.ts`.
- [x] Configurar `NSMotionUsageDescription` en `app.json`.
- [x] Reemplazar StatItem "Ejercicios" por "Pasos hoy" en `app/(tabs)/index.tsx`.

## Verificacion

- [x] TypeScript compila sin errores (`npx tsc --noEmit`).
- [ ] Probar en Android con Health Connect instalado.
- [ ] Probar en iOS con permiso de movimiento.
