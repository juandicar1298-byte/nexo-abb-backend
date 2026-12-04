'use strict';

const entorno = require('../config/entorno');
const logger = require('./logger');
const { ErrorOAuth } = require('./errores');

/**
 * Petición HTTPS a un proveedor OAuth con tiempo límite.
 * Cualquier fallo de red, timeout o respuesta no exitosa se convierte en
 * ErrorOAuth controlado; el detalle técnico solo va al log.
 */
async function solicitarJsonProveedor(url, opciones, nombreProveedor) {
  let respuesta;
  try {
    respuesta = await fetch(url, { ...opciones, signal: AbortSignal.timeout(entorno.oauth.timeoutMs) });
  } catch (error) {
    logger.error(`No hubo respuesta de ${nombreProveedor}`, error.message);
    throw new ErrorOAuth('proveedor_no_disponible', `${nombreProveedor} no respondió. Intenta de nuevo`, 503);
  }

  let cuerpo = null;
  try {
    cuerpo = await respuesta.json();
  } catch {
    cuerpo = null;
  }

  if (!respuesta.ok || !cuerpo) {
    logger.error(`${nombreProveedor} respondió ${respuesta.status}`, cuerpo?.error || cuerpo);
    throw new ErrorOAuth(
      'error_proveedor',
      `${nombreProveedor} rechazó la solicitud de inicio de sesión. Intenta de nuevo`,
      502
    );
  }
  return cuerpo;
}

module.exports = { solicitarJsonProveedor };
