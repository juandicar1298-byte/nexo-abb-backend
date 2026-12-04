'use strict';

const { Validar } = require('../../utils/validacion');

/**
 * Entidad de dominio: cuenta de inicio de sesión.
 * Campos privados (#) con getters/setters que validan. El hash de la
 * contraseña nunca sale en toJSON(), así que no puede filtrarse en una respuesta.
 */
class Cuenta {
  #id = null;
  #correo = null;
  #nombre = null;
  #passwordHash = null;
  #verificada = false;
  #creadoEn = null;
  #proveedores = [];

  /** Reconstruye la entidad a partir de una fila de la base de datos. */
  static desdeFila(fila) {
    const cuenta = new Cuenta();
    cuenta.#id = fila.id;
    cuenta.#correo = fila.correo;
    cuenta.#nombre = fila.nombre;
    cuenta.#passwordHash = fila.password_hash ?? null;
    cuenta.#verificada = Boolean(fila.verificada);
    cuenta.#creadoEn = fila.creado_en ?? null;
    return cuenta;
  }

  get id() {
    return this.#id;
  }

  get correo() {
    return this.#correo;
  }

  set correo(valor) {
    this.#correo = Validar.correo(valor);
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(valor) {
    this.#nombre = Validar.texto(valor, { campo: 'nombre', max: 100, min: 2 });
  }

  /** Solo lo usan la estrategia de login y el repositorio; nunca se serializa. */
  get passwordHash() {
    return this.#passwordHash;
  }

  get tienePassword() {
    return Boolean(this.#passwordHash);
  }

  get verificada() {
    return this.#verificada;
  }

  get proveedores() {
    return [...this.#proveedores];
  }

  set proveedores(lista) {
    this.#proveedores = Array.isArray(lista) ? [...new Set(lista)] : [];
  }

  /** Representación pública: sin hash, sin códigos, sin secretos. */
  toJSON() {
    return {
      id: this.#id,
      correo: this.#correo,
      nombre: this.#nombre,
      verificada: this.#verificada,
      metodosIngreso: [...(this.tienePassword ? ['correo'] : []), ...this.#proveedores],
      creadoEn: this.#creadoEn,
    };
  }
}

module.exports = Cuenta;
