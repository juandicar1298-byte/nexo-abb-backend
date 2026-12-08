'use strict';

const EstrategiaCorreo = require('./EstrategiaCorreo');
const EstrategiaGoogle = require('./EstrategiaGoogle');
const EstrategiaFacebook = require('./EstrategiaFacebook');

/**
 * Patrón Factory Method: crea la estrategia de ingreso según el método pedido
 * ('correo', 'google' o 'facebook'). Agregar un proveedor nuevo es agregar una línea aquí.
 */
class FabricaEstrategias {
  #creadores;

  #cache = new Map();

  constructor({ vinculacion }) {
    this.#creadores = {
      correo: () => new EstrategiaCorreo(),
      google: () => new EstrategiaGoogle({ vinculacion }),
      facebook: () => new EstrategiaFacebook({ vinculacion }),
    };
  }

  /** Métodos OAuth disponibles como rutas (/api/auth/google, /api/auth/facebook). */
  get proveedoresOAuth() {
    return ['google', 'facebook'];
  }

  crear(tipo) {
    const creador = this.#creadores[tipo];
    if (!creador) throw new Error(`Método de ingreso desconocido: ${tipo}`);
    if (!this.#cache.has(tipo)) this.#cache.set(tipo, creador());
    return this.#cache.get(tipo);
  }
}

module.exports = FabricaEstrategias;
