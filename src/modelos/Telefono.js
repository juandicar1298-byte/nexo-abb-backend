'use strict';

const { reglas, asignar } = require('../validaciones/reglas');

const validarNumero = reglas.telefono('numero');
const validarTipo = reglas.tipoTelefono('tipo');
const validarActivo = reglas.booleano('activo');
const validarUsuario = reglas.id('usuarioId');

/** Teléfono de una persona (tabla personal_management.telefono). */
class Telefono {
  static CAMPOS = ['numero', 'tipo', 'activo', 'usuarioId'];

  #id = null;
  #numero = '';
  #tipo = '';
  #activo = true;
  #usuarioId = null;

  /** Si no se envía "activo", el teléfono queda activo. */
  static desdeEntrada(cuerpo) {
    const datos = cuerpo && typeof cuerpo === 'object' ? cuerpo : {};
    return asignar(new Telefono(), { ...datos, activo: datos.activo ?? true }, Telefono.CAMPOS);
  }

  static desdeFila(f) {
    const t = new Telefono();
    t.#id = f.id;
    t.#numero = f.numero;
    t.#tipo = f.tipo;
    t.#activo = Number(f.estado) === 1;
    t.#usuarioId = f.usuario_id;
    return t;
  }

  actualizar(cuerpo) {
    return asignar(this, cuerpo, Telefono.CAMPOS, { parcial: true });
  }

  get id() { return this.#id; }
  get numero() { return this.#numero; }
  set numero(v) { this.#numero = validarNumero(v); }
  get tipo() { return this.#tipo; }
  set tipo(v) { this.#tipo = validarTipo(v); }
  get activo() { return this.#activo; }
  set activo(v) { this.#activo = validarActivo(v); }
  get usuarioId() { return this.#usuarioId; }
  set usuarioId(v) { this.#usuarioId = validarUsuario(v); }
  /** Valor que se guarda en la columna estado (1 activo, 0 inactivo). */
  get estado() { return this.#activo ? 1 : 0; }

  toJSON() {
    return { id: this.#id, numero: this.#numero, tipo: this.#tipo, activo: this.#activo, usuarioId: this.#usuarioId };
  }
}

module.exports = Telefono;
