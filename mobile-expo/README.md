# Backend Personal — app Expo

Aplicación React Native con Expo para probar los tres microservicios desplegados:

- Autenticación: registro, verificación, reenvío, login, perfil y flujo OAuth.
- Gestión: panel CRUD con modales, validaciones de personas, teléfonos, redes sociales y perfiles sociales.
- Reportes: descarga y hoja nativa para guardar/compartir el PDF.

## Ejecutar

Requiere Node.js y Expo Go compatible con el SDK que indica `package.json`.

```powershell
cd mobile-expo
npm install
npx expo start
```

Escanea el QR con Expo Go, o ejecuta `npm run android` con un emulador Android configurado.
Para abrir la misma app en un navegador de escritorio, ejecuta `npm run web`; los errores HTTP aparecen dentro de la pantalla y los errores técnicos se pueden copiar desde las herramientas de desarrollador del navegador.

## Generar un APK para compartir

Con una cuenta de Expo, genera un APK Android firmado en la nube (no requiere instalar Android Studio):

```powershell
npx eas-cli@latest build --platform android --profile release-apk
```

Inicia sesión cuando EAS lo solicite, acepta crear o usar el proyecto Expo y permite que EAS genere las credenciales Android si aún no existen. Al terminar, descarga el `.apk` y compártelo directamente; quienes lo instalen deberán permitir la instalación desde esa fuente en Android. Este APK se distribuye directamente, no se publica en Google Play.

Para que las personas encuentren el botón antes de instalar, publica la versión web como **Static Site** en Render:

- Root Directory: `mobile-expo`
- Build Command: `npm ci && npx expo export --platform web`
- Publish Directory: `dist`

El botón aparece en la pestaña **Cuenta** de la web y descarga directamente el APK desde EAS. Si también se usará la web para iniciar sesión, agrega el dominio de Render a `OAUTH_RETURN_ORIGINS` en el servicio de autenticación. Los cambios de `mobile-expo` deben estar en GitHub para que Render pueda desplegarlos.

El enlace de instalación de EAS es temporal: esta compilación está programada para vencer el 24 de diciembre de 2026. Para mantener la descarga disponible después de esa fecha, aloja el APK en un almacenamiento permanente y actualiza `ANDROID_DOWNLOAD_URL` en `App.js`.

## Uso

1. En **Cuenta**, registra/inicia sesión. Un login correcto guarda el JWT usando `expo-secure-store`.
2. Para OAuth, inicia el proveedor desde la app y autoriza el acceso. La sesión se completa automáticamente sin mostrar ni copiar el código temporal o el JWT. En web, `OAUTH_RETURN_ORIGINS` del servicio de autenticación debe incluir el origen de la app (por defecto `http://localhost:8083` y `http://127.0.0.1:8083`). Para OAuth nativo, instala una compilación de la app con el esquema `backendpersonal`; Expo Go no puede recibir ese enlace personalizado.
   Si el consentimiento de Google permanece en modo **Testing**, solo las cuentas agregadas como usuarios de prueba podrán iniciar sesión, aunque cualquier persona pueda instalar el APK.
3. En **Gestión**, lista y crea, edita, consulta o elimina registros en modales; las relaciones ofrecen selectores de personas y redes.
4. En **Gestión**, descarga el reporte PDF; en **Servicios**, comprueba los `GET /` o cambia las URL base HTTPS.
5. En **Endpoints**, prueba manualmente cualquier ruta y edita los IDs de ejemplo antes de actualizar o borrar. Las rutas protegidas envían el JWT guardado.

Las URLs iniciales son las de Render asociadas a este proyecto. La app solo hace llamadas a las APIs; las operaciones de creación, actualización y borrado afectan los datos reales. En web, el token se guarda en el almacenamiento local del navegador para las pruebas; cierra sesión al terminar y no uses un equipo público. Protege el token y no publiques capturas que lo muestren.
