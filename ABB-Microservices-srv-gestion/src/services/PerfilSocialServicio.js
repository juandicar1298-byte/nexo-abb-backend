'use strict';

const PerfilSocial = require('../models/entidades/PerfilSocial');
const PerfilSocialRepositorio = require('../models/repositorios/PerfilSocialRepositorio');
const UsuarioRepositorio = require('../models/repositorios/UsuarioRepositorio');
const RedSocialRepositorio = require('../models/repositorios/RedSocialRepositorio');
const {
  construirCadena,
  ValidarUsuarioActivo,
  ValidarRedSocialExiste,
  ValidarPerfilNoDuplicado,
} = require('../validaciones/cadenaValidacion');
const { ErrorNoEncontrado } = require('../utils/errores');

/** Casos de uso de perfiles sociales (persona <-> red social). */
class PerfilSocialServicio {
  constructor({
    perfilRepositorio = new PerfilSocialRepositorio(),
    usuarioRepositorio = new UsuarioRepositorio(),
    redSocialRepositorio = new RedSocialRepositorio(),
  } = {}) {
    this.perfiles = perfilRepositorio;
    this.usuarios = usuarioRepositorio;
    // persona existe (400) -> red existe (400) -> no duplicado (409)
    this.validacionesCreacion = construirCadena(
      new ValidarUsuarioActivo(usuarioRepositorio),
      new ValidarRedSocialExiste(redSocialRepositorio),
      new ValidarPerfilNoDuplicado(perfilRepositorio)
    );
  }

  async listar() {
    return this.perfiles.listar();
  }

  async listarPorUsuario(usuarioId) {
    const usuario = await this.usuarios.buscarActivoPorId(usuarioId);
    if (!usuario) throw new ErrorNoEncontrado(`No existe una persona con id ${usuarioId}`);
    return this.perfiles.listarPorUsuario(usuarioId);
  }

  async obtener(redSocialId, usuarioId) {
    const perfil = await this.perfiles.buscar(redSocialId, usuarioId);
    if (!perfil) {
      throw new ErrorNoEncontrado(
        `No existe un perfil de la persona ${usuarioId} en la red social ${redSocialId}`
      );
    }
    return perfil;
  }

  async crear(datos) {
    const perfil = PerfilSocial.crear(datos);
    await this.validacionesCreacion.manejar({
      usuarioId: perfil.usuarioId,
      redSocialId: perfil.redSocialId,
    });
    return this.perfiles.crear(perfil);
  }

  async actualizar(redSocialId, usuarioId, datos) {
    const perfil = await this.obtener(redSocialId, usuarioId);
    perfil.actualizar(datos);
    return this.perfiles.actualizar(perfil);
  }

  async eliminar(redSocialId, usuarioId) {
    await this.obtener(redSocialId, usuarioId);
    await this.perfiles.eliminar(redSocialId, usuarioId);
    return { mensaje: `Perfil de la persona ${usuarioId} en la red social ${redSocialId} eliminado` };
  }
}

module.exports = new PerfilSocialServicio();
module.exports.PerfilSocialServicio = PerfilSocialServicio;
