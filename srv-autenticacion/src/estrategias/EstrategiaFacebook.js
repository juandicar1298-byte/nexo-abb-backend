'use strict';

const crypto = require('node:crypto');
const EstrategiaOAuth = require('./EstrategiaOAuth');
const config = require('../config/config');
const { pedir } = require('./peticion');
const { desdeFacebook } = require('./adaptadoresPerfil');

/** Facebook: pide solo email y public_profile; firma las llamadas con appsecret_proof. */
class EstrategiaFacebook extends EstrategiaOAuth {
  get id() { return 'facebook'; }
  get nombre() { return 'Facebook'; }

  // eslint-disable-next-line class-methods-use-this
  listo() {
    return Boolean(config.oauth.facebook.appId && config.oauth.facebook.appSecret);
  }

  // eslint-disable-next-line class-methods-use-this
  urlAutorizacion(state) {
    const f = config.oauth.facebook;
    const params = new URLSearchParams({
      client_id: f.appId, redirect_uri: f.callback, response_type: 'code', scope: 'email,public_profile', state,
    });
    return `https://www.facebook.com/${f.version}/dialog/oauth?${params}`;
  }

  // eslint-disable-next-line class-methods-use-this
  async obtenerPerfil(code) {
    const f = config.oauth.facebook;
    const base = `https://graph.facebook.com/${f.version}`;
    const token = await pedir(`${base}/oauth/access_token?${new URLSearchParams({
      client_id: f.appId, client_secret: f.appSecret, redirect_uri: f.callback, code,
    })}`, { headers: { Accept: 'application/json' } }, 'Facebook');
    const prueba = crypto.createHmac('sha256', f.appSecret).update(token.access_token).digest('hex');
    const perfil = await pedir(`${base}/me?${new URLSearchParams({
      fields: 'id,name,email', access_token: token.access_token, appsecret_proof: prueba,
    })}`, { headers: { Accept: 'application/json' } }, 'Facebook');
    return desdeFacebook(perfil); // Adapter
  }
}

module.exports = EstrategiaFacebook;
