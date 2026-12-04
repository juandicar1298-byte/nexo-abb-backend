'use strict';

const EstrategiaOAuth = require('./EstrategiaOAuth');
const { AdaptadorPerfilGoogle } = require('../adaptadores/AdaptadoresPerfil');
const { solicitarJsonProveedor } = require('../utils/http');
const entorno = require('../config/entorno');

const URL_AUTORIZACION = 'https://accounts.google.com/o/oauth2/v2/auth';
const URL_TOKEN = 'https://oauth2.googleapis.com/token';
const URL_PERFIL = 'https://openidconnect.googleapis.com/v1/userinfo';

/** Estrategia de ingreso con Google (OAuth 2.0 / OpenID Connect). */
class EstrategiaGoogle extends EstrategiaOAuth {
  constructor(opciones = {}) {
    super('google', { nombreProveedor: 'Google', adaptador: new AdaptadorPerfilGoogle(), ...opciones });
    this.config = entorno.oauth.google;
  }

  get configurada() {
    return Boolean(this.config.clientId && this.config.clientSecret && this.config.callbackUrl);
  }

  urlAutorizacion(state) {
    this.asegurarConfigurada();
    const url = new URL(URL_AUTORIZACION);
    url.search = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: this.config.callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      access_type: 'online',
      prompt: 'select_account',
    }).toString();
    return url.toString();
  }

  async intercambiarCodigo(code) {
    const datos = await solicitarJsonProveedor(
      URL_TOKEN,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body: new URLSearchParams({
          code,
          client_id: this.config.clientId,
          client_secret: this.config.clientSecret,
          redirect_uri: this.config.callbackUrl,
          grant_type: 'authorization_code',
        }).toString(),
      },
      'Google'
    );
    return datos.access_token;
  }

  async obtenerPerfil(accessToken) {
    return solicitarJsonProveedor(
      URL_PERFIL,
      { headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' } },
      'Google'
    );
  }
}

module.exports = EstrategiaGoogle;
