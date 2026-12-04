# Backend: 3 microservicios (Node.js + Express + PostgreSQL)

| Servicio | Puerto local | Rutas | Base de datos |
|---|---|---|---|
| `srv-autenticacion` | 3001 | `/api/auth/*`: registro, verificación por correo (EmailJS), login, Google, Facebook, perfil | esquema `authentication` |
| `srv-gestion` | 3000 | `/api/usuarios`, `/api/telefonos`, `/api/redes-sociales`, `/api/perfiles-sociales` | esquema `personal_management` |
| `srv-reportes` | 3002 | `GET /api/reportes/personas` → PDF | ninguna: consulta a srv-gestion por HTTP |

- Todos responden errores con el formato `{ "error": "mensaje", "detalles": [{ "campo", "mensaje" }] }`.
- El JWT (HS256) lo firma srv-autenticacion y lo validan los otros dos con el mismo `JWT_SECRET`.
- Contraseñas con scrypt y sal; los códigos de verificación, el `state` de OAuth y el código de un solo uso
  se guardan como HMAC-SHA256, nunca en claro.
- OAuth: el callback redirige a `APP_REDIRECT_URL?codigo=...` y la app canjea el código en
  `POST /api/auth/oauth/token`. El JWT nunca viaja en la URL.

## Ejecutar en local

```powershell
cd srv-autenticacion; copy .env.example .env; npm install; npm run dev
```

(igual para `srv-gestion` y `srv-reportes`). La base se crea con `schema.sql`.

## Desplegar

Ver [DEPLOY_RENDER.md](DEPLOY_RENDER.md) (Blueprint de Render en `render.yaml`).
