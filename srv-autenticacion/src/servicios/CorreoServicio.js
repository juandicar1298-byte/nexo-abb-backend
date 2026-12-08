'use strict';

const emailjs = require('@emailjs/nodejs');
const config = require('../config/config');
const { http } = require('../utils/errores');

const configurado = () => Object.values(config.emailjs).every(Boolean);

/**
 * Envía el código de verificación desde el backend con el paquete @emailjs/nodejs.
 * La plantilla de EmailJS usa: to_email, to_name, codigo, minutos y app_nombre.
 * En EmailJS > Account > Security > API Settings debe estar elegido "Server-side" (o "Hybrid").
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
  try {
    await emailjs.send(
      serviceId,
      templateId,
      { to_email: correo, to_name: nombre, codigo, minutos: String(minutos), app_nombre: 'Gestión de Personal' },
      { publicKey, privateKey },
    );
  } catch (error) {
    // EmailJSResponseStatus trae status y text; el detalle queda solo en el log del servidor
    console.error('[correo] EmailJS no envió el correo:', error?.status ?? '', error?.text ?? error?.message ?? error);
    throw http.externo('No se pudo enviar el correo de verificación. Solicita el reenvío en unos minutos');
  }
}

module.exports = { enviarCodigo, configurado };
