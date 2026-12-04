'use strict';

const Telefono = require('../models/entidades/Telefono');
const TelefonoRepositorio = require('../models/repositorios/TelefonoRepositorio');
const UsuarioRepositorio = require('../models/repositorios/UsuarioRepositorio');
const { construirCadena, ValidarUsuarioActivo, ValidarTelefonoNoDuplicado } = require('../validaciones/cadenaValidacion');
const { ErrorNoEncontrado } = require('../utils/errores');

/** Casos de uso de teléfonos. */
class TelefonoServicio {
  constructor({
    telefonoRepositorio = new TelefonoRepositorio(),
    usuarioRepositorio = new UsuarioRepositorio(),
  } = {}) {
    this.telefonos = telefonoRepositorio;
    this.usuarios = usuarioRepositorio;
    // Cadena de validaciones previa a crear/actualizar
    this.validacionesEscritura = construirCadena(
      new ValidarUsuarioActivo(usuarioRepositorio),
      new ValidarTelefonoNoDuplicado(telefonoRepositorio)
    );
  }

  async listar() {
    return this.telefonos.listar();
  }

  async listarPorUsuario(usuarioId) {
    const usuario = await this.usuarios.buscarActivoPorId(usuarioId);
    if (!usuario) throw new ErrorNoEncontrado(`No existe una persona con id ${usuarioId}`);
    return this.telefonos.listarPorUsuario(usuarioId);
  }

  async obtener(id) {
    const telefono = await this.telefonos.buscarPorId(id);
    if (!telefono) throw new ErrorNoEncontrado(`No existe un teléfono con id ${id}`);
    return telefono;
  }

  async crear(datos) {
    const telefono = Telefono.crear(datos);
    await this.validacionesEscritura.manejar({
      usuarioId: telefono.usuarioId,
      numero: telefono.numero,
      excluirId: 0,
    });
    return this.telefonos.crear(telefono);
  }

  async actualizar(id, datos) {
    const telefono = await this.obtener(id);
    telefono.actualizar(datos);
    await this.validacionesEscritura.manejar({
      usuarioId: telefono.usuarioId,
      numero: telefono.numero,
      excluirId: telefono.id,
    });
    return this.telefonos.actualizar(telefono);
  }

  async eliminar(id) {
    await this.obtener(id);
    await this.telefonos.eliminar(id);
    return { mensaje: `Teléfono con id ${id} eliminado` };
  }
}

module.exports = new TelefonoServicio();
module.exports.TelefonoServicio = TelefonoServicio;
