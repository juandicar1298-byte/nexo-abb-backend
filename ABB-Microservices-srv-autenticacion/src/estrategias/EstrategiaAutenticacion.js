'use strict';

/**
 * Patrón Strategy (interfaz): cada método de ingreso (correo, Google,
 * Facebook) es una estrategia intercambiable con el mismo contrato:
 *   autenticar(datos) -> Promise<Cuenta>
 * El servicio de autenticación no sabe qué estrategia usa; se la entrega
 * la fábrica según el tipo pedido.
 */
class EstrategiaAutenticacion {
  constructor(tipo) {
    if (new.target === EstrategiaAutenticacion) {
      throw new TypeError('EstrategiaAutenticacion es abstracta');
    }
    this.tipo = tipo;
  }

  // eslint-disable-next-line no-unused-vars
  async autenticar(datos) {
    throw new Error(`La estrategia '${this.tipo}' no implementa autenticar()`);
  }
}

module.exports = EstrategiaAutenticacion;
