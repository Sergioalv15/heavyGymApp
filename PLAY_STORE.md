# Publicar Heavy en Google Play

Guía paso a paso de lo que se hace fuera del código. El código ya está preparado: permisos mínimos, pantalla de justificación de Health Connect, política de privacidad pública y Sentry sin datos personales.

Haz los pasos en orden. Cada respuesta de los formularios coincide con lo que hace la app y con `docs/privacy.md`: si cambias la app (nuevos permisos, nuevos datos, anuncios, cuentas), actualiza la política y los formularios antes de subir la versión.

## 1. Publicar la política de privacidad (GitHub Pages)

1. Fusiona esta rama en `main` y súbela.
2. En GitHub: **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/docs`**.
   - Con una cuenta gratuita, Pages solo funciona en repositorios **públicos**. Si no quieres publicar el código, crea un repositorio público aparte (por ejemplo, `heavy-legal`) con solo el contenido de `docs/` y actualiza las URL de `app.json` y `android/app/src/main/res/values/strings.xml`.
3. Comprueba que abren sin iniciar sesión:
   - https://sergioalv15.github.io/heavyGymApp/privacy.html
   - https://sergioalv15.github.io/heavyGymApp/terms.html

Sin una URL de privacidad activa, Google rechaza la app.

## 2. Sentry

1. Crea un proyecto React Native en https://sentry.io y copia el DSN.
2. Guárdalo en EAS para producción:
   ```bash
   eas env:create --environment production --name EXPO_PUBLIC_SENTRY_DSN --value "<tu DSN>" --visibility plaintext
   ```
3. En Sentry: **Settings → Security & Privacy**, activa _Prevent Storing of IP Addresses_ y deja la retención en 90 días o menos (es lo que promete la política).

## 3. Cuenta de desarrollador

1. Crea la cuenta en https://play.google.com/console con `sergioalv961@gmail.com`, tipo **Personal** (pago único de 25 USD).
2. Verifica tu identidad y tu dispositivo Android (te lo pide la app Play Console).
3. **Requisito de las cuentas personales nuevas:** antes de publicar en producción, necesitas una **prueba cerrada con al menos 12 testers que la mantengan activa durante 14 días seguidos**. Después solicitas el acceso a producción desde el panel.

## 4. Generar el AAB

Una vez por proyecto, alinea el contador de versiones de EAS con la última APK local (versionCode 14):

```bash
eas build:version:set -p android   # escribe 14; la siguiente build será 15
```

Cada versión:

```bash
npm run prepare:release
eas build -p android --profile production   # genera un .aab firmado
```

Subir a la prueba cerrada:

- **La primera vez**, sube el `.aab` a mano en Play Console (**Pruebas → Prueba cerrada → Crear versión**). La API de Google no acepta la primera subida.
- Después puedes usar `eas submit -p android --profile production`, que sube a la pista `alpha` (prueba cerrada) definida en `eas.json`. Cuando tengas acceso a producción, promociona la versión desde Play Console o cambia `track` a `production`.

## 5. Firma: no perder tus datos

Play vuelve a firmar la app con su clave (Play App Signing). Si Google genera una clave nueva, la versión de Play **no puede actualizar** la APK que tienes instalada ahora: habría que desinstalarla y se pierden los entrenamientos.

Para conservarlos, al crear la app en Play Console elige **App integrity → Use a different key → Export and upload a key from Java keystore** y sube el keystore de EAS (`eas credentials -p android` → descargar). Así la firma de Play coincide con la de tus APK locales.

## 6. Crear la app y rellenar "Contenido de la aplicación"

**Crear app:** nombre "Heavy", idioma predeterminado español (España), tipo _Aplicación_, _Gratis_.

| Formulario                                                       | Respuesta                                                                                                                                                                                                            |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Política de privacidad                                           | `https://sergioalv15.github.io/heavyGymApp/privacy.html`                                                                                                                                                             |
| Acceso a la aplicación                                           | Todas las funciones están disponibles sin restricciones (no hay inicio de sesión)                                                                                                                                    |
| Anuncios                                                         | No contiene anuncios                                                                                                                                                                                                 |
| Clasificación de contenido                                       | Categoría _Utilidad, productividad, comunicación u otra_; responde **No** a todo (sin violencia, sexo, apuestas, compras, interacción entre usuarios ni ubicación compartida). Resultado esperado: PEGI 3 / Everyone |
| Público objetivo                                                 | **18 años o más**. No marques edades menores: activaría la política de familias                                                                                                                                      |
| Apps de noticias / gobierno / financieras / préstamos / COVID-19 | No                                                                                                                                                                                                                   |
| Apps de salud                                                    | Marca **Actividad y fitness**. No es un dispositivo médico ni da consejo médico                                                                                                                                      |

### Permisos de Health Connect

En **Contenido de la aplicación → Permisos de Health Connect**:

- Permiso: **Pasos (lectura)**.
- Uso: _Fitness_.
- Justificación (pega esto):
  > Heavy es un registro de entrenamientos de fuerza. Lee el número de pasos del día desde Health Connect para mostrarlo en la pantalla de inicio junto al resumen de entrenamiento. Los pasos solo se muestran en el dispositivo; no se almacenan en servidores ni se comparten con terceros. El permiso es opcional y la app funciona sin él.
- Vídeo: Google suele pedir un vídeo corto (YouTube oculto) mostrando la pantalla de inicio, el botón de conceder permiso, el diálogo de Health Connect y los pasos ya mostrados.

La revisión de este permiso puede tardar varios días. Si la rechazan, la app se puede publicar quitando `READ_STEPS`.

### Seguridad de los datos

Los datos que solo se procesan en el dispositivo (entrenamientos y pasos) **no se declaran**. Solo Sentry envía datos fuera.

- ¿La app recoge o comparte datos de usuario de los tipos requeridos? **Sí**.
- ¿Todos los datos se cifran en tránsito? **Sí**.
- ¿Los usuarios pueden pedir que se eliminen sus datos? **Sí** (por email; URL: la política de privacidad).
- Tipos de datos:

| Tipo                                                      | Recogido | Compartido | Efímero | Obligatorio | Finalidad |
| --------------------------------------------------------- | -------- | ---------- | ------- | ----------- | --------- |
| Información y rendimiento de la app → Registros de fallos | Sí       | No         | No      | Sí          | Analítica |
| Información y rendimiento de la app → Diagnósticos        | Sí       | No         | No      | Sí          | Analítica |
| Dispositivo u otros identificadores                       | Sí       | No         | No      | Sí          | Analítica |

"Compartido" es No porque Sentry actúa como proveedor de servicios que trata los datos por cuenta del desarrollador.

## 7. Ficha de Play Store

- **Descripción breve** (máximo 80 caracteres), por ejemplo: _Registra tus entrenamientos de fuerza, rutinas, series y progreso._
- **Descripción completa** (máximo 4000): describe lo que hace la app. No prometas resultados de salud, no uses "la mejor", "n.º 1" ni nombres de otras marcas, y no metas listas de palabras clave.
- **Icono:** PNG 512×512.
- **Gráfico de funciones:** PNG o JPG 1024×500.
- **Capturas de teléfono:** al menos 2 (recomendado 4–8), sacadas de la app real.
- **Categoría:** Salud y bienestar. **Email de contacto:** `sergioalv961@gmail.com`.

## 8. Antes de cada versión

- `npm run prepare:release` pasa.
- Si añades permisos, SDKs, analítica, cuentas o anuncios: actualiza `docs/privacy.md` y vuelve a revisar la sección de seguridad de los datos **antes** de subir el AAB.
- Health Connect: no leas tipos de datos nuevos sin declararlos.
