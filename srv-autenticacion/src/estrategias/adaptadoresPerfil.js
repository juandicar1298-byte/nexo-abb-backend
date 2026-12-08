'use strict';

const PerfilExterno = require('../modelos/PerfilExterno');

/*
 * Patrón Adapter: Google y Facebook devuelven el perfil con formatos distintos
 * (sub/email/email_verified/name vs id/email/name). Cada adaptador lo convierte a
 * PerfilExterno, el único formato que conoce el resto del servicio.
 */

function desdeGoogle(p) {
  return new PerfilExterno({
    proveedor: 'google',
    id: p.sub,
    correo: p.email,
    nombre: p.name || [p.given_name, p.family_name].filter(Boolean).join(' '),
    correoVerificado: p.email_verified === true || p.email_verified === 'true',
  });
}

/** Facebook solo entrega correos ya confirmados; si no hay correo, llega vacío. */
function desdeFacebook(p) {
  return new PerfilExterno({
    proveedor: 'facebook',
    id: p.id,
    correo: p.email,
    nombre: p.name,
    correoVerificado: Boolean(p.email),
  });
}

module.exports = { desdeGoogle, desdeFacebook };
