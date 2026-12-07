'use strict';

const PerfilSocial = require('../modelos/PerfilSocial');
const PerfilSocialRepositorio = require('../repositorios/PerfilSocialRepositorio');
const { http } = require('../utils/errores');

/** Reglas de los perfiles: persona y red existentes, y un solo perfil por red y persona (409). */
class PerfilSocialServicio {
  constructor({ perfiles = new PerfilSocialRepositorio(), personas, redes }) {
    this.perfiles = perfiles;
    this.personas = personas; // PersonaServicio
    this.redes = redes; // RedSocialServicio
  }

  listar() {
    return this.perfiles.listar();
  }

  async listarPorPersona(usuarioId) {
    await this.personas.obtener(usuarioId);
    return this.perfiles.listarPorPersona(usuarioId);
  }

  async obtener(redSocialId, usuarioId) {
    const perfil = await this.perfiles.buscar(redSocialId, usuarioId);
    if (!perfil) throw http.noEncontrado(`No existe un perfil de la persona ${usuarioId} en la red social ${redSocialId}`);
    return perfil;
  }

  async crear(cuerpo) {
    const perfil = PerfilSocial.desdeEntrada(cuerpo);
    await this.personas.exigirReferencia(perfil.usuarioId);
    await this.redes.exigirReferencia(perfil.redSocialId);
    if (await this.perfiles.existe(perfil.redSocialId, perfil.usuarioId)) {
      throw http.conflicto('La persona ya tiene un perfil en esa red social');
    }
    return this.perfiles.crear(perfil);
  }

  async actualizar(redSocialId, usuarioId, cuerpo) {
    const perfil = (await this.obtener(redSocialId, usuarioId)).actualizar(cuerpo);
    return this.perfiles.actualizarUrl(perfil);
  }

  async eliminar(redSocialId, usuarioId) {
    await this.obtener(redSocialId, usuarioId);
    await this.perfiles.eliminar(redSocialId, usuarioId);
  }
}

module.exports = PerfilSocialServicio;
