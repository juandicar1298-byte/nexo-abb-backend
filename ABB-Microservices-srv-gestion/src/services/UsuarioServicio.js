'use strict';

const Usuario = require('../models/entidades/Usuario');
const UsuarioRepositorio = require('../models/repositorios/UsuarioRepositorio');
const TelefonoRepositorio = require('../models/repositorios/TelefonoRepositorio');
const PerfilSocialRepositorio = require('../models/repositorios/PerfilSocialRepositorio');
const { ErrorNoEncontrado } = require('../utils/errores');

function agruparPorUsuario(lista) {
  const mapa = new Map();
  for (const elemento of lista) {
    if (!mapa.has(elemento.usuarioId)) mapa.set(elemento.usuarioId, []);
    mapa.get(elemento.usuarioId).push(elemento);
  }
  return mapa;
}

/** Casos de uso de personas (USUARIO). */
class UsuarioServicio {
  constructor({
    usuarioRepositorio = new UsuarioRepositorio(),
    telefonoRepositorio = new TelefonoRepositorio(),
    perfilRepositorio = new PerfilSocialRepositorio(),
  } = {}) {
    this.usuarios = usuarioRepositorio;
    this.telefonos = telefonoRepositorio;
    this.perfiles = perfilRepositorio;
  }

  async listar() {
    return this.usuarios.listarActivos();
  }

  async obtenerDetalle(id) {
    const usuario = await this.usuarios.buscarActivoPorId(id);
    if (!usuario) throw new ErrorNoEncontrado(`No existe una persona con id ${id}`);
    const [telefonos, perfiles] = await Promise.all([
      this.telefonos.listarPorUsuario(id),
      this.perfiles.listarPorUsuario(id),
    ]);
    usuario.telefonos = telefonos;
    usuario.perfiles = perfiles;
    return usuario;
  }

  /**
   * Todas las personas activas con sus teléfonos y perfiles en una sola
   * respuesta (3 consultas, sin N+1). La usa srv-reportes para el PDF.
   */
  async listarCompletos() {
    const [usuarios, telefonos, perfiles] = await Promise.all([
      this.usuarios.listarActivos(),
      this.telefonos.listar(),
      this.perfiles.listar(),
    ]);
    const telefonosPorUsuario = agruparPorUsuario(telefonos);
    const perfilesPorUsuario = agruparPorUsuario(perfiles);
    for (const usuario of usuarios) {
      usuario.telefonos = telefonosPorUsuario.get(usuario.id) || [];
      usuario.perfiles = perfilesPorUsuario.get(usuario.id) || [];
    }
    return usuarios;
  }

  async crear(datos) {
    const usuario = Usuario.crear(datos);
    return this.usuarios.crear(usuario);
  }

  async actualizar(id, datos) {
    const usuario = await this.usuarios.buscarActivoPorId(id);
    if (!usuario) throw new ErrorNoEncontrado(`No existe una persona con id ${id}`);
    usuario.actualizar(datos);
    const actualizado = await this.usuarios.actualizar(usuario);
    if (!actualizado) throw new ErrorNoEncontrado(`No existe una persona con id ${id}`);
    return actualizado;
  }

  async eliminar(id) {
    const eliminado = await this.usuarios.eliminarLogico(id);
    if (!eliminado) throw new ErrorNoEncontrado(`No existe una persona con id ${id}`);
    return { mensaje: `Persona con id ${id} eliminada (borrado lógico)` };
  }
}

module.exports = new UsuarioServicio();
module.exports.UsuarioServicio = UsuarioServicio;
