'use strict';

const { Validar, asignarCampos } = require('../../utils/validacion');
const { calcularEdad } = require('../../utils/fechas');

const CAMPOS_EDITABLES = Object.freeze(['nombre', 'apellido', 'fechaNacimiento', 'ciudad']);

/**
 * Entidad de dominio USUARIO (persona registrada).
 *  - Campos privados (#) con setters que validan.
 *  - La edad se calcula en el servidor a partir de la fecha de nacimiento.
 *  - El estado (activo / eliminado) nunca se toma de la entrada del cliente.
 */
class Usuario {
  #id = null;
  #nombre = null;
  #apellido = null;
  #fechaNacimiento = null;
  #ciudad = null;
  #estado = 1;
  #telefonos = null;
  #perfiles = null;

  static crear(datos) {
    const usuario = new Usuario();
    asignarCampos(usuario, datos, CAMPOS_EDITABLES, { todos: true });
    return usuario;
  }

  static desdeFila(fila) {
    const usuario = new Usuario();
    usuario.#id = fila.id;
    usuario.#nombre = fila.nombre;
    usuario.#apellido = fila.apellido;
    usuario.#fechaNacimiento = fila.fecha_nacimiento;
    usuario.#ciudad = fila.ciudad;
    usuario.#estado = Number(fila.estado);
    return usuario;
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
    this.#nombre = Validar.texto(valor, { campo: 'nombre', max: 60 });
  }

  get apellido() {
    return this.#apellido;
  }

  set apellido(valor) {
    this.#apellido = Validar.texto(valor, { campo: 'apellido', max: 60 });
  }

  get fechaNacimiento() {
    return this.#fechaNacimiento;
  }

  set fechaNacimiento(valor) {
    this.#fechaNacimiento = Validar.fechaPasada(valor, 'fechaNacimiento');
  }

  get ciudad() {
    return this.#ciudad;
  }

  set ciudad(valor) {
    this.#ciudad = Validar.texto(valor, { campo: 'ciudad', max: 60 });
  }

  /** Solo lectura: calculada, nunca almacenada ni recibida del cliente. */
  get edad() {
    return calcularEdad(this.#fechaNacimiento);
  }

  get activo() {
    return this.#estado === 1;
  }

  set telefonos(lista) {
    this.#telefonos = Array.isArray(lista) ? lista : [];
  }

  set perfiles(lista) {
    this.#perfiles = Array.isArray(lista) ? lista : [];
  }

  toJSON() {
    const json = {
      id: this.#id,
      nombre: this.#nombre,
      apellido: this.#apellido,
      nombreCompleto: `${this.#nombre} ${this.#apellido}`,
      fechaNacimiento: this.#fechaNacimiento,
      edad: this.edad,
      ciudad: this.#ciudad,
    };
    // El detalle (teléfonos y perfiles) solo se incluye cuando se cargó
    if (this.#telefonos) json.telefonos = this.#telefonos;
    if (this.#perfiles) json.perfilesSociales = this.#perfiles;
    return json;
  }
}

module.exports = Usuario;
