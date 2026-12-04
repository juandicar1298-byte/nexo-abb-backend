'use strict';

const EstrategiaAutenticacion = require('./EstrategiaAutenticacion');
const vinculacionServicio = require('../services/VinculacionCuentaServicio');
const { ErrorOAuth } = require('../utils/errores');

/**
 * Estrategia base para proveedores OAuth 2.0 (flujo Authorization Code).
 * Define los pasos comunes y deja a cada proveedor los detalles:
 *   urlAutorizacion(state)      -> a dónde redirigir al usuario
 *   intercambiarCodigo(code)    -> access_token del proveedor
 *   obtenerPerfil(accessToken)  -> perfil crudo del proveedor
 * El adaptador convierte el perfil crudo al formato único PerfilOAuth.
 */
class EstrategiaOAuth extends EstrategiaAutenticacion {
  constructor(tipo, { nombreProveedor, adaptador, vinculacion = vinculacionServicio }) {
    super(tipo);
    this.nombreProveedor = nombreProveedor;
    this.adaptador = adaptador;
    this.vinculacion = vinculacion;
  }

  get configurada() {
    return false;
  }

  asegurarConfigurada() {
    if (!this.configurada) {
      throw new ErrorOAuth(
        'no_configurado',
        `El inicio de sesión con ${this.nombreProveedor} no está configurado en el servidor`,
        503
      );
    }
  }

  // eslint-disable-next-line no-unused-vars
  urlAutorizacion(state) {
    throw new Error('No implementado');
  }

  // eslint-disable-next-line no-unused-vars
  async intercambiarCodigo(code) {
    throw new Error('No implementado');
  }

  // eslint-disable-next-line no-unused-vars
  async obtenerPerfil(accessToken) {
    throw new Error('No implementado');
  }

  async autenticar({ code }) {
    this.asegurarConfigurada();
    const accessToken = await this.intercambiarCodigo(code);
    const perfilCrudo = await this.obtenerPerfil(accessToken);
    const perfil = this.adaptador.adaptar(perfilCrudo);
    return this.vinculacion.resolverCuenta(perfil);
  }
}

module.exports = EstrategiaOAuth;
