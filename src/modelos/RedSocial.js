'use strict';

const { reglas, asignar } = require('../validaciones/reglas');

const validarNombre = reglas.texto('nombre', 45);
const validarUrl = reglas.url('url');

/** Red social (tabla personal_management.red_social). */
class RedSocial {
  static CAMPOS = ['nombre', 'url'];

  #id = null;
  #nombre = '';
  #url = '';

  static desdeEntrada(cuerpo) {
    return asignar(new RedSocial(), cuerpo, RedSocial.CAMPOS);
  }

  static desdeFila(f) {
    const r = new RedSocial();
    r.#id = f.id;
    r.#nombre = f.nombre;
    r.#url = f.url;
    return r;
  }

  actualizar(cuerpo) {
    return asignar(this, cuerpo, RedSocial.CAMPOS, { parcial: true });
  }

  get id() { return this.#id; }
  get nombre() { return this.#nombre; }
  set nombre(v) { this.#nombre = validarNombre(v); }
  get url() { return this.#url; }
  set url(v) { this.#url = validarUrl(v); }

  toJSON() {
    return { id: this.#id, nombre: this.#nombre, url: this.#url };
  }
}

module.exports = RedSocial;
