# Nexo ABB · Backend de 3 microservicios (Node.js + Express + PostgreSQL)

Backend de la app React Native (Expo) **Nexo ABB**. Tiene tres microservicios independientes:

- **Autenticación:** registro con verificación por correo (EmailJS), login con contraseña y con Google.
- **Gestión de personal:** CRUD de personas, teléfonos, redes y perfiles sociales.
- **Reportes:** genera un PDF con todo el personal.

Los tres se despliegan por separado en **Render** y usan una base **PostgreSQL en Supabase**.

```mermaid
flowchart LR
  App["App React Native (Expo)<br/>o Postman"] -->|"registro, login, Google<br/>→ JWT"| A
  App -->|"Bearer JWT"| G
  App -->|"Bearer JWT"| R
  subgraph Render
    A["srv-autenticacion<br/>/api/auth/*"]
    G["srv-gestion<br/>/api/usuarios, /telefonos,<br/>/redes-sociales, /perfiles-sociales"]
    R["srv-reportes<br/>/api/reportes/personas (PDF)"]
  end
  R -->|"GET /api/usuarios/completo<br/>(mismo JWT)"| G
  A -->|"esquema authentication"| DB[("Supabase<br/>PostgreSQL")]
  G -->|"esquema personal_management"| DB
  A -->|"código de verificación"| E["EmailJS"]
  A <-->|"OAuth 2.0 (code + state)"| GO["Google"]
```

## Ramas, plataforma y direcciones

| Rama | Contenido | Plataforma | Dirección pública |
|---|---|---|---|
| `main` | README, scripts SQL (`parametrization/`), colección Postman (`postman/`), evidencias (`docs/`) | no se despliega | — |
| `srv-autenticacion` | solo el microservicio de autenticación | Render (Web Service) | https://nexo-abb-autenticacion.onrender.com |
| `srv-gestion` | solo el microservicio de gestión de personal | Render (Web Service) | https://nexo-abb-gestion.onrender.com |
| `srv-reportes` | solo el microservicio de reportes | Render (Web Service) | https://nexo-abb-reportes.onrender.com |

- En cada rama de servicio, `package.json`, `.env.example`, `.gitignore` y `src/` están en la raíz.
- Las ramas de servicio no se fusionan entre sí ni en `main`.
- `GET /` de cada servicio responde `{ "estado": "activo", ... }`.
- Render gratis suspende un servicio tras 15 min sin tráfico: la primera petición tarda cerca de 1 minuto.

## Estructura

```text
main                               srv-autenticacion (srv-gestion y srv-reportes: igual)
├── README.md                      ├── package.json
├── render.yaml                    ├── package-lock.json
├── parametrization/               ├── .env.example
│   ├── 01_authentication.sql      ├── .gitignore
│   ├── 02_personal_management.sql └── src/
│   └── 03_datos_ejemplo.sql
├── migraciones/001_alinear_supabase.sql
├── postman/
│   ├── nexo-abb.postman_collection.json
│   ├── entorno.plantilla.postman_environment.json
│   └── ejecutar-pruebas.ps1
└── docs/
    ├── evidencias/
    └── reporte_ejemplo.pdf
```

En `main` también están las carpetas `srv-*`, como copia de trabajo. Cada rama de servicio se genera con
`git subtree split --prefix=srv-<servicio> -b srv-<servicio>`.

## Instalación local

Requisitos: Node.js 20 o superior, y una base PostgreSQL (Supabase, o PGlite con `db-local/`).

```powershell
# 1. Base de datos: correr en orden en Supabase → SQL Editor (o psql)
#    parametrization/01_authentication.sql, 02_personal_management.sql, 03_datos_ejemplo.sql

# 2. Cada servicio (en su carpeta o en su rama)
cd srv-autenticacion
copy .env.example .env     # completar los valores
npm install
npm run dev                # o npm start
```

| Servicio | Puerto local |
|---|---|
| srv-gestion | 3000 |
| srv-autenticacion | 3001 |
| srv-reportes | 3002 |

Los servicios leen el puerto de `PORT`.

Sin credenciales de EmailJS y fuera de producción, el código de verificación se muestra en la consola.

## Despliegue en Render

1. Render → **New → Blueprint**, y elegir el repositorio. `render.yaml` crea los 3 Web Services:
   - Cada uno usa **su rama** (`branch: srv-...`), compila con `npm install` y arranca con `npm start`.
   - Todos están en el grupo de variables `nexo-abb-compartido`, que tiene el mismo `JWT_SECRET` (lo genera Render).
2. Escribir en el panel las variables marcadas `sync: false`. Están en la tabla siguiente, y cada aprendiz usa sus propias credenciales.
3. Esperar a que los 3 queden en **Live** y probar `GET /` de cada uno.

Detalle paso a paso en [DEPLOY_RENDER.md](DEPLOY_RENDER.md).

### Variables de entorno

| Servicio | Variable | Descripción |
|---|---|---|
| todos | `PORT` | Lo asigna Render. En local se usan 3000, 3001 y 3002. |
| todos | `JWT_SECRET` | El mismo en los 3 servicios, de al menos 32 caracteres. |
| todos | `CORS_ORIGINS` | Orígenes permitidos (`*` para la app). |
| todos | `ZONA_HORARIA` | `America/Bogota`. Se usa para las edades y la fecha del reporte. |
| autenticación | `JWT_EXPIRES_IN` | Duración del JWT, por ejemplo `2h`. |
| autenticación, gestión | `DATABASE_URL` | Supabase → **Connect → Session pooler** (puerto 5432, SSL). |
| autenticación | `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY` | Panel de EmailJS. |
| autenticación | `VERIFICACION_MINUTOS` | Vigencia del código de verificación (15 por defecto). |
| autenticación | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google Cloud → Credenciales → ID de cliente OAuth (Web). |
| autenticación | `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET` | Opcionales: Facebook no está configurado en este despliegue. |
| autenticación | `APP_REDIRECT_URL` | Adónde vuelve el navegador después de Google, con `?codigo=` o `?error=`. |
| autenticación | `OAUTH_RETORNOS_PERMITIDOS` | Lista de direcciones `?retorno=` aceptadas: la versión web (`localhost:8081`) y el APK (`miapp://auth`). |
| reportes | `GESTION_URL` | Dirección pública de srv-gestion. |
| reportes | `GESTION_TIMEOUT_MS`, `GESTION_REINTENTOS` | Tiempo de espera y reintentos para despertar a gestión. |

## Configuración de Google, Facebook y EmailJS

**Google** (Google Cloud Console → APIs y servicios → Credenciales → cliente OAuth tipo *Aplicación web*):

- URI de redireccionamiento autorizado: `https://nexo-abb-autenticacion.onrender.com/api/auth/google/callback`
- Pantalla de consentimiento: alcances `openid email profile`.
- Páginas públicas: `/privacidad` y `/terminos` (las sirve el mismo servicio).
- `APP_REDIRECT_URL` decide a dónde llega el código:
  - Para probar desde el navegador o Postman: `https://nexo-abb-autenticacion.onrender.com/api/auth/oauth/resultado`. Muestra el código de un solo uso para canjearlo en `POST /api/auth/oauth/token`.
  - Para la app: el enlace profundo de Expo, `exps://kwshy94-dieguito_99-8081.exp.direct/--/auth`.
  - La versión web de la app envía `?retorno=http://localhost:8081/auth`, permitido por `OAUTH_RETORNOS_PERMITIDOS`.
  - El APK instalado envía `?retorno=miapp://auth` (también permitido); Expo Go sigue usando `APP_REDIRECT_URL`.

**Facebook:** el proveedor está implementado (`/api/auth/facebook`), pero este despliegue **no tiene credenciales de Facebook**. Sin `FACEBOOK_APP_ID` y `FACEBOOK_APP_SECRET`, la ruta responde un error controlado (503 «no está configurado»). Si se configura, la URI de retorno es `https://nexo-abb-autenticacion.onrender.com/api/auth/facebook/callback`.

**EmailJS:**

- Servicio de correo: Gmail.
- Plantilla con estas variables: `{{to_email}}` (en *To Email*), `{{to_name}}`, `{{codigo}}`, `{{minutos}}` y `{{app_nombre}}`.
- En **Account → Security → API Settings** elegir *Server-side* (o *Hybrid*); sin eso, EmailJS rechaza los envíos desde el servidor.
- El plan gratuito permite 200 envíos al mes y 1 por segundo.

## Endpoints

Todas las respuestas son JSON (salvo el PDF). Los errores siempre tienen la forma
`{ "error": "mensaje", "detalles": [{ "campo": "...", "mensaje": "..." }] }`.

| Código | Cuándo se usa |
|---|---|
| 400 | Datos inválidos. |
| 401 | Sin token, token inválido o credenciales incorrectas. |
| 403 | Cuenta sin verificar. |
| 404 | El registro o la ruta no existe. |
| 409 | Registro duplicado, o relacionado con otros datos. |
| 500 | Error interno no previsto. |
| 502 / 503 | Un servicio del que se depende no responde. |

### srv-autenticacion (`/api/auth`)

| Método | Ruta | Token | Descripción |
|---|---|---|---|
| GET | `/` | no | Estado del servicio |
| POST | `/api/auth/registro` | no | `{ nombre, correo, password }`: crea la cuenta y envía un código de 6 dígitos por EmailJS (201) |
| POST | `/api/auth/verificar` | no | `{ correo, codigo }`: verifica la cuenta. El código vence y tiene límite de intentos |
| POST | `/api/auth/reenviar-verificacion` | no | `{ correo }`: invalida el código anterior y envía uno nuevo |
| POST | `/api/auth/login` | no | `{ correo, password }` → `{ token, tipo, expiraEn, cuenta }`. Responde 403 si la cuenta no está verificada |
| GET | `/api/auth/perfil` | sí | Datos de la cuenta (nunca el hash) |
| GET | `/api/auth/google` | no | Redirige a Google con `state` (se guarda en la base) |
| GET | `/api/auth/google/callback` | no | Valida el `state`, crea o vincula la cuenta y redirige con `?codigo=` |
| GET | `/api/auth/facebook`, `/facebook/callback` | no | Igual que Google (no configurado en este despliegue) |
| POST | `/api/auth/oauth/token` | no | `{ codigo }`: canjea el código de un solo uso por el JWT |
| GET | `/api/auth/oauth/resultado` | no | Página de prueba que muestra el código recibido |

### srv-gestion (todas las rutas `/api/*` exigen `Authorization: Bearer <JWT>`)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/usuarios` | Personas activas (con edad calculada) |
| GET | `/api/usuarios/completo` | Personas con sus teléfonos y perfiles en una sola respuesta |
| GET, PUT, DELETE | `/api/usuarios/:id` | Detalle con teléfonos y perfiles, edición parcial y borrado lógico (`estado = 0`) |
| POST | `/api/usuarios` | `{ nombre, apellido, fechaNacimiento (AAAA-MM-DD), ciudad }` |
| GET, POST | `/api/telefonos` | Lista; crear con `{ numero, tipo (Celular, Fijo, Trabajo u Otro), usuarioId, activo? }` |
| GET | `/api/telefonos/usuario/:usuarioId` | Teléfonos de una persona |
| GET, PUT, DELETE | `/api/telefonos/:id` | Detalle, edición y borrado |
| GET, POST | `/api/redes-sociales` | Lista; crear con `{ nombre, url }` |
| GET, PUT, DELETE | `/api/redes-sociales/:id` | No se borra una red que todavía tiene perfiles (409) |
| GET, POST | `/api/perfiles-sociales` | Lista; crear con `{ redSocialId, usuarioId, urlPerfil }` |
| GET | `/api/perfiles-sociales/usuario/:usuarioId` | Perfiles de una persona |
| GET, PUT, DELETE | `/api/perfiles-sociales/:redSocialId/:usuarioId` | Clave compuesta |

### srv-reportes

| Método | Ruta | Token | Descripción |
|---|---|---|---|
| GET | `/api/reportes/personas` | sí | PDF (`attachment; filename="reporte_personas_AAAA-MM-DD.pdf"`). Pide los datos a srv-gestion con el mismo token |

**Paquete del PDF:** [`pdfkit`](https://pdfkit.org), que se instala con `npm install pdfkit`.

- El PDF lo dibuja `pdf/GeneradorPdfPersonal.js`; se genera en memoria y se envía directamente, sin guardar archivos en el servidor.
- Si gestión falla, responde un JSON de error, nunca un PDF a medias.
- Hay un ejemplo generado por el sistema desplegado en [docs/reporte_ejemplo.pdf](docs/reporte_ejemplo.pdf).

## Arquitectura por capas

Los tres servicios usan la misma organización. Cada capa tiene una sola responsabilidad:

```text
src/
├── index.js         arranque: valida variables, levanta el servidor y cierra la conexión al apagar
├── app.js           Express: CORS, JSON, rutas y manejo de errores
├── config/          variables de entorno (config.js) y conexión única a PostgreSQL (baseDatos.js)
├── rutas/           URL + método HTTP → controlador
├── middleware/      JWT (autenticacion.js) y errores (errores.js)
├── controladores/   leen y validan la petición, llaman al servicio y responden (sin SQL)
├── servicios/       reglas de negocio y orquestación
├── repositorios/    todo el SQL, siempre con parámetros
├── modelos/         clases de dominio con campos privados (#) que no conocen req ni res
├── validaciones/    reglas reutilizables (correo, contraseña, fechas, URL, ids)
└── utils/           errores HTTP y utilidades (cripto, fechas)
```

| Servicio | Capas y archivos propios |
|---|---|
| srv-autenticacion | `estrategias/` (correo, Google y Facebook), `eventos/` (publicador de eventos), modelos `Cuenta` y `PerfilExterno`, 5 repositorios y 6 servicios (`Cuenta`, `Verificacion`, `Sesion`, `OAuth`, `Vinculacion`, `Correo`) |
| srv-gestion | modelos `Persona`, `Telefono`, `RedSocial` y `PerfilSocial`, un repositorio, un servicio y un controlador por recurso |
| srv-reportes | `clientes/` (cliente HTTP de gestión y sus decoradores), `pdf/GeneradorPdfPersonal.js`, modelo `FichaPersona` y `servicios/ServicioReportes.js`. No tiene repositorios porque no tiene base propia |

El correo de verificación se envía con el paquete **`@emailjs/nodejs`** (`npm install @emailjs/nodejs`).

## Patrones de diseño

| Patrón | Servicio y archivo | Problema que resuelve | Justificación |
|---|---|---|---|
| Strategy | srv-autenticacion · `estrategias/EstrategiaIngreso.js`, `EstrategiaCorreo.js`, `EstrategiaOAuth.js`, `EstrategiaGoogle.js`, `EstrategiaFacebook.js` | Tres formas de iniciar sesión con pasos distintos que deben terminar en el mismo JWT | Todas implementan `autenticar(datos) → Cuenta`. `SesionServicio` no sabe qué método se usa: pide la estrategia y firma el JWT de la cuenta que recibe. |
| Factory Method | srv-autenticacion · `estrategias/fabricaEstrategias.js` | Crear la estrategia correcta según el método pedido, y las rutas OAuth de cada proveedor | `fabrica.crear('google')` devuelve la estrategia. Agregar un proveedor es una línea en la fábrica; las rutas se generan desde `proveedoresOAuth`. |
| Adapter | srv-autenticacion · `estrategias/adaptadoresPerfil.js` y `modelos/PerfilExterno.js` | Google entrega `sub, email, email_verified` y Facebook entrega `id, name, email` | `desdeGoogle()` y `desdeFacebook()` convierten cada respuesta en un `PerfilExterno`, el único formato que conoce `VinculacionServicio`. |
| Observer | srv-autenticacion · `eventos/PublicadorEventos.js` y `eventos/suscripciones.js` | Enviar el correo sin acoplar el registro con EmailJS, y sin que un fallo del correo tumbe el registro | `VerificacionServicio` publica `verificacion.solicitada`. El oyente suscrito envía el correo con `@emailjs/nodejs`. `publicar()` informa si algún oyente falló, sin lanzar el error. |
| Repository | srv-autenticacion y srv-gestion · `repositorios/*.js` | Que los controladores y servicios no tengan SQL | Cada repositorio agrupa las consultas de una tabla con parámetros (`` sql`...${valor}` ``) y devuelve modelos (`Cuenta`, `Persona`, ...). |
| Singleton | srv-autenticacion y srv-gestion · `config/baseDatos.js` (clase `BaseDatos`) | Abrir varios pools de conexión y superar el límite del pooler de Supabase | `BaseDatos.obtener()` crea el pool una sola vez (campo estático privado `#instancia`) y todos los repositorios lo comparten. `BaseDatos.cerrar()` lo cierra al apagar. |
| Facade | srv-reportes · `servicios/ServicioReportes.js` (`generarReporte`) | Generar el reporte implica pedir datos a gestión, convertirlos, calcular totales y dibujar el PDF | El controlador llama solo a `generarReporte({ token, solicitante })`, que coordina el cliente, el modelo `FichaPersona` y `GeneradorPdfPersonal`. |
| Decorator | srv-reportes · `clientes/decoradores.js` (`conReintentos`, `conTiempos`) | En Render gratis, gestión puede estar dormido (502, 503, 504 o tiempo agotado) | Envuelve `ClienteGestion` sin modificarlo: agrega reintentos con espera creciente y registro de tiempos. Si no lo logra, responde 503 claro. |

## Seguridad

- Contraseñas con **scrypt** y sal (las cuentas anteriores con bcrypt siguen funcionando).
- El código de verificación, el `state` de OAuth y el código de intercambio se guardan como **HMAC-SHA256**, nunca en claro. Vencen, son de un solo uso y el código de verificación tiene límite de intentos.
- JWT **HS256** con `sub`, `correo` y vencimiento configurable. El JWT nunca viaja en la URL: el navegador recibe un código de un solo uso.
- Todas las consultas SQL usan parámetros (`` sql`...${valor}` `` o `$1`).
- El cliente nunca recibe la traza ni el SQL: el detalle se registra en el servidor.
- `.env` y `node_modules` están excluidos por `.gitignore`. Los `.env.example` no tienen secretos.

## Pruebas (Postman)

La colección [postman/nexo-abb.postman_collection.json](postman/nexo-abb.postman_collection.json) apunta a las direcciones desplegadas.

- Variables: `authUrl`, `gestionUrl`, `reportesUrl` y `token`. El login guarda `token` automáticamente.
- Tiene casos correctos y de error (400, 401, 403, 404 y 409), con pruebas automáticas.

| Carpeta | Contenido |
|---|---|
| 00 | Estado de los servicios y ruta inexistente |
| 01 | Login, perfil y errores de autenticación |
| 02 | Registro y verificación por correo (manual: el código llega al correo) |
| 03 | Google (manual, en el navegador) |
| 04 – 07 | CRUD de personas, redes sociales, teléfonos y perfiles sociales |
| 08 | Reporte PDF |
| 09 | Limpieza de lo creado |

Para ejecutarla:

- **En Postman:** importar la colección y la plantilla de entorno, poner `correo` y `password` de una cuenta verificada, y elegir **Run collection**.
- **Por consola:** este script corre las carpetas automáticas con newman y genera las páginas de `docs/evidencias/pruebas/` (sin contraseña, token ni correo) y `docs/reporte_ejemplo.pdf`:

```powershell
powershell -ExecutionPolicy Bypass -File postman\ejecutar-pruebas.ps1
```

La cuenta de prueba verificada se entrega al instructor por un medio privado; no está en el repositorio.

## Evidencias

Están en [docs/evidencias/](docs/evidencias/). Ver el índice en [docs/evidencias/README.md](docs/evidencias/README.md).
