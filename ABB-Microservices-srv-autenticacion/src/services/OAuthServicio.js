'use strict';

const entorno = require('../config/entorno');
const logger = require('../utils/logger');
const FabricaEstrategias = require('../estrategias/FabricaEstrategias');
const EstadoOAuthRepositorio = require('../models/repositorios/EstadoOAuthRepositorio');
const sesionServicio = require('./SesionServicio');
const { generarTokenAleatorio, hashSeguro } = require('../utils/seguridad');
const { ErrorOAuth, ErrorAplicacion } = require('../utils/errores');

function texto(valor) {
  return typeof valor === 'string' ? valor : undefined;
}

/**
 * Orquesta el flujo Authorization Code de Google y Facebook:
 *  1. iniciar(): genera "state" aleatorio, lo guarda (hash) y redirige al proveedor.
 *  2. procesarCallback(): valida "state", maneja cancelación, obtiene el perfil,
 *     crea o vincula la cuenta y redirige a APP_REDIRECT_URL con un código
 *     de un solo uso (el JWT NUNCA va en la URL).
 */
class OAuthServicio {
  constructor({ estadoRepositorio = new EstadoOAuthRepositorio(), sesion = sesionServicio } = {}) {
    this.estados = estadoRepositorio;
    this.sesion = sesion;
  }

  async iniciar(proveedor) {
    const estrategia = FabricaEstrategias.crear(proveedor);
    estrategia.asegurarConfigurada();
    const state = generarTokenAleatorio(32);
    const expiraEn = new Date(Date.now() + entorno.oauth.minutosEstado * 60 * 1000);
    await this.estados.guardar({ stateHash: hashSeguro(state), proveedor, expiraEn });
    return estrategia.urlAutorizacion(state);
  }

  /** Siempre devuelve la URL a la que se redirige (con codigo o con error). */
  async procesarCallback(proveedor, consulta) {
    const code = texto(consulta.code);
    const state = texto(consulta.state);
    const errorProveedor = texto(consulta.error);

    try {
      const estrategia = FabricaEstrategias.crear(proveedor);

      // El state se consume siempre (un solo uso), incluso si el usuario canceló
      const stateValido = state ? await this.estados.consumir({ stateHash: hashSeguro(state), proveedor }) : false;

      if (errorProveedor) {
        const cancelado = errorProveedor === 'access_denied' || texto(consulta.error_reason) === 'user_denied';
        throw new ErrorOAuth(
          cancelado ? 'cancelado' : 'error_proveedor',
          cancelado
            ? `Cancelaste el inicio de sesión con ${estrategia.nombreProveedor}`
            : `${estrategia.nombreProveedor} no completó el inicio de sesión`
        );
      }
      if (!stateValido) {
        throw new ErrorOAuth(
          'estado_invalido',
          'La solicitud de inicio de sesión no es válida o expiró. Intenta de nuevo'
        );
      }
      if (!code) {
        throw new ErrorOAuth('sin_codigo', `${estrategia.nombreProveedor} no devolvió un código de autorización`);
      }

      const cuenta = await estrategia.autenticar({ code });
      const codigo = await this.sesion.crearCodigoIntercambio(cuenta.id);
      logger.info(`Ingreso con ${proveedor} exitoso para la cuenta id=${cuenta.id}`);
      return this.construirRedireccion({ codigo });
    } catch (error) {
      const codigoError = error instanceof ErrorOAuth ? error.codigoError : 'error_interno';
      const mensaje =
        error instanceof ErrorAplicacion ? error.message : 'Ocurrió un error inesperado al iniciar sesión';
      if (!(error instanceof ErrorAplicacion)) logger.error(`Error en el callback de ${proveedor}`, error);
      else logger.warn(`Callback de ${proveedor} terminó con error: ${codigoError}`);
      return this.construirRedireccion({ error: codigoError, mensaje });
    }
  }

  construirRedireccion(parametros) {
    const url = new URL(entorno.oauth.appRedirectUrl);
    for (const [clave, valor] of Object.entries(parametros)) url.searchParams.set(clave, valor);
    return url.toString();
  }
}

module.exports = new OAuthServicio();
module.exports.OAuthServicio = OAuthServicio;
