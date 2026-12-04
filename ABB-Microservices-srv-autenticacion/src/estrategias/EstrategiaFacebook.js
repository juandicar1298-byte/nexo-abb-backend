'use strict';

const crypto = require('node:crypto');
const EstrategiaOAuth = require('./EstrategiaOAuth');
const { AdaptadorPerfilFacebook } = require('../adaptadores/AdaptadoresPerfil');
const { solicitarJsonProveedor } = require('../utils/http');
const entorno = require('../config/entorno');

/** Estrategia de ingreso con Facebook (OAuth 2.0, Graph API). */
class EstrategiaFacebook extends EstrategiaOAuth {
  constructor(opciones = {}) {
    super('facebook', { nombreProveedor: 'Facebook', adaptador: new AdaptadorPerfilFacebook(), ...opciones });
    this.config = entorno.oauth.facebook;
  }

  get configurada() {
    return Boolean(this.config.appId && this.config.appSecret && this.config.callbackUrl);
  }

  urlAutorizacion(state) {
    this.asegurarConfigurada();
    const url = new URL(`https://www.facebook.com/${this.config.versionGraph}/dialog/oauth`);
    url.search = new URLSearchParams({
      client_id: this.config.appId,
      redirect_uri: this.config.callbackUrl,
      response_type: 'code',
      scope: 'email,public_profile',
      state,
    }).toString();
    return url.toString();
  }

  async intercambiarCodigo(code) {
    const url = new URL(`https://graph.facebook.com/${this.config.versionGraph}/oauth/access_token`);
    url.search = new URLSearchParams({
      client_id: this.config.appId,
      client_secret: this.config.appSecret,
      redirect_uri: this.config.callbackUrl,
      code,
    }).toString();
    const datos = await solicitarJsonProveedor(url, { headers: { Accept: 'application/json' } }, 'Facebook');
    return datos.access_token;
  }

  async obtenerPerfil(accessToken) {
    const url = new URL(`https://graph.facebook.com/${this.config.versionGraph}/me`);
    url.search = new URLSearchParams({
      fields: 'id,name,email',
      access_token: accessToken,
      // Prueba de que la llamada viene del servidor que conoce el secreto de la app
      appsecret_proof: crypto.createHmac('sha256', this.config.appSecret).update(accessToken).digest('hex'),
    }).toString();
    return solicitarJsonProveedor(url, { headers: { Accept: 'application/json' } }, 'Facebook');
  }
}

module.exports = EstrategiaFacebook;
