# Desplegar los 3 microservicios ABB en tu cuenta de Render

`render.yaml` crea `nexo-abb-autenticacion`, `nexo-abb-gestion` y `nexo-abb-reportes` (plan Free, Oregon).
El `JWT_SECRET` lo genera Render y lo comparten los 3 servicios (grupo `nexo-abb-compartido`).

## 1. Subir el código a GitHub

1. En GitHub: **New repository** → nombre `nexo-abb-backend` → **Private** → sin README → **Create**.
2. En esta carpeta (`D:\Project_Final\backend`), con la URL que te da GitHub:

```powershell
git remote add origin https://github.com/<tu-usuario>/nexo-abb-backend.git
git push -u origin main
```

## 2. Crear el Blueprint

Render → **New** → **Blueprint** → conecta GitHub → elige `nexo-abb-backend` → Render lee `render.yaml`.

Te pedirá los valores secretos (cópialos de `abb-srv-*` → Environment en la otra cuenta):

| Servicio | Variable | De dónde sale |
|---|---|---|
| autenticacion | `DATABASE_URL` | Supabase → Connect → Session pooler (5432) |
| gestion | `DATABASE_URL` | La misma cadena de Supabase |
| autenticacion | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google Cloud → APIs y servicios → Credenciales |
| autenticacion | `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY` | Panel de EmailJS |

Pulsa **Apply** y espera a que los 3 queden en **Live**.

> Si Render no pudo usar el nombre `nexo-abb-gestion` y le puso otra dirección, cambia `GESTION_URL`
> en `nexo-abb-reportes` → Environment.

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

Reinicia con `npm run tunnel -- -c`.

`APP_REDIRECT_URL` ya viene en el Blueprint con el túnel fijo:
`exps://kwshy94-dieguito_99-8081.exp.direct/--/auth`.

## Comprobar

```powershell
curl.exe -s https://nexo-abb-autenticacion.onrender.com/
curl.exe -s -D - -o NUL "https://nexo-abb-autenticacion.onrender.com/api/auth/google/callback?state=x&code=y"
```

La segunda debe mostrar `location: exps://kwshy94-dieguito_99-8081.exp.direct/--/auth?error=estado_invalido...`.
