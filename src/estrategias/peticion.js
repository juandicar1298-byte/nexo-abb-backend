'use strict';

const config = require('../config/config');
const { ErrorOAuth } = require('../utils/errores');

/** fetch a un proveedor OAuth con tiempo límite; los fallos se convierten en ErrorOAuth claros. */
async function pedir(url, opciones, nombre) {
  let respuesta;
  try {
    respuesta = await fetch(url, { ...opciones, signal: AbortSignal.timeout(config.oauth.timeoutMs) });
  } catch {
    throw new ErrorOAuth('proveedor_no_disponible', `${nombre} no respondió. Intenta de nuevo`, 503);
  }
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok || !datos) {
    console.error(`[oauth] ${nombre} respondió ${respuesta.status}`, datos?.error?.message || datos?.error || '');
    throw new ErrorOAuth('error_proveedor', `${nombre} rechazó la solicitud de inicio de sesión. Intenta de nuevo`, 502);
  }
  return datos;
}

module.exports = { pedir };
