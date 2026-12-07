'use strict';

/*
 * Páginas públicas que Google exige para publicar el inicio de sesión con Google:
 * política de privacidad y condiciones del servicio.
 */

const pagina = (titulo, cuerpo) => `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo} · Gestión de Personal</title>
<style>body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:720px;margin:40px auto;padding:0 20px;line-height:1.6;color:#16181D}
h1{font-size:1.6rem}h2{font-size:1.1rem;margin-top:1.6rem}small{color:#6B7079}</style></head>
<body><h1>${titulo}</h1>${cuerpo}<p><small>Gestión de Personal · proyecto académico · última actualización: diciembre de 2026</small></p></body></html>`;

const privacidad = pagina('Política de privacidad', `
<p>Gestión de Personal es una aplicación académica para administrar el personal de un equipo: personas, teléfonos y perfiles en redes sociales.</p>
<h2>Qué datos usamos</h2>
<p>Para crear tu cuenta guardamos tu nombre y tu correo electrónico. Si entras con correo y contraseña, la contraseña se guarda cifrada (nunca en claro).
Si entras con Google o Facebook, solo recibimos tu nombre, tu correo y el identificador de tu cuenta en ese proveedor; no recibimos tu contraseña ni accedemos a otros datos de tu cuenta.</p>
<h2>Para qué los usamos</h2>
<p>Únicamente para identificarte al iniciar sesión y enviarte el código de verificación de tu correo. No vendemos, compartimos ni usamos tus datos con fines publicitarios.</p>
<h2>Dónde se guardan</h2>
<p>En una base de datos PostgreSQL privada. Las sesiones usan tokens firmados que vencen después de unas horas.</p>
<h2>Tus derechos</h2>
<p>Puedes pedir que se eliminen tu cuenta y tus datos escribiendo al correo de soporte que aparece en la pantalla de inicio de sesión con Google.</p>`);

const terminos = pagina('Condiciones del servicio', `
<p>Gestión de Personal es un proyecto académico que se ofrece tal cual, sin garantías de disponibilidad.</p>
<p>Al usarla te comprometes a registrar solo información que tengas permiso de guardar y a no intentar acceder a cuentas que no son tuyas.</p>
<p>El servicio puede cambiar o dejar de estar disponible en cualquier momento.</p>`);

function registrarPaginas(app) {
  app.get('/privacidad', (req, res) => res.type('html').send(privacidad));
  app.get('/terminos', (req, res) => res.type('html').send(terminos));
}

module.exports = { registrarPaginas };
