'use strict';

const Persona = require('../modelos/Persona');
const PersonaRepositorio = require('../repositorios/PersonaRepositorio');
const TelefonoRepositorio = require('../repositorios/TelefonoRepositorio');
const PerfilSocialRepositorio = require('../repositorios/PerfilSocialRepositorio');
const { http } = require('../utils/errores');

/** Reglas de negocio de las personas: borrado lógico, 404 y detalle con teléfonos y perfiles. */
class PersonaServicio {
  constructor({
    personas = new PersonaRepositorio(),
    telefonos = new TelefonoRepositorio(),
    perfiles = new PerfilSocialRepositorio(),
  } = {}) {
    this.personas = personas;
    this.telefonos = telefonos;
    this.perfiles = perfiles;
  }

  listar() {
    return this.personas.listarActivas();
  }

  /** Persona activa o 404 (para rutas /usuarios/:id). */
  async obtener(id) {
    const persona = await this.personas.buscarActiva(id);
    if (!persona) throw http.noEncontrado(`No existe una persona con id ${id}`);
    return persona;
  }

  /** Para un usuarioId que llega en el cuerpo: si no existe es una referencia inválida (400). */
  async exigirReferencia(usuarioId) {
    if (!(await this.personas.buscarActiva(usuarioId))) {
      throw http.referencia('usuarioId', `La persona con id ${usuarioId} no existe`);
    }
  }

  async detalle(id) {
    const persona = await this.obtener(id);
    const [telefonos, perfiles] = await Promise.all([
      this.telefonos.listarPorPersona(id),
      this.perfiles.listarPorPersona(id),
    ]);
    return { ...persona.toJSON(), telefonos, perfilesSociales: perfiles };
  }

  /** Todas las personas activas con sus teléfonos y perfiles (lo usa srv-reportes). */
  async listarCompleto() {
    const [personas, telefonos, perfiles] = await Promise.all([
      this.personas.listarActivas(),
      this.telefonos.listar(),
      this.perfiles.listar(),
    ]);
    const agrupar = (lista) => lista.reduce((mapa, x) => {
      if (!mapa.has(x.usuarioId)) mapa.set(x.usuarioId, []);
      mapa.get(x.usuarioId).push(x);
      return mapa;
    }, new Map());
    const tel = agrupar(telefonos);
    const per = agrupar(perfiles);
    return personas.map((p) => ({ ...p.toJSON(), telefonos: tel.get(p.id) || [], perfilesSociales: per.get(p.id) || [] }));
  }

  crear(cuerpo) {
    return this.personas.crear(Persona.desdeEntrada(cuerpo));
  }

  async actualizar(id, cuerpo) {
    const persona = (await this.obtener(id)).actualizar(cuerpo);
    const guardada = await this.personas.actualizar(persona);
    if (!guardada) throw http.noEncontrado(`No existe una persona con id ${id}`);
    return guardada;
  }

  /** Borrado lógico: estado = 0. Sus teléfonos y perfiles quedan ocultos con ella. */
  async eliminar(id) {
    if (!(await this.personas.desactivar(id))) throw http.noEncontrado(`No existe una persona con id ${id}`);
  }
}

module.exports = PersonaServicio;
