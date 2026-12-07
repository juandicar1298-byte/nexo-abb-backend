'use strict';

const Telefono = require('../modelos/Telefono');
const TelefonoRepositorio = require('../repositorios/TelefonoRepositorio');
const { http } = require('../utils/errores');

/** Reglas de los teléfonos: la persona debe existir y no puede repetir un número. */
class TelefonoServicio {
  constructor({ telefonos = new TelefonoRepositorio(), personas }) {
    this.telefonos = telefonos;
    this.personas = personas; // PersonaServicio
  }

  listar() {
    return this.telefonos.listar();
  }

  async listarPorPersona(usuarioId) {
    await this.personas.obtener(usuarioId);
    return this.telefonos.listarPorPersona(usuarioId);
  }

  async obtener(id) {
    const telefono = await this.telefonos.buscar(id);
    if (!telefono) throw http.noEncontrado(`No existe un teléfono con id ${id}`);
    return telefono;
  }

  async #revisar(t) {
    await this.personas.exigirReferencia(t.usuarioId);
    if (await this.telefonos.numeroRepetido(t.usuarioId, t.numero, t.id || 0)) {
      throw http.conflicto('La persona ya tiene registrado ese número de teléfono');
    }
  }

  async crear(cuerpo) {
    const telefono = Telefono.desdeEntrada(cuerpo);
    await this.#revisar(telefono);
    return this.telefonos.crear(telefono);
  }

  async actualizar(id, cuerpo) {
    const telefono = (await this.obtener(id)).actualizar(cuerpo);
    await this.#revisar(telefono);
    return this.telefonos.actualizar(telefono);
  }

  async eliminar(id) {
    await this.obtener(id);
    await this.telefonos.eliminar(id);
  }
}

module.exports = TelefonoServicio;
