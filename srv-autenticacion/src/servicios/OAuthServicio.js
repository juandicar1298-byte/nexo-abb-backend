'use strict';

const config = require('../config/config');
const EstadoOAuthRepositorio = require('../repositorios/EstadoOAuthRepositorio');
const cripto = require('../utils/cripto');
const { ErrorHttp, ErrorOAuth } = require('../utils/errores');

/**
 * Flujo OAuth 2.0 (Authorization Code) para cualquier estrategia OAuth:
 *  iniciar  -> guarda la huella de un state aleatorio y devuelve la URL del proveedor
 *  callback -> valida el state, autentica con la estrategia, crea un código de un solo uso
 *              y devuelve la URL de regreso a la app (?codigo= o ?error=&mensaje=). El JWT nunca va en la URL.
 */
class OAuthServicio {
  constructor({ fabrica, sesiones, estados = new EstadoOAuthRepositorio() }) {
    Object.assign(this, { fabrica, sesiones, estados });
  }

  static #volverALaApp(parametros, retorno = null) {
    const url = new URL(retorno || config.oauth.regreso);
    Object.entries(parametros).forEach(([k, v]) => url.searchParams.set(k, v));
    return url.toString();
  }

  /** Solo se acepta un retorno de la lista permitida; si no, se usa APP_REDIRECT_URL. */
  static #retornoPermitido(retorno) {
    if (typeof retorno !== 'string' || !retorno) return null;
    return retorno === config.oauth.regreso || config.oauth.retornosPermitidos.includes(retorno) ? retorno : null;
  }

  /** El retorno viaja dentro del state (<aleatorio>.<retorno base64url>), protegido por su huella HMAC. */
  static #retornoDelState(state) {
    const [, codificado] = String(state).split('.');
    if (!codificado) return null;
    try {
      return OAuthServicio.#retornoPermitido(Buffer.from(codificado, 'base64url').toString('utf8'));
    } catch {
      return null;
    }
  }

  async iniciar(proveedor, retorno) {
    const estrategia = this.fabrica.crear(proveedor);
    estrategia.exigirConfigurada();
    const pedido = OAuthServicio.#retornoPermitido(retorno);
    const state = pedido ? `${cripto.aleatorio(32)}.${Buffer.from(pedido).toString('base64url')}` : cripto.aleatorio(32);
    await this.estados.guardar({
      huella: cripto.huella(state),
      proveedor,
      expiraEn: new Date(Date.now() + config.oauth.minutosEstado * 60_000),
    });
    return estrategia.urlAutorizacion(state);
  }

  /** Siempre devuelve la URL de regreso a la app, con ?codigo= o con ?error=&mensaje=. */
  async callback(proveedor, query) {
    const texto = (v) => (typeof v === 'string' && v ? v : null);
    const estrategia = this.fabrica.crear(proveedor);
    let retorno = null;
    try {
      // El state se gasta siempre, aunque el usuario haya cancelado
      const state = texto(query.state);
      const stateValido = state ? await this.estados.consumir({ huella: cripto.huella(state), proveedor }) : false;
      if (stateValido) retorno = OAuthServicio.#retornoDelState(state);

      const errorProveedor = texto(query.error);
      if (errorProveedor) {
        const cancelo = errorProveedor === 'access_denied' || query.error_reason === 'user_denied';
        throw new ErrorOAuth(cancelo ? 'cancelado' : 'error_proveedor', cancelo
          ? `Cancelaste el inicio de sesión con ${estrategia.nombre}`
          : `${estrategia.nombre} no completó el inicio de sesión`);
      }
      if (!stateValido) throw new ErrorOAuth('estado_invalido', 'La solicitud de inicio de sesión no es válida o expiró. Intenta de nuevo');
      const code = texto(query.code);
      if (!code) throw new ErrorOAuth('sin_codigo', `${estrategia.nombre} no devolvió un código de autorización`);

      const cuenta = await estrategia.autenticar({ code });
      const codigo = await this.sesiones.codigoParaApp(cuenta.id);
      console.log(`[oauth] ingreso con ${proveedor} para la cuenta ${cuenta.id}`);
      return OAuthServicio.#volverALaApp({ codigo }, retorno);
    } catch (error) {
      if (!(error instanceof ErrorHttp)) console.error(`[oauth] fallo en el callback de ${proveedor}`, error);
      return OAuthServicio.#volverALaApp({
        error: error instanceof ErrorOAuth ? error.codigo : 'error_interno',
        mensaje: error instanceof ErrorHttp ? error.message : 'Ocurrió un error inesperado al iniciar sesión',
      }, retorno);
    }
  }
}

module.exports = OAuthServicio;
