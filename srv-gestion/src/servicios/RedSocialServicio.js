'use strict';

const RedSocial = require('../modelos/RedSocial');
const RedSocialRepositorio = require('../repositorios/RedSocialRepositorio');
const { http } = require('../utils/errores');

/** Reglas de las redes sociales: nombre único (409) y no borrar una red con perfiles (409). */
class RedSocialServicio {
  constructor({ redes = new RedSocialRepositorio() } = {}) {
    this.redes = redes;
  }

  listar() {
    return this.redes.listar();
  }

  async obtener(id) {
    const red = await this.redes.buscar(id);
    if (!red) throw http.noEncontrado(`No existe una red social con id ${id}`);
    return red;
  }

  /** Para un redSocialId que llega en el cuerpo: si no existe es una referencia inválida (400). */
  async exigirReferencia(redSocialId) {
    if (!(await this.redes.buscar(redSocialId))) {
      throw http.referencia('redSocialId', `La red social con id ${redSocialId} no existe`);
    }
  }

  async #nombreLibre(red) {
    if (await this.redes.nombreOcupado(red.nombre, red.id || 0)) {
      throw http.conflicto(`Ya existe una red social llamada '${red.nombre}'`);
    }
  }

  async crear(cuerpo) {
    const red = RedSocial.desdeEntrada(cuerpo);
    await this.#nombreLibre(red);
    return this.redes.crear(red);
  }

  async actualizar(id, cuerpo) {
    const red = (await this.obtener(id)).actualizar(cuerpo);
    await this.#nombreLibre(red);
    return this.redes.actualizar(red);
  }

  async eliminar(id) {
    await this.obtener(id);
    const total = await this.redes.contarPerfiles(id);
    if (total > 0) throw http.conflicto(`No se puede eliminar la red social: tiene ${total} perfil(es) asociado(s)`);
    await this.redes.eliminar(id);
  }
}

module.exports = RedSocialServicio;
