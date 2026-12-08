'use strict';

const EstrategiaIngreso = require('./EstrategiaIngreso');
const { ErrorOAuth } = require('../utils/errores');

/**
 * Base de las estrategias OAuth 2.0 (Authorization Code). Las subclases definen
 * listo(), urlAutorizacion(state) y obtenerPerfil(code) (que usa su adaptador).
 * autenticar() es igual para todas: perfil -> cuenta (crea o vincula por correo).
 */
class EstrategiaOAuth extends EstrategiaIngreso {
  constructor({ vinculacion }) {
    super();
    this.vinculacion = vinculacion; // VinculacionServicio
  }

  /** Nombre para los mensajes ("Google"). */
  get nombre() { throw new Error('Cada estrategia OAuth debe definir su nombre'); }

  // eslint-disable-next-line class-methods-use-this
  listo() { return false; }

  exigirConfigurada() {
    if (!this.listo()) {
      throw new ErrorOAuth('no_configurado', `El inicio de sesión con ${this.nombre} no está configurado en el servidor`, 503);
    }
  }

  async autenticar({ code }) {
    this.exigirConfigurada();
    const perfil = await this.obtenerPerfil(code);
    return this.vinculacion.cuentaDelPerfil(perfil, this.nombre);
  }
}

module.exports = EstrategiaOAuth;
