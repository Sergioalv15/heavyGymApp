# 010 · Plan: Refinamiento UI general

## Flujo de usuario

Es un cambio puramente visual sin nuevo flujo de usuario. Todas las pantallas existentes mantienen su funcionalidad pero con apariencia refinada.

## Decisiones de diseño

| Problema | Solucion |
|----------|----------|
| Botones con estilos distintos | Unificar en PrimaryButton (bg primary, texto blanco, sin borde, borderRadius) |
| Cards con borde/fondo rompen minimalismo | Reemplazar por SectionTitle + View transparente |
| Inputs con borde completo | Solo borderBottomWidth: 1, fondo transparente |
| Tab header duplica el titulo personalizado | headerShown: false global, spacer de 16px en cada tab |
| StatItem con borde y fondo | Simplificar: sin borde, sin fondo, sin minHeight |
