# Misión

Heavy es una app local para planificar rutinas y registrar entrenamientos de fuerza sin depender de conexión ni de un backend. La misión es que el usuario pueda abrir la app en el gimnasio, ejecutar su sesión y consultar su progreso con fricción mínima.

## Qué construimos

Construimos una aplicación móvil y web con Expo para gestionar ejercicios, rutinas, sesiones activas e historial de entrenamientos. El producto prioriza rapidez de uso durante el entrenamiento, datos persistentes en el dispositivo y una interfaz clara para revisar marcas.

Piezas principales:

1. **Biblioteca de ejercicios** — permite crear, buscar y organizar ejercicios por grupo muscular.
2. **Rutinas** — agrupa ejercicios en un orden definido para iniciar entrenamientos repetibles.
3. **Sesiones de entrenamiento** — registra series con peso, repeticiones y RIR mientras la sesión está activa.
4. **Historial y resumen** — muestra sesiones completadas, mejores marcas y señales útiles del progreso.
5. **Preferencias locales** — conserva ajustes como el modo de tema en SQLite.

## Para quién

- **Usuario principal:** una persona que entrena fuerza y quiere registrar sesiones rápido desde el móvil.
- **Usuario secundario:** quien revisa su historial para repetir cargas, comparar marcas y ajustar progresiones.
- **Equipo del proyecto:** desarrolladores que necesitan una base local-first simple, estricta y mantenible.

## Principios

- **Local-first real** — los datos críticos viven en SQLite; la app debe seguir siendo útil sin red.
- **Flujo de gimnasio primero** — iniciar, editar y finalizar una sesión debe requerir pocos pasos y textos claros.
- **Datos antes que decoración** — la interfaz debe favorecer lectura rápida de ejercicios, series, pesos, repeticiones y RIR.
- **Persistencia encapsulada** — las pantallas coordinan experiencia; las consultas y mutaciones del dominio viven en `src/db/gymRepository.ts`.
- **Evolución segura** — los cambios de schema se hacen con migraciones incrementales y compatibles con datos existentes.

## Qué NO es

- No es una red social de fitness ni una plataforma para compartir entrenamientos.
- No es un backend SaaS ni requiere cuentas de usuario para funcionar.
- No es una app de nutrición, calendario médico o seguimiento general de salud.
- No prioriza gráficos complejos si antes no están resueltos los flujos básicos de registro y consulta.
- No debe introducir dependencias grandes o servicios externos sin una razón explícita y documentada.
