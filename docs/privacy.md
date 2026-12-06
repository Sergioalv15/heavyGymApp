---
title: Política de privacidad — Heavy
permalink: /privacy.html
---

# Política de privacidad — Heavy

Última actualización: 2026-12-06

Heavy (`com.heavy.app`) es una aplicación para registrar entrenamientos de fuerza. Esta política explica qué datos trata la aplicación, para qué y cómo puedes eliminarlos. Responsable: el desarrollador de Heavy, que la publica en Google Play. Contacto: [sergioalv961@gmail.com](mailto:sergioalv961@gmail.com).

## Resumen

- Heavy no tiene cuentas de usuario, anuncios ni servidores propios.
- Tus entrenamientos y tus pasos se quedan en tu dispositivo.
- Solo se envían a un tercero los informes técnicos de errores (Sentry), sin datos de entrenamiento ni de salud.
- No vendemos ni compartimos datos personales.

## Datos que se guardan en tu dispositivo

- Ejercicios, rutinas, sesiones de entrenamiento, series, pesos, repeticiones y RIR que introduces.
- Preferencias de la aplicación (por ejemplo, el tema claro u oscuro).

Estos datos se guardan localmente mediante SQLite. No se suben a ningún servidor. Pueden formar parte de la copia de seguridad del sistema de Android (copia de seguridad de Google) si la tienes activada en tu dispositivo; esa copia la gestiona Google según tu configuración.

## Pasos diarios (Health Connect)

Si concedes el permiso, Heavy lee el número de **pasos** del día desde Health Connect (`READ_STEPS`) para mostrarlo en la pantalla de inicio. Heavy no escribe datos en Health Connect ni lee ningún otro tipo de dato de salud.

- Los pasos se leen al abrir la pantalla y solo se muestran en el dispositivo. No se guardan en servidores, no se envían a Sentry ni a ningún tercero, y no se usan para publicidad.
- Puedes revocar el permiso en cualquier momento desde los ajustes de Health Connect. La aplicación sigue funcionando sin él.

El uso que hace Heavy de la información recibida de Health Connect cumple la [Política de permisos de Health Connect](https://support.google.com/googleplay/android-developer/answer/12991134), incluidos los requisitos de uso limitado.

## Notificaciones

Durante un entrenamiento activo, Heavy muestra una notificación con el tiempo transcurrido y un botón para finalizar. Se genera en el dispositivo; no se usan notificaciones push ni servicios de mensajería.

## Informes de errores (Sentry)

Para detectar y corregir fallos, Heavy envía informes técnicos de errores a Sentry (Functional Software, Inc., Estados Unidos), que actúa como proveedor de servicios. Un informe puede incluir:

- el tipo de error y la traza técnica (stack trace),
- el modelo de dispositivo, la versión de Android y la versión de la aplicación,
- un identificador técnico aleatorio de la instalación.

Los informes no incluyen tu nombre, email, ubicación ni datos de Health Connect, y la app no añade a ellos tus entrenamientos ni lo que tocas en pantalla. En casos excepcionales, el texto técnico de un error podría contener un fragmento de algo que escribiste (por ejemplo, el nombre de un ejercicio). Se transmiten cifrados (HTTPS) y Sentry los conserva un máximo de 90 días. Más información: [política de privacidad de Sentry](https://sentry.io/privacy/).

## Permisos de Android

- `health.READ_STEPS`: leer los pasos diarios desde Health Connect (opcional).
- `POST_NOTIFICATIONS`: mostrar la notificación del entrenamiento activo (opcional).
- `INTERNET` y `ACCESS_NETWORK_STATE`: enviar los informes de errores cuando hay conexión.
- `VIBRATE`: respuesta háptica.

## Eliminar tus datos

- **Datos de entrenamiento:** puedes borrar entrenamientos desde el historial. Desinstalar la aplicación o borrar sus datos en los ajustes de Android elimina todos los datos locales.
- **Permiso de pasos:** revócalo en Health Connect.
- **Informes de errores:** se borran automáticamente a los 90 días. Si quieres que se borren antes, escribe a [sergioalv961@gmail.com](mailto:sergioalv961@gmail.com).

## Menores

Heavy está dirigida a mayores de 18 años y no recoge datos de forma consciente de menores.

## Seguridad

La base de datos local no tiene cifrado adicional al del sistema. Si el dispositivo está comprometido, esos datos podrían ser accesibles.

## Salud

Heavy es una herramienta de registro. No ofrece consejo médico, fisioterapéutico ni nutricional.

## Cambios

Si esta política cambia, se publicará aquí con una nueva fecha de actualización.

## Contacto

[sergioalv961@gmail.com](mailto:sergioalv961@gmail.com)
