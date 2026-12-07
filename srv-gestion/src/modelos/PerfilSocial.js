'use strict';

const { reglas, asignar } = require('../validaciones/reglas');

const validarRed = reglas.id('redSocialId');
const validarUsuario = reglas.id('usuarioId');
const validarUrl = reglas.url('urlPerfil');

/** Perfil de una persona en una red social (llave compuesta red + persona). */
class PerfilSocial {
  static CAMPOS = ['redSocialId', 'usuarioId', 'urlPerfil'];

  #redSocialId = null;
  #usuarioId = null;
  #urlPerfil = '';
  #redSocial = null; // nombre de la red, solo de lectura

  static desdeEntrada(cuerpo) {
    return asignar(new PerfilSocial(), cuerpo, PerfilSocial.CAMPOS);
  }

  static desdeFila(f) {
    const p = new PerfilSocial();
    p.#redSocialId = f.red_social_id;
    p.#usuarioId = f.usuario_id;
    p.#urlPerfil = f.url_perfil;
    p.#redSocial = f.red ?? null;
    return p;
  }

  /** La llave (red y persona) no cambia: solo se edita la dirección del perfil. */
  actualizar(cuerpo) {
    return asignar(this, cuerpo, ['urlPerfil']);
  }

  get redSocialId() { return this.#redSocialId; }
  set redSocialId(v) { this.#redSocialId = validarRed(v); }
  get usuarioId() { return this.#usuarioId; }
  set usuarioId(v) { this.#usuarioId = validarUsuario(v); }
  get urlPerfil() { return this.#urlPerfil; }
  set urlPerfil(v) { this.#urlPerfil = validarUrl(v); }
  get redSocial() { return this.#redSocial; }

  toJSON() {
    return { redSocialId: this.#redSocialId, usuarioId: this.#usuarioId, redSocial: this.#redSocial, urlPerfil: this.#urlPerfil };
  }
}

module.exports = PerfilSocial;
