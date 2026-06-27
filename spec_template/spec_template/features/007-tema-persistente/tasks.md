# 007 · Tema claro/oscuro persistente — Tareas

## Implementado

- [x] Definir paleta clara.
- [x] Definir paleta oscura.
- [x] Crear `ThemeProvider` y `useTheme`.
- [x] Montar provider en el layout raiz.
- [x] Crear APIs de repositorio para leer y guardar tema.
- [x] Persistir preferencia en `app_settings`.
- [x] Crear toggle accesible en Inicio.
- [x] Consumir tokens de tema en pantallas y UI compartida.

## Verificacion manual recomendada

- [ ] Ejecutar `npm run typecheck`.
- [ ] Alternar tema y navegar por todas las tabs.
- [ ] Reiniciar app y confirmar que se conserva la preferencia.
- [ ] Revisar contraste basico en modo claro y oscuro.

## Verificacion UX/UI transversal

- [ ] Confirmar que cambiar tema no depende de hover y mantiene feedback visible.
- [ ] Confirmar que claro/oscuro mantiene legibilidad de peso/reps/RIR/fechas.
- [ ] Confirmar que no se rompen estados `empty/loading/error/success` por cambio de tema.
- [ ] Confirmar consistencia de navegacion/back antes y despues del cambio de tema.
- [ ] Confirmar coherencia visual entre tabs y pantallas de detalle.

## Fuera de alcance actual

- [ ] Tema automatico del sistema.
- [ ] Pantalla de ajustes.
- [ ] Temas personalizados.
