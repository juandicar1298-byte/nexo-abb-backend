'use strict';

const { reglas } = require('../validaciones/reglas');
const cripto = require('../utils/cripto');

/**
 * Cuenta que inicia sesión (tabla authentication.cuenta).
 * El hash de la contraseña es privado y no tiene getter: solo se usa dentro de
 * compararPassword(). La verificación la controla el servidor (sin setter público).
 */
class Cuenta {
  #id = null;
  #correo = '';
  #nombre = '';
  #passwordHash = null;
  #verificada = false;
  #creadoEn = null;

  static desdeFila(f) {
    const c = new Cuenta();
    c.#id = f.id;
    c.#correo = f.correo;
    c.#nombre = f.nombre;
    c.#passwordHash = f.password_hash || null;
    c.#verificada = Boolean(f.verificada);
    c.#creadoEn = f.creado_en ?? null;
    return c;
  }

  get id() { return this.#id; }
  get correo() { return this.#correo; }
  set correo(v) { this.#correo = reglas.correo(v); }
  get nombre() { return this.#nombre; }
  set nombre(v) { this.#nombre = reglas.nombre(v); }
  get verificada() { return this.#verificada; }
  get creadoEn() { return this.#creadoEn; }
  get tienePassword() { return Boolean(this.#passwordHash); }

  /** Compara sin exponer el hash (scrypt, o bcrypt en cuentas de la versión anterior). */
  compararPassword(password) {
    return cripto.compararPassword(password, this.#passwordHash);
  }

  /** Lo que la API muestra de una cuenta: nunca el hash. */
  vista(proveedores = []) {
    return {
      id: this.#id,
      correo: this.#correo,
      nombre: this.#nombre,
      verificada: this.#verificada,
      metodosIngreso: [...(this.#passwordHash ? ['correo'] : []), ...proveedores],
      creadoEn: this.#creadoEn,
    };
  }

  toJSON() {
    return this.vista();
  }
}

module.exports = Cuenta;
