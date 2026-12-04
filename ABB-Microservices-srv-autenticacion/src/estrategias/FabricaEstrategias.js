'use strict';

const EstrategiaCorreo = require('./EstrategiaCorreo');
const EstrategiaGoogle = require('./EstrategiaGoogle');
const EstrategiaFacebook = require('./EstrategiaFacebook');
const { ErrorValidacion } = require('../utils/errores');

/**
 * Patrón Factory Method: crea la estrategia de autenticación según el tipo
 * pedido ('correo', 'google', 'facebook'). Agregar un proveedor nuevo solo
 * requiere registrar aquí su clase; los controladores no cambian.
 */
class FabricaEstrategias {
  static #registro = new Map([
    ['correo', () => new EstrategiaCorreo()],
    ['google', () => new EstrategiaGoogle()],
    ['facebook', () => new EstrategiaFacebook()],
  ]);

  static #cache = new Map();

  static crear(tipo) {
    const constructor = FabricaEstrategias.#registro.get(tipo);
    if (!constructor) {
      throw ErrorValidacion.campo('proveedor', `método de autenticación no soportado: ${tipo}`);
    }
    if (!FabricaEstrategias.#cache.has(tipo)) FabricaEstrategias.#cache.set(tipo, constructor());
    return FabricaEstrategias.#cache.get(tipo);
  }

  static get tiposOAuth() {
    return ['google', 'facebook'];
  }
}

module.exports = FabricaEstrategias;
