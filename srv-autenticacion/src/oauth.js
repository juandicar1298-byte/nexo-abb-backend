'use strict';

const crypto = require('node:crypto');
const config = require('./config');
const repo = require('./repositorio');
const seg = require('./seguridad');
const servicios = require('./servicios');
const { ErrorOAuth, ErrorHttp } = require('./errores');

/**
 * OAuth 2.0 Authorization Code con Google y Facebook.
 *  1. iniciar(): guarda el hash de un "state" aleatorio y devuelve la URL del proveedor.
 *  2. callback(): valida el state, obtiene el perfil, crea o vincula la cuenta y
 *     redirige a APP_REDIRECT_URL?codigo=... (el JWT nunca va en la URL).
 */

async function pedirJson(url, opciones, nombre) {
  let respuesta;
  try {
    respuesta = await fetch(url, { ...opciones, signal: AbortSignal.timeout(config.oauth.timeoutMs) });
  } catch {
    throw new ErrorOAuth('proveedor_no_disponible', `${nombre} no respondió. Intenta de nuevo`, 503);
  }
  const datos = await respuesta.json().catch(() => null);
  if (!respuesta.ok || !datos) {
    console.error(`[oauth] ${nombre} respondió ${respuesta.status}`, datos?.error || '');
    throw new ErrorOAuth('error_proveedor', `${nombre} rechazó la solicitud de inicio de sesión. Intenta de nuevo`, 502);
  }
  return datos;
}

const google = {
  id: 'google',
  nombre: 'Google',
  get cfg() { return config.oauth.google; },
  get configurado() { return Boolean(this.cfg.clientId && this.cfg.clientSecret); },

  urlAutorizacion(state) {
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.search = new URLSearchParams({
      client_id: this.cfg.clientId,
      redirect_uri: this.cfg.callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      access_type: 'online',
      prompt: 'select_account',
    }).toString();
    return url.toString();
  },

  async perfil(code) {
    const token = await pedirJson('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({
        code,
        client_id: this.cfg.clientId,
        client_secret: this.cfg.clientSecret,
        redirect_uri: this.cfg.callbackUrl,
        grant_type: 'authorization_code',
      }).toString(),
    }, this.nombre);
    const p = await pedirJson('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${token.access_token}`, Accept: 'application/json' },
    }, this.nombre);
    return {
      proveedorId: p.sub,
      correo: p.email,
      nombre: p.name || [p.given_name, p.family_name].filter(Boolean).join(' '),
      correoVerificado: p.email_verified === true || p.email_verified === 'true',
    };
  },
};

const facebook = {
  id: 'facebook',
  nombre: 'Facebook',
  get cfg() { return config.oauth.facebook; },
  get configurado() { return Boolean(this.cfg.appId && this.cfg.appSecret); },

  urlAutorizacion(state) {
    const url = new URL(`https://www.facebook.com/${this.cfg.version}/dialog/oauth`);
    url.search = new URLSearchParams({
      client_id: this.cfg.appId,
      redirect_uri: this.cfg.callbackUrl,
      response_type: 'code',
      scope: 'email,public_profile',
      state,
    }).toString();
    return url.toString();
  },

  async perfil(code) {
    const urlToken = new URL(`https://graph.facebook.com/${this.cfg.version}/oauth/access_token`);
    urlToken.search = new URLSearchParams({
      client_id: this.cfg.appId,
      client_secret: this.cfg.appSecret,
      redirect_uri: this.cfg.callbackUrl,
      code,
    }).toString();
    const { access_token: accessToken } = await pedirJson(urlToken, { headers: { Accept: 'application/json' } }, this.nombre);

    const urlPerfil = new URL(`https://graph.facebook.com/${this.cfg.version}/me`);
    urlPerfil.search = new URLSearchParams({
      fields: 'id,name,email',
      access_token: accessToken,
      appsecret_proof: crypto.createHmac('sha256', this.cfg.appSecret).update(accessToken).digest('hex'),
    }).toString();
    const p = await pedirJson(urlPerfil, { headers: { Accept: 'application/json' } }, this.nombre);
    return { proveedorId: p.id, correo: p.email, nombre: p.name, correoVerificado: Boolean(p.email) };
  },
};

const PROVEEDORES = { google, facebook };

function proveedorConfigurado(id) {
  const proveedor = PROVEEDORES[id];
  if (!proveedor.configurado) {
    throw new ErrorOAuth('no_configurado', `El inicio de sesión con ${proveedor.nombre} no está configurado en el servidor`, 503);
  }
  return proveedor;
}

/**
 * Una cuenta por correo:
 *  - identidad ya vinculada -> esa cuenta
 *  - correo existente -> se vincula (si no estaba verificada, se verifica y se borra su contraseña)
 *  - correo nuevo -> cuenta verificada sin contraseña
 */
async function resolverCuenta(proveedor, perfil) {
  if (!perfil.correo) {
    throw new ErrorOAuth('sin_correo', `Tu cuenta de ${proveedor.nombre} no compartió un correo electrónico. ` +
      'Autoriza el permiso de correo o regístrate con tu correo y contraseña');
  }
  if (!perfil.correoVerificado) {
    throw new ErrorOAuth('correo_no_verificado', `El correo de tu cuenta de ${proveedor.nombre} no está verificado por el proveedor`);
  }
  const correo = String(perfil.correo).trim().toLowerCase();
  const nombre = (perfil.nombre || correo.split('@')[0]).trim().slice(0, 100);

  return repo.sql.begin(async (tx) => {
    const vinculadaId = await repo.identidades.cuentaId(proveedor.id, String(perfil.proveedorId), tx);
    if (vinculadaId) return repo.cuentas.porId(vinculadaId, tx);

    let cuenta = await repo.cuentas.porCorreo(correo, tx);
    if (cuenta && !cuenta.verificada) {
      await repo.cuentas.verificarSinPassword(cuenta.id, tx);
      await repo.codigosVerificacion.invalidarPendientes(cuenta.id, tx);
    }
    if (!cuenta) cuenta = await repo.cuentas.crear({ correo, nombre, verificada: true }, tx);

    await repo.identidades.vincular({ cuentaId: cuenta.id, proveedor: proveedor.id, proveedorUsuarioId: String(perfil.proveedorId), correo }, tx);
    return repo.cuentas.porId(cuenta.id, tx);
  });
}

function redireccion(parametros) {
  const url = new URL(config.oauth.appRedirectUrl);
  for (const [clave, valor] of Object.entries(parametros)) url.searchParams.set(clave, valor);
  return url.toString();
}

async function iniciar(id) {
  const proveedor = proveedorConfigurado(id);
  const state = seg.tokenAleatorio(32);
  const expiraEn = new Date(Date.now() + config.oauth.minutosEstado * 60_000);
  await repo.estadosOAuth.guardar({ stateHash: seg.hmac(state), proveedor: id, expiraEn });
  return proveedor.urlAutorizacion(state);
}

/** Siempre devuelve la URL de regreso a la app: con ?codigo= o con ?error=&mensaje=. */
async function callback(id, consulta) {
  const texto = (v) => (typeof v === 'string' ? v : undefined);
  const proveedor = PROVEEDORES[id];
  try {
    const state = texto(consulta.state);
    // El state se consume siempre (un solo uso), aunque el usuario haya cancelado
    const stateValido = state ? await repo.estadosOAuth.consumir({ stateHash: seg.hmac(state), proveedor: id }) : false;

    const errorProveedor = texto(consulta.error);
    if (errorProveedor) {
      const cancelado = errorProveedor === 'access_denied' || texto(consulta.error_reason) === 'user_denied';
      throw new ErrorOAuth(
        cancelado ? 'cancelado' : 'error_proveedor',
        cancelado ? `Cancelaste el inicio de sesión con ${proveedor.nombre}` : `${proveedor.nombre} no completó el inicio de sesión`
      );
    }
    if (!stateValido) throw new ErrorOAuth('estado_invalido', 'La solicitud de inicio de sesión no es válida o expiró. Intenta de nuevo');
    const code = texto(consulta.code);
    if (!code) throw new ErrorOAuth('sin_codigo', `${proveedor.nombre} no devolvió un código de autorización`);

    proveedorConfigurado(id);
    const cuenta = await resolverCuenta(proveedor, await proveedor.perfil(code));
    const codigo = await servicios.crearCodigoIntercambio(cuenta.id);
    console.log(`[oauth] ingreso con ${id} exitoso para la cuenta id=${cuenta.id}`);
    return redireccion({ codigo });
  } catch (error) {
    if (!(error instanceof ErrorHttp)) console.error(`[oauth] error en el callback de ${id}`, error);
    return redireccion({
      error: error instanceof ErrorOAuth ? error.codigo : 'error_interno',
      mensaje: error instanceof ErrorHttp ? error.message : 'Ocurrió un error inesperado al iniciar sesión',
    });
  }
}

module.exports = { iniciar, callback };
