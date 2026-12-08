'use strict';

/**
 * Perfil de Google o Facebook ya convertido a un mismo formato (lo crean los adaptadores
 * de estrategias/adaptadoresPerfil.js). Solo lectura: campos privados con getters.
 */
class PerfilExterno {
  #proveedor;
  #id;
  #correo;
  #nombre;
  #correoVerificado;

  constructor({ proveedor, id, correo, nombre, correoVerificado }) {
    this.#proveedor = proveedor;
    this.#id = String(id);
    this.#correo = typeof correo === 'string' && correo.trim() ? correo.trim().toLowerCase() : null;
    this.#nombre = typeof nombre === 'string' ? nombre.trim() : '';
    this.#correoVerificado = Boolean(correoVerificado);
  }

  get proveedor() { return this.#proveedor; }
  get id() { return this.#id; }
  get correo() { return this.#correo; }
  get correoVerificado() { return this.#correoVerificado; }

  /** Nombre para la cuenta: el del proveedor o la parte del correo antes de la @ (máximo 100). */
  get nombre() {
    const base = this.#nombre || (this.#correo || '').split('@')[0];
    return base.slice(0, 100) || 'Usuario';
  }
}

module.exports = PerfilExterno;
