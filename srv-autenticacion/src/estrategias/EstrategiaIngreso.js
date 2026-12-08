'use strict';

/**
 * Patrón Strategy: cada método de ingreso (correo, Google, Facebook) es una estrategia
 * con la misma interfaz autenticar(datos) -> Cuenta. Quien inicia sesión (SesionServicio)
 * no sabe qué método usa: pide la estrategia a la fábrica y le entrega el JWT a la cuenta que reciba.
 */
class EstrategiaIngreso {
  /** Identificador del método: 'correo', 'google' o 'facebook'. */
  get id() {
    throw new Error('Cada estrategia debe definir su id');
  }

  /** @returns {Promise<import('../modelos/Cuenta')>} */
  // eslint-disable-next-line no-unused-vars, class-methods-use-this
  async autenticar(datos) {
    throw new Error('Cada estrategia debe implementar autenticar()');
  }
}

module.exports = EstrategiaIngreso;
