'use strict';

const { Validar, asignarCampos } = require('../../utils/validacion');

const CAMPOS_EDITABLES = Object.freeze(['numero', 'tipo', 'activo', 'usuarioId']);

/** Entidad de dominio TELEFONO. Tipos permitidos: Celular, Fijo, Trabajo, Otro. */
class Telefono {
  #id = null;
  #numero = null;
  #tipo = null;
  #activo = true;
  #usuarioId = null;

  static crear(datos) {
    const telefono = new Telefono();
    // "activo" es opcional al crear (por defecto true)
    const conDefecto = { activo: true, ...datos };
    if (conDefecto.activo === undefined || conDefecto.activo === null) conDefecto.activo = true;
    asignarCampos(telefono, conDefecto, CAMPOS_EDITABLES, { todos: true });
    return telefono;
  }

  static desdeFila(fila) {
    const telefono = new Telefono();
    telefono.#id = fila.id;
    telefono.#numero = fila.numero;
    telefono.#tipo = fila.tipo;
    telefono.#activo = Number(fila.estado) === 1;
    telefono.#usuarioId = fila.usuario_id;
    return telefono;
  }

  actualizar(datos) {
    asignarCampos(this, datos, CAMPOS_EDITABLES, { todos: false });
  }

  get id() {
    return this.#id;
  }

  get numero() {
    return this.#numero;
  }

  set numero(valor) {
    this.#numero = Validar.numeroTelefono(valor, 'numero');
  }

  get tipo() {
    return this.#tipo;
  }

  set tipo(valor) {
    this.#tipo = Validar.tipoTelefono(valor, 'tipo');
  }

  get activo() {
    return this.#activo;
  }

  set activo(valor) {
    this.#activo = Validar.booleano(valor, 'activo');
  }

  /** Valor para la columna estado (1 activo / 0 inactivo). */
  get estado() {
    return this.#activo ? 1 : 0;
  }

  get usuarioId() {
    return this.#usuarioId;
  }

  set usuarioId(valor) {
    this.#usuarioId = Validar.id(valor, 'usuarioId');
  }

  toJSON() {
    return {
      id: this.#id,
      numero: this.#numero,
      tipo: this.#tipo,
      activo: this.#activo,
      usuarioId: this.#usuarioId,
    };
  }
}

module.exports = Telefono;
