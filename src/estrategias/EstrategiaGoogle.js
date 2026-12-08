'use strict';

const EstrategiaOAuth = require('./EstrategiaOAuth');
const config = require('../config/config');
const { pedir } = require('./peticion');
const { desdeGoogle } = require('./adaptadoresPerfil');

/** Google: pide solo openid email profile. */
class EstrategiaGoogle extends EstrategiaOAuth {
  get id() { return 'google'; }
  get nombre() { return 'Google'; }

  // eslint-disable-next-line class-methods-use-this
  listo() {
    return Boolean(config.oauth.google.clientId && config.oauth.google.clientSecret);
  }

  // eslint-disable-next-line class-methods-use-this
  urlAutorizacion(state) {
    const g = config.oauth.google;
    const params = new URLSearchParams({
      client_id: g.clientId,
      redirect_uri: g.callback,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
  }

  // eslint-disable-next-line class-methods-use-this
  async obtenerPerfil(code) {
    const g = config.oauth.google;
    const token = await pedir('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({
        code, client_id: g.clientId, client_secret: g.clientSecret, redirect_uri: g.callback, grant_type: 'authorization_code',
      }),
    }, 'Google');
    const perfil = await pedir('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${token.access_token}`, Accept: 'application/json' },
    }, 'Google');
    return desdeGoogle(perfil); // Adapter
  }
}

module.exports = EstrategiaGoogle;
