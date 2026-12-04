'use strict';

const RedSocial = require('../models/entidades/RedSocial');
const RedSocialRepositorio = require('../models/repositorios/RedSocialRepositorio');
const { construirCadena, ValidarNombreRedUnico, ValidarRedSinPerfiles } = require('../validaciones/cadenaValidacion');
const { ErrorNoEncontrado } = require('../utils/errores');

/** Casos de uso del catálogo de redes sociales. */
class RedSocialServicio {
  constructor({ redSocialRepositorio = new RedSocialRepositorio() } = {}) {
    this.redes = redSocialRepositorio;
    this.validacionesEscritura = construirCadena(new ValidarNombreRedUnico(redSocialRepositorio));
    this.validacionesEliminacion = construirCadena(new ValidarRedSinPerfiles(redSocialRepositorio));
  }

  async listar() {
    return this.redes.listar();
  }

  async obtener(id) {
    const red = await this.redes.buscarPorId(id);
    if (!red) throw new ErrorNoEncontrado(`No existe una red social con id ${id}`);
    return red;
  }

  async crear(datos) {
    const red = RedSocial.crear(datos);
    await this.validacionesEscritura.manejar({ nombre: red.nombre, excluirId: 0 });
    return this.redes.crear(red);
  }

  async actualizar(id, datos) {
    const red = await this.obtener(id);
    red.actualizar(datos);
    await this.validacionesEscritura.manejar({ nombre: red.nombre, excluirId: red.id });
    return this.redes.actualizar(red);
  }

  async eliminar(id) {
    await this.obtener(id);
    // 409 si la red tiene perfiles asociados
    await this.validacionesEliminacion.manejar({ redSocialId: id });
    await this.redes.eliminar(id);
    return { mensaje: `Red social con id ${id} eliminada` };
  }
}

module.exports = new RedSocialServicio();
module.exports.RedSocialServicio = RedSocialServicio;
