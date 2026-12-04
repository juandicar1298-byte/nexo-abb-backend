'use strict';

const emailjs = require('@emailjs/nodejs');
const entorno = require('../config/entorno');
const logger = require('../utils/logger');
const { ErrorServicioExterno, ErrorServicioNoDisponible } = require('../utils/errores');

/**
 * Envío de correos con EmailJS desde el backend (paquete @emailjs/nodejs).
 * La app móvil nunca envía este correo ni conoce las llaves.
 */
class CorreoServicio {
  get configurado() {
    const { serviceId, templateId, publicKey, privateKey } = entorno.emailjs;
    return Boolean(serviceId && templateId && publicKey && privateKey);
  }

  async enviarCodigoVerificacion({ correo, nombre, codigo, minutos }) {
    if (!this.configurado) {
      throw new ErrorServicioNoDisponible('El envío de correos no está configurado en el servidor');
    }
    const { serviceId, templateId, publicKey, privateKey } = entorno.emailjs;
    try {
      await emailjs.send(
        serviceId,
        templateId,
        {
          to_email: correo,
          to_name: nombre,
          codigo,
          minutos: String(minutos),
          app_nombre: 'Gestión de Personal',
        },
        { publicKey, privateKey }
      );
      logger.info(`Correo de verificación enviado a la cuenta ${correo.replace(/(^.).*(@.*$)/, '$1***$2')}`);
    } catch (error) {
      // EmailJS lanza { status, text }; el detalle queda en el log, no en la respuesta
      logger.error('EmailJS no pudo enviar el correo de verificación', {
        status: error?.status,
        text: error?.text || error?.message,
      });
      throw new ErrorServicioExterno(
        'No se pudo enviar el correo de verificación. Solicita el reenvío en unos minutos'
      );
    }
  }
}

module.exports = new CorreoServicio();
