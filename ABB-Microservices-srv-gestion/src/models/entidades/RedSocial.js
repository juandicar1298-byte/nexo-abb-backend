'use strict';

const { Validar, asignarCampos } = require('../../utils/validacion');

const CAMPOS_EDITABLES = Object.freeze(['nombre', 'url']);

/** Entidad de dominio RED_SOCIAL (catálogo: Facebook, Instagram, LinkedIn...). */
class RedSocial {
  #id = null;
  #nombre = null;
  #url = null;

  static crear(datos) {
    const red = new RedSocial();
    asignarCampos(red, datos, CAMPOS_EDITABLES, { todos: true });
    return red;
  }

  static desdeFila(fila) {
    const red = new RedSocial();
    red.#id = fila.id;
    red.#nombre = fila.nombre;
    red.#url = fila.url;
    return red;
  }

  actualizar(datos) {
    asignarCampos(this, datos, CAMPOS_EDITABLES, { todos: false });
  }

  get id() {
    return this.#id;
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(valor) {
    this.#nombre = Validar.texto(valor, { campo: 'nombre', max: 45 });
  }

  get url() {
    return this.#url;
  }

  set url(valor) {
    this.#url = Validar.url(valor, { campo: 'url', max: 255 });
  }

  toJSON() {
    return { id: this.#id, nombre: this.#nombre, url: this.#url };
  }
}

module.exports = RedSocial;
