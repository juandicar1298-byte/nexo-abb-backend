'use strict';

const NOMBRES_PROVEEDOR = Object.freeze({ google: 'Google', facebook: 'Facebook' });

/**
 * Formato único de perfil con el que trabaja el resto del servicio,
 * sin importar si los datos vinieron de Google o de Facebook.
 */
class PerfilOAuth {
  #proveedor;
  #proveedorId;
  #correo;
  #nombre;
  #correoVerificado;

  constructor({ proveedor, proveedorId, correo, nombre, correoVerificado }) {
    if (!NOMBRES_PROVEEDOR[proveedor]) throw new TypeError(`Proveedor desconocido: ${proveedor}`);
    if (!proveedorId) throw new TypeError('El perfil del proveedor no trae identificador');
    this.#proveedor = proveedor;
    this.#proveedorId = String(proveedorId);
    this.#correo = typeof correo === 'string' && correo.trim() ? correo.trim().toLowerCase() : null;
    this.#correoVerificado = Boolean(correoVerificado);
    const nombreLimpio = typeof nombre === 'string' ? nombre.trim().replace(/\s+/g, ' ').slice(0, 100) : '';
    this.#nombre = nombreLimpio.length >= 2 ? nombreLimpio : (this.#correo || 'Usuario').split('@')[0].slice(0, 100);
  }

  get proveedor() {
    return this.#proveedor;
  }

  get nombreProveedor() {
    return NOMBRES_PROVEEDOR[this.#proveedor];
  }

  get proveedorId() {
    return this.#proveedorId;
  }

  get correo() {
    return this.#correo;
  }

  get nombre() {
    return this.#nombre;
  }

  get correoVerificado() {
    return this.#correoVerificado;
  }
}

module.exports = PerfilOAuth;
