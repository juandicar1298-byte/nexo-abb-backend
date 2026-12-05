'use strict';

const config = require('./config');
const { http } = require('./errores');

const API = 'https://api.emailjs.com/api/v1.0/email/send';

const configurado = () => Object.values(config.emailjs).every(Boolean);

/**
 * Envía el código de verificación con la API REST de EmailJS.
 * La plantilla de EmailJS usa: to_email, to_name, codigo, minutos y app_nombre.
 * En EmailJS > Account > Security debe estar activo "Allow EmailJS API for non-browser applications".
 */
async function enviarCodigo({ correo, nombre, codigo, minutos }) {
  if (!configurado()) {
    // En tu PC (sin NODE_ENV=production) el código se muestra en la consola para poder probar
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[correo] (modo local, sin EmailJS) código para ${correo}: ${codigo} · vence en ${minutos} min`);
      return;
    }
    throw http.noDisponible('El envío de correos no está configurado en el servidor');
  }
  const { serviceId, templateId, publicKey, privateKey } = config.emailjs;
  let respuesta;
  try {
    respuesta = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        accessToken: privateKey,
        template_params: { to_email: correo, to_name: nombre, codigo, minutos: String(minutos), app_nombre: 'Gestión de Personal' },
      }),
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    console.error('[correo] EmailJS no respondió:', error.message);
    throw http.externo('No se pudo enviar el correo de verificación. Solicita el reenvío en unos minutos');
  }
  if (!respuesta.ok) {
    console.error('[correo] EmailJS respondió', respuesta.status, (await respuesta.text().catch(() => '')).slice(0, 200));
    throw http.externo('No se pudo enviar el correo de verificación. Solicita el reenvío en unos minutos');
  }
}

module.exports = { enviarCodigo, configurado };
