'use strict';

const PerfilOAuth = require('./PerfilOAuth');

/**
 * Patrón Adapter: Google y Facebook devuelven el perfil con formatos
 * distintos. Cada adaptador lo convierte al formato único PerfilOAuth.
 *
 *  Google (OpenID userinfo): { sub, email, email_verified, name, given_name }
 *  Facebook (Graph /me):     { id, email?, name }
 */
class AdaptadorPerfilGoogle {
  adaptar(perfilGoogle) {
    return new PerfilOAuth({
      proveedor: 'google',
      proveedorId: perfilGoogle.sub,
      correo: perfilGoogle.email,
      nombre: perfilGoogle.name || [perfilGoogle.given_name, perfilGoogle.family_name].filter(Boolean).join(' '),
      correoVerificado: perfilGoogle.email_verified === true || perfilGoogle.email_verified === 'true',
    });
  }
}

class AdaptadorPerfilFacebook {
  adaptar(perfilFacebook) {
    return new PerfilOAuth({
      proveedor: 'facebook',
      proveedorId: perfilFacebook.id,
      correo: perfilFacebook.email,
      nombre: perfilFacebook.name,
      // Facebook solo entrega correos confirmados por el usuario
      correoVerificado: Boolean(perfilFacebook.email),
    });
  }
}

module.exports = { AdaptadorPerfilGoogle, AdaptadorPerfilFacebook };
