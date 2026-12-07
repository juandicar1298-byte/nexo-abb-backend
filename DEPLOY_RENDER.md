# Desplegar el backend en tu cuenta de Render

`render.yaml` crea `nexo-abb-autenticacion`, `nexo-abb-gestion` y `nexo-abb-reportes` (plan Free, Oregon).
Render genera el `JWT_SECRET` y lo comparten los 3 servicios (grupo `nexo-abb-compartido`).

## 0. Base de datos

Se usa la misma base de Supabase (esquemas `authentication` y `personal_management`), así se conservan
las cuentas y las personas que ya existen. Si la base es nueva, corre `schema.sql` en Supabase → SQL Editor
(es idempotente: no borra nada si las tablas ya existen).

Si la base la creó la versión anterior del backend (columnas `creada_en`, `nombres`, `telefono.activo`,
tablas `oauth_state` y `codigo_oauth`), corre **una sola vez** `migraciones/001_alinear_supabase.sql`:
renombra lo necesario sin perder datos. Las contraseñas bcrypt de esa versión siguen sirviendo para entrar.

## 1. Subir el código a GitHub

1. En GitHub: **New repository** → `nexo-abb-backend` → **Private** → sin README → **Create**.
2. En `D:\Project_Final\backend`:

```powershell
git remote add origin https://github.com/<tu-usuario>/nexo-abb-backend.git
git push -u origin main
```

## 2. Crear el Blueprint

Render → **New** → **Blueprint** → conecta GitHub → elige `nexo-abb-backend`. Render te pedirá:

| Servicio | Variable | De dónde sale |
|---|---|---|
| autenticacion | `DATABASE_URL` | Supabase → Connect → Session pooler (5432) |
| gestion | `DATABASE_URL` | La misma cadena de Supabase |
| autenticacion | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google Cloud → APIs y servicios → Credenciales |
| autenticacion | `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY` | Panel de EmailJS |

Pulsa **Deploy Blueprint** y espera a que los 3 queden en **Live**.

> EmailJS: en **Account → Security → API Settings** elige *Server-side* (o *Hybrid*) y guarda;
> sin eso EmailJS rechaza los envíos que hace el servidor.

> Si Render no pudo usar el nombre `nexo-abb-gestion`, cambia `GESTION_URL` en `nexo-abb-reportes` → Environment.

## 3. Google Cloud Console

Credenciales → tu cliente OAuth → **URIs de redireccionamiento autorizados** → agrega:

```
https://nexo-abb-autenticacion.onrender.com/api/auth/google/callback
```

## 4. Apuntar el frontend

En `D:\Project_Final\frontend\.env`:

```env
EXPO_PUBLIC_AUTH_URL=https://nexo-abb-autenticacion.onrender.com/api/
EXPO_PUBLIC_GESTION_URL=https://nexo-abb-gestion.onrender.com/api/
EXPO_PUBLIC_REPORTES_URL=https://nexo-abb-reportes.onrender.com/api/
```

Reinicia con `npm run tunnel -- -c`. `APP_REDIRECT_URL` ya viene en el Blueprint con el túnel fijo
(`exps://kwshy94-dieguito_99-8081.exp.direct/--/auth`).

## Comprobar

```powershell
curl.exe -s https://nexo-abb-autenticacion.onrender.com/
curl.exe -s -D - -o NUL "https://nexo-abb-autenticacion.onrender.com/api/auth/google/callback?state=x&code=y"
```

La segunda debe mostrar `location: exps://kwshy94-dieguito_99-8081.exp.direct/--/auth?error=estado_invalido...`.
