'use strict';

const { Validar, asignarCampos } = require('../../utils/validacion');

const CAMPOS_CREACION = Object.freeze(['redSocialId', 'usuarioId', 'urlPerfil']);
const CAMPOS_EDITABLES = Object.freeze(['urlPerfil']);

/**
 * Entidad de dominio PERFIL_SOCIAL: relación persona <-> red social.
 * La llave es (redSocialId, usuarioId); al actualizar solo cambia la URL.
 */
class PerfilSocial {
  #redSocialId = null;
  #usuarioId = null;
  #urlPerfil = null;
  #nombreRedSocial = null;

  static crear(datos) {
    const perfil = new PerfilSocial();
    asignarCampos(perfil, datos, CAMPOS_CREACION, { todos: true });
    return perfil;
  }

  static desdeFila(fila) {
    const perfil = new PerfilSocial();
    perfil.#redSocialId = fila.red_social_id;
    perfil.#usuarioId = fila.usuario_id;
    perfil.#urlPerfil = fila.url_perfil;
    perfil.#nombreRedSocial = fila.red_social_nombre ?? null;
    return perfil;
  }

  actualizar(datos) {
    asignarCampos(this, datos, CAMPOS_EDITABLES, { todos: false });
  }

  get redSocialId() {
    return this.#redSocialId;
  }

  set redSocialId(valor) {
    this.#redSocialId = Validar.id(valor, 'redSocialId');
  }

  get usuarioId() {
    return this.#usuarioId;
  }

  set usuarioId(valor) {
    this.#usuarioId = Validar.id(valor, 'usuarioId');
  }

  get urlPerfil() {
    return this.#urlPerfil;
  }

  set urlPerfil(valor) {
    this.#urlPerfil = Validar.url(valor, { campo: 'urlPerfil', max: 255 });
  }

  get nombreRedSocial() {
    return this.#nombreRedSocial;
  }

  toJSON() {
    return {
      redSocialId: this.#redSocialId,
      usuarioId: this.#usuarioId,
      redSocial: this.#nombreRedSocial,
      urlPerfil: this.#urlPerfil,
    };
  }
}

module.exports = PerfilSocial;
