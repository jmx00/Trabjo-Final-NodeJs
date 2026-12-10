# Backend de personal — guía de trabajo

Implementación inicial de la evaluación del SENA para Node.js 20.12+, Express y PostgreSQL en Supabase. Los servicios son independientes y están en CommonJS:

| Servicio | Carpeta local | Puerto | Esquema |
|---|---|---:|---|
| Autenticación | `srv-autenticacion/` | 3001 | `authentication` |
| Gestión de personal | `srv-gestion/` | 3000 | `personal_management` |
| Reportes | `srv-reportes/` | 3002 | No tiene base propia |

| Microservicio | Rama requerida | Plataforma | URL pública HTTPS |
|---|---|---|---|
| Autenticación | `srv-autenticacion` | Render | https://srv-autenticacion-btn9.onrender.com |
| Gestión de personal | `srv-gestion` | Render | https://srv-gestion-50n8.onrender.com |
| Reportes | `srv-reportes` | Render | https://srv-reportes-596i.onrender.com |

```text
React Native ──JWT──> Autenticación
       │                    │
       ├──JWT──> Gestión de personal ──> Supabase / personal_management
       └──JWT──> Reportes ──HTTPS + JWT──> Gestión de personal
                            Autenticación ──> Supabase / authentication
```

La app móvil Expo está en `mobile-expo/` y consume los servicios desplegados. Cada microservicio es autocontenido, con sus capas `routes → middleware → controllers/services → repositories/models`, configuración, `package.json` y comando `npm start`. En GitHub, cada servicio vive en la raíz de su rama (`srv-autenticacion`, `srv-gestion` o `srv-reportes`); `main` conserva la documentación, SQL, colección Postman, evidencias y la app móvil.

### App móvil Expo

```powershell
cd mobile-expo
npm install
npx expo start
```

Para abrir la app en un navegador de escritorio y revisar los errores con más facilidad, ejecuta `npm run web` desde `mobile-expo/`. La app incluye login/OAuth, CRUD con modales y validaciones para todas las entidades de gestión, y descarga del reporte PDF. Consulta [mobile-expo/README.md](./mobile-expo/README.md) para más detalles. Las URLs de Render se pueden cambiar desde la pestaña **Servicios**.

## Requisitos

- Node.js 20.12 o superior y npm.
- Un proyecto Supabase PostgreSQL, usando el pooler y conexión SSL.
- Cuentas propias de EmailJS, Google Cloud y Meta for Developers para habilitar correo y OAuth.
- Una cuenta propia de Render o Vercel para los tres despliegues.

No compartas ni subas claves al repositorio. Usa `.env` local (ignorado por Git) y las variables privadas de cada plataforma.

## Inicio local

En cada terminal, entra a la carpeta del servicio:

```powershell
cd srv-autenticacion
npm install
Copy-Item .env.example .env
npm start
```

Repite con `srv-gestion` y `srv-reportes`. En PowerShell también es válido usar `npm.cmd` si la política de ejecución bloquea `npm`. Los tres servicios muestran un health check en `GET /`.

Ejecuta los scripts SQL en Supabase, en este orden:

1. `parametrization/authentication.sql`
2. `parametrization/personal_management.sql`

Los servicios también mantienen una copia de su script en `srv-autenticacion/parametrization/` y `srv-gestion/parametrization/`. Los datos de personas de ejemplo son ficticios.

### Variables de entorno

Completa cada `.env.example` en su `.env` local:

| Servicio | Variables principales |
|---|---|
| Autenticación | `PORT`, `DATABASE_URL`, `DATABASE_SSL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGINS`, `APP_REDIRECT_URL`, `OAUTH_CODE_TTL_SECONDS`, `VERIFICATION_CODE_TTL_MINUTES`, `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`, `FACEBOOK_CALLBACK_URL` |
| Gestión | `PORT`, `DATABASE_URL`, `DATABASE_SSL`, `JWT_SECRET`, `CORS_ORIGINS` |
| Reportes | `PORT`, `JWT_SECRET`, `PERSONAL_SERVICE_URL`, `PERSONAL_SERVICE_TIMEOUT_MS`, `CORS_ORIGINS` |

Usa el host y usuario del **pooler** mostrados por Supabase. Si el proyecto de Supabase requiere modo de transacción, `pg` parametriza las consultas y no usa sentencias preparadas con nombre. Mantén `DATABASE_SSL=true` en nube.

Genera un secreto robusto localmente, sin publicarlo:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Copia el mismo valor de `JWT_SECRET` en las tres plataformas. Cada servicio lee su propio esquema; ninguno consulta las tablas de otro servicio.

## Configuración de correo y OAuth

### EmailJS

1. Crea un servicio de correo y una plantilla de verificación.
2. En la plantilla usa `{{to_email}}` en el destinatario, `{{to_name}}` para el nombre y `{{verification_code}}` en el cuerpo.
3. Habilita en EmailJS las solicitudes desde aplicaciones que no son navegador.
4. Configura `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY` y `EMAILJS_PRIVATE_KEY` en el servicio de autenticación.
5. Prueba entregas a una dirección real que controles. El código vence en hasta 15 minutos, se guarda como hash y admite hasta 5 intentos; reenviar invalida el código anterior.

### Google y Facebook

Registra los callbacks exactos de tu despliegue:

- Google: `https://<dominio-autenticacion>/api/auth/google/callback`
- Facebook: `https://<dominio-autenticacion>/api/auth/facebook/callback`

Configura en autenticación `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`, `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET` y `FACEBOOK_CALLBACK_URL`. Google solicita `openid email profile`; Facebook solicita `email public_profile`. Facebook en modo desarrollo solo acepta cuentas asignadas como probadores/roles de la aplicación.

Para probar OAuth con navegador, configura `APP_REDIRECT_URL` como `https://<dominio-autenticacion>/api/auth/oauth/resultado`. El callback muestra un código temporal, no el JWT. En la app móvil cambia esta variable por el enlace profundo configurado en React Native.

## Endpoints

Todos los errores JSON siguen `{ "error": "mensaje", "detalles": [] }`. Para rutas protegidas envía `Authorization: Bearer <token>`.

### Autenticación

| Método | Ruta | Acceso |
|---|---|---|
| `POST` | `/api/auth/registro` | Público; `{ "correo", "password", "nombre" }` |
| `POST` | `/api/auth/verificar` | Público; `{ "correo", "codigo" }` |
| `POST` | `/api/auth/reenviar-verificacion` | Público; `{ "correo" }` |
| `POST` | `/api/auth/login` | Público; `{ "correo", "password" }` |
| `GET` | `/api/auth/google` | Público; inicia OAuth Google |
| `GET` | `/api/auth/google/callback` | Callback de Google |
| `GET` | `/api/auth/facebook` | Público; inicia OAuth Facebook |
| `GET` | `/api/auth/facebook/callback` | Callback de Facebook |
| `POST` | `/api/auth/oauth/token` | Público; `{ "codigo" }` de un solo uso |
| `GET` | `/api/auth/oauth/resultado` | Página simple de prueba OAuth |
| `GET` | `/api/auth/perfil` | JWT; devuelve cuenta sin información sensible |

Las contraseñas usan `scrypt` con sal aleatoria; los JWT se firman con HS256. No se entrega sesión a cuentas de correo no verificadas.

### Gestión de personal

Todas estas rutas requieren token válido. El borrado de persona es lógico y los listados muestran solo personas activas.

| Método | Ruta | Entrada / resultado |
|---|---|---|
| `GET` | `/api/usuarios` | Lista personas activas |
| `GET` | `/api/usuarios/:id` | Persona con teléfonos y perfiles |
| `POST` | `/api/usuarios` | `{ "nombres", "apellidos", "fechaNacimiento": "AAAA-MM-DD", "ciudad" }` |
| `PUT` | `/api/usuarios/:id` | Mismos campos que crear |
| `DELETE` | `/api/usuarios/:id` | Desactiva la persona |
| `GET` | `/api/usuarios/reporte` | Conjunto completo para el servicio de reportes |
| `GET` | `/api/telefonos` | Lista teléfonos |
| `GET` | `/api/telefonos/usuario/:usuarioId` | Teléfonos de la persona |
| `POST` | `/api/telefonos` | `{ "usuarioId", "numero", "tipo", "activo" }` |
| `PUT` | `/api/telefonos/:id` | Mismos campos que crear |
| `DELETE` | `/api/telefonos/:id` | Elimina teléfono |
| `GET` | `/api/redes-sociales` | Lista redes |
| `POST` | `/api/redes-sociales` | `{ "nombre" }` |
| `PUT` | `/api/redes-sociales/:id` | `{ "nombre" }` |
| `DELETE` | `/api/redes-sociales/:id` | `409` si tiene perfiles |
| `GET` | `/api/perfiles-sociales` | Lista perfiles |
| `GET` | `/api/perfiles-sociales/usuario/:usuarioId` | Perfiles de la persona |
| `POST` | `/api/perfiles-sociales` | `{ "redSocialId", "usuarioId", "urlPerfil" }` |
| `PUT` | `/api/perfiles-sociales/:redSocialId/:usuarioId` | `{ "urlPerfil" }` |
| `DELETE` | `/api/perfiles-sociales/:redSocialId/:usuarioId` | Elimina perfil |

Teléfonos aceptan 7–15 dígitos, tipo `Celular`, `Fijo`, `Trabajo` u `Otro`. Las URLs deben empezar con HTTP(S), las fechas no pueden ser futuras y una persona solo puede tener un perfil por red.

### Reportes

| Método | Ruta | Resultado |
|---|---|---|
| `GET` | `/api/reportes/personas` | PDF descargable; requiere token |

El servicio reenvía el token a gestión por HTTPS y no abre conexión a la base. Si gestión no responde, se devuelve JSON `502`/`503`, no un PDF parcial.

## Patrones implementados

| Patrón | Servicio y archivo | Problema que resuelve |
|---|---|---|
| Strategy | Autenticación, `src/services/oauth-strategies.js` | Encapsula los flujos y el perfil normalizado de Google y Facebook detrás de una interfaz por proveedor. |
| Repository | Autenticación y gestión, `src/repositories/` | Aísla las consultas parametrizadas PostgreSQL de los servicios de negocio. |
| Facade | Reportes, `src/services/report-facade.js` | Coordina consulta HTTPS, organización de datos y generación del PDF desde una sola operación. |

## Paquete PDF

El PDF se genera con **PDFKit**, declarado como dependencia de `srv-reportes`:

```powershell
cd srv-reportes
npm install
```

## Despliegue

Despliega cada servicio por separado en Render (Web Service) o Vercel. Para Render usa `npm install` como build y `npm start` como comando de arranque; asigna la rama propia a cada servicio. Configura variables en el panel, no en archivos versionados. `PORT` lo aporta la plataforma. Define `PERSONAL_SERVICE_URL` con la URL HTTPS pública de gestión y permite los orígenes necesarios en `CORS_ORIGINS`. Después reemplaza en la tabla de despliegues las celdas pendientes por la plataforma elegida y el dominio público de producción de cada servicio.

La organización local contiene las carpetas para desarrollar; en cada rama remota de servicio, `package.json`, `.env.example`, `.gitignore`, `src/` y `parametrization/` están en la raíz. Selecciona la rama de servicio correspondiente al crear cada despliegue.

## Lista de entrega y tareas personales

Estas acciones necesitan tus cuentas, credenciales, pruebas reales o evidencia y no se pueden completar desde este entorno:

- Crear/configurar tu proyecto Supabase y ejecutar ambos SQL; guardar su URL privada en los `.env`.
- Crear la plantilla/servicio EmailJS y verificar que llegan mensajes a buzones reales.
- Crear las apps OAuth de Google y Meta, autorizar callbacks y asignar usuarios de prueba.
- Crear tu repositorio Git remoto, preparar/publicar las cuatro ramas exigidas y dar acceso al instructor.
- Configurar secretos en Render/Vercel, desplegar y mantener los servicios activos.
- Probar login social con tus cuentas, generar una cuenta de prueba verificada y compartirla únicamente por canal privado.
- Exportar evidencias propias sin secretos: despliegues, correo recibido, OAuth, operaciones CRUD, errores y PDF descargado.
- Descargar el PDF desde el servicio desplegado y guardarlo como `docs/reporte_ejemplo.pdf`.
- Verificar en Postman las rutas con los dominios públicos y completar la colección con los casos observados en tu despliegue.

No subas contraseñas, tokens, capturas con secretos ni datos reales de personas. El repositorio debe tener commits progresivos con mensajes descriptivos.
