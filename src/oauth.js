'use strict';

const crypto = require('node:crypto');
const config = require('./config');
const db = require('./datos');
const cripto = require('./cripto');
const cuentas = require('./cuentas');
const { ErrorHttp, ErrorOAuth } = require('./errores');

/*
 * OAuth 2.0 (Authorization Code) con Google y Facebook:
 *  GET /api/auth/<proveedor>           -> guarda la huella de un state y redirige al proveedor
 *  GET /api/auth/<proveedor>/callback  -> valida el state, lee el perfil, crea o vincula la cuenta
 *                                         y redirige a APP_REDIRECT_URL?codigo=<un solo uso>
 * El JWT nunca viaja en la URL: la app canjea el código en POST /api/auth/oauth/token.
 */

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

const proveedores = {
  google: {
    nombre: 'Google',
    listo: () => Boolean(config.oauth.google.clientId && config.oauth.google.clientSecret),
    url(state) {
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
    },
    async perfil(code) {
      const g = config.oauth.google;
      const token = await pedir('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
        body: new URLSearchParams({
          code, client_id: g.clientId, client_secret: g.clientSecret, redirect_uri: g.callback, grant_type: 'authorization_code',
        }),
      }, 'Google');
      const p = await pedir('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${token.access_token}`, Accept: 'application/json' },
      }, 'Google');
      return {
        id: String(p.sub),
        correo: p.email,
        nombre: p.name || [p.given_name, p.family_name].filter(Boolean).join(' '),
        correoVerificado: p.email_verified === true || p.email_verified === 'true',
      };
    },
  },

  facebook: {
    nombre: 'Facebook',
    listo: () => Boolean(config.oauth.facebook.appId && config.oauth.facebook.appSecret),
    url(state) {
      const f = config.oauth.facebook;
      const params = new URLSearchParams({
        client_id: f.appId, redirect_uri: f.callback, response_type: 'code', scope: 'email,public_profile', state,
      });
      return `https://www.facebook.com/${f.version}/dialog/oauth?${params}`;
    },
    async perfil(code) {
      const f = config.oauth.facebook;
      const base = `https://graph.facebook.com/${f.version}`;
      const token = await pedir(`${base}/oauth/access_token?${new URLSearchParams({
        client_id: f.appId, client_secret: f.appSecret, redirect_uri: f.callback, code,
      })}`, { headers: { Accept: 'application/json' } }, 'Facebook');
      const prueba = crypto.createHmac('sha256', f.appSecret).update(token.access_token).digest('hex');
      const p = await pedir(`${base}/me?${new URLSearchParams({
        fields: 'id,name,email', access_token: token.access_token, appsecret_proof: prueba,
      })}`, { headers: { Accept: 'application/json' } }, 'Facebook');
      // Facebook solo entrega correos ya confirmados
      return { id: String(p.id), correo: p.email, nombre: p.name, correoVerificado: Boolean(p.email) };
    },
  },
};

function exigirConfigurado(id) {
  const p = proveedores[id];
  if (!p.listo()) throw new ErrorOAuth('no_configurado', `El inicio de sesión con ${p.nombre} no está configurado en el servidor`, 503);
  return p;
}

/**
 * Una sola cuenta por correo:
 *  - la identidad ya estaba vinculada -> esa cuenta
 *  - el correo ya existe -> se vincula (si no estaba verificada, queda verificada y sin contraseña)
 *  - correo nuevo -> se crea una cuenta verificada, sin contraseña
 */
async function cuentaDelPerfil(id, proveedor, p) {
  if (!p.correo) {
    throw new ErrorOAuth('sin_correo', `Tu cuenta de ${proveedor.nombre} no compartió un correo electrónico. `
      + 'Autoriza el permiso de correo o regístrate con tu correo y contraseña');
  }
  if (!p.correoVerificado) {
    throw new ErrorOAuth('correo_no_verificado', `El correo de tu cuenta de ${proveedor.nombre} no está verificado por el proveedor`);
  }
  const correo = String(p.correo).trim().toLowerCase();
  const nombre = (p.nombre || correo.split('@')[0]).trim().slice(0, 100) || correo.split('@')[0];

  return db.sql.begin(async (tx) => {
    const vinculada = await db.identidades.cuentaDe(id, p.id, tx);
    if (vinculada) return db.cuentas.porId(vinculada, tx);

    let cuenta = await db.cuentas.porCorreo(correo, tx);
    if (cuenta && !cuenta.verificada) {
      await db.cuentas.verificarSinPassword(cuenta.id, tx);
      await db.codigos.anularPendientes(cuenta.id, tx);
    }
    if (!cuenta) cuenta = await db.cuentas.crear({ correo, nombre, verificada: true }, tx);
    await db.identidades.vincular({ cuentaId: cuenta.id, proveedor: id, proveedorUsuarioId: p.id, correo }, tx);
    return db.cuentas.porId(cuenta.id, tx);
  });
}

function volverALaApp(parametros, retorno = null) {
  const url = new URL(retorno || config.oauth.regreso);
  Object.entries(parametros).forEach(([k, v]) => url.searchParams.set(k, v));
  return url.toString();
}

/** Devuelve el retorno pedido solo si está en la lista permitida (si no, se usa APP_REDIRECT_URL). */
function retornoPermitido(retorno) {
  if (typeof retorno !== 'string' || !retorno) return null;
  return retorno === config.oauth.regreso || config.oauth.retornosPermitidos.includes(retorno) ? retorno : null;
}

/*
 * El retorno viaja dentro del state: <aleatorio>.<retorno en base64url>. En la base se guarda
 * la huella HMAC del state completo, así que si alguien cambia el retorno el state deja de ser válido.
 */
function retornoDelState(state) {
  const [, codificado] = String(state).split('.');
  if (!codificado) return null;
  try {
    return retornoPermitido(Buffer.from(codificado, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

async function iniciar(id, retorno) {
  const proveedor = exigirConfigurado(id);
  const pedido = retornoPermitido(retorno);
  const state = pedido ? `${cripto.aleatorio(32)}.${Buffer.from(pedido).toString('base64url')}` : cripto.aleatorio(32);
  await db.estados.guardar({
    huella: cripto.huella(state),
    proveedor: id,
    expiraEn: new Date(Date.now() + config.oauth.minutosEstado * 60_000),
  });
  return proveedor.url(state);
}

/** Siempre devuelve la URL de regreso a la app: con ?codigo= o con ?error=&mensaje=. */
async function callback(id, query) {
  const texto = (v) => (typeof v === 'string' && v ? v : null);
  const proveedor = proveedores[id];
  let retorno = null;
  try {
    // El state se gasta siempre, aunque el usuario haya cancelado
    const state = texto(query.state);
    const stateValido = state ? await db.estados.consumir({ huella: cripto.huella(state), proveedor: id }) : false;
    if (stateValido) retorno = retornoDelState(state);

    const errorProveedor = texto(query.error);
    if (errorProveedor) {
      const cancelo = errorProveedor === 'access_denied' || query.error_reason === 'user_denied';
      throw new ErrorOAuth(cancelo ? 'cancelado' : 'error_proveedor', cancelo
        ? `Cancelaste el inicio de sesión con ${proveedor.nombre}`
        : `${proveedor.nombre} no completó el inicio de sesión`);
    }
    if (!stateValido) throw new ErrorOAuth('estado_invalido', 'La solicitud de inicio de sesión no es válida o expiró. Intenta de nuevo');
    const code = texto(query.code);
    if (!code) throw new ErrorOAuth('sin_codigo', `${proveedor.nombre} no devolvió un código de autorización`);

    exigirConfigurado(id);
    const cuenta = await cuentaDelPerfil(id, proveedor, await proveedor.perfil(code));
    const codigo = await cuentas.codigoParaApp(cuenta.id);
    console.log(`[oauth] ingreso con ${id} para la cuenta ${cuenta.id}`);
    return volverALaApp({ codigo }, retorno);
  } catch (error) {
    if (!(error instanceof ErrorHttp)) console.error(`[oauth] fallo en el callback de ${id}`, error);
    return volverALaApp({
      error: error instanceof ErrorOAuth ? error.codigo : 'error_interno',
      mensaje: error instanceof ErrorHttp ? error.message : 'Ocurrió un error inesperado al iniciar sesión',
    }, retorno);
  }
}

module.exports = { iniciar, callback, PROVEEDORES: Object.keys(proveedores) };
