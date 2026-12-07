'use strict';

const { reglas, asignar, edad } = require('../validaciones/reglas');

const validarNombre = reglas.texto('nombre', 60);
const validarApellido = reglas.texto('apellido', 60);
const validarFecha = reglas.fechaNacimiento('fechaNacimiento');
const validarCiudad = reglas.texto('ciudad', 60);

/**
 * Persona registrada (tabla personal_management.usuario).
 * Campos privados: solo se cambian con setters que validan. La edad y el estado
 * los controla el servidor: no tienen setter público.
 */
class Persona {
  static CAMPOS = ['nombre', 'apellido', 'fechaNacimiento', 'ciudad'];

  #id = null;
  #nombre = '';
  #apellido = '';
  #fechaNacimiento = '';
  #ciudad = '';
  #activa = true;

  /** Datos que llegan del cliente (crear). */
  static desdeEntrada(cuerpo) {
    return asignar(new Persona(), cuerpo, Persona.CAMPOS);
  }

  /** Fila de la base (ya validada al guardarse). */
  static desdeFila(f) {
    const p = new Persona();
    p.#id = f.id;
    p.#nombre = f.nombre;
    p.#apellido = f.apellido;
    p.#fechaNacimiento = f.fecha;
    p.#ciudad = f.ciudad;
    p.#activa = f.estado === undefined ? true : Number(f.estado) === 1;
    return p;
  }

  /** Editar: solo los campos enviados. */
  actualizar(cuerpo) {
    return asignar(this, cuerpo, Persona.CAMPOS, { parcial: true });
  }

  get id() { return this.#id; }
  get nombre() { return this.#nombre; }
  set nombre(v) { this.#nombre = validarNombre(v); }
  get apellido() { return this.#apellido; }
  set apellido(v) { this.#apellido = validarApellido(v); }
  get fechaNacimiento() { return this.#fechaNacimiento; }
  set fechaNacimiento(v) { this.#fechaNacimiento = validarFecha(v); }
  get ciudad() { return this.#ciudad; }
  set ciudad(v) { this.#ciudad = validarCiudad(v); }

  get activa() { return this.#activa; }
  get nombreCompleto() { return `${this.#nombre} ${this.#apellido}`; }
  /** Calculada en el servidor a partir de la fecha de nacimiento. */
  get edad() { return edad(this.#fechaNacimiento); }

  toJSON() {
    return {
      id: this.#id,
      nombre: this.#nombre,
      apellido: this.#apellido,
      nombreCompleto: this.nombreCompleto,
      fechaNacimiento: this.#fechaNacimiento,
      edad: this.edad,
      ciudad: this.#ciudad,
    };
  }
}

module.exports = Persona;
