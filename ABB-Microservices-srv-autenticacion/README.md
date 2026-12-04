# srv-autenticacion

Microservicio de autenticación del proyecto **Gestión de Personal** (rama `srv-autenticacion`, puerto local `3001`, esquema `authentication`).

- Registro con correo y verificación por **código de 6 dígitos** enviado con **EmailJS** desde el backend (`@emailjs/nodejs`): vence en 15 min, máximo 5 intentos, un solo uso, guardado como hash; el reenvío invalida el código anterior.
- Inicio de sesión con correo y contraseña (`crypto.scrypt` con sal).
- Inicio de sesión con **Google** y **Facebook** (OAuth 2.0, Authorization Code, `state` aleatorio guardado en BD, una cuenta por correo, código de un solo uso de 5 min en la redirección).
- Emite el **JWT HS256** (id, correo, vencimiento) que verifican srv-gestion y srv-reportes.

```bash
npm install
cp .env.example .env   # completar valores
npm start
```

| Método y ruta | Descripción |
|---|---|
| `GET /` | Estado del servicio |
| `POST /api/auth/registro` | Registro (`correo`, `password`, `nombre`) |
| `POST /api/auth/verificar` | Verificación (`correo`, `codigo`) |
| `POST /api/auth/reenviar-verificacion` | Reenvío del código (`correo`) |
| `POST /api/auth/login` | Login con correo (`correo`, `password`) |
| `GET /api/auth/google` · `GET /api/auth/google/callback` | OAuth con Google |
| `GET /api/auth/facebook` · `GET /api/auth/facebook/callback` | OAuth con Facebook |
| `POST /api/auth/oauth/token` | Canje del código de un solo uso por el JWT (`codigo`) |
| `GET /api/auth/oauth/resultado` | Muestra el código recibido (pruebas sin la app) |
| `GET /api/auth/perfil` | Datos de la cuenta autenticada (requiere token) |

Patrones: Strategy, Factory Method, Adapter, Observer, Repository, Singleton. Documentación completa en el `README.md` de la rama `main`.
