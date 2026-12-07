'use strict';

const BaseDatos = require('../config/baseDatos');
const PerfilSocial = require('../modelos/PerfilSocial');

/** Patrón Repository: SQL de la tabla personal_management.perfil_social (llave red + persona). */
class PerfilSocialRepositorio {
  constructor(sql = BaseDatos.obtener()) {
    this.sql = sql;
  }

  /** Solo perfiles de personas activas, con el nombre de la red. */
  async listar() {
    const filas = await this.sql`
      SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red
      FROM personal_management.perfil_social p
      JOIN personal_management.usuario u ON u.id = p.usuario_id AND u.estado = 1
      JOIN personal_management.red_social r ON r.id = p.red_social_id
      ORDER BY p.usuario_id, r.nombre`;
    return filas.map(PerfilSocial.desdeFila);
  }

  async listarPorPersona(usuarioId) {
    const filas = await this.sql`
      SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red
      FROM personal_management.perfil_social p
      JOIN personal_management.red_social r ON r.id = p.red_social_id
      WHERE p.usuario_id = ${usuarioId} ORDER BY r.nombre`;
    return filas.map(PerfilSocial.desdeFila);
  }

  async buscar(redSocialId, usuarioId) {
    const [f] = await this.sql`
      SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red
      FROM personal_management.perfil_social p
      JOIN personal_management.usuario u ON u.id = p.usuario_id AND u.estado = 1
      JOIN personal_management.red_social r ON r.id = p.red_social_id
      WHERE p.red_social_id = ${redSocialId} AND p.usuario_id = ${usuarioId}`;
    return f ? PerfilSocial.desdeFila(f) : null;
  }

  async existe(redSocialId, usuarioId) {
    const [f] = await this.sql`
      SELECT 1 FROM personal_management.perfil_social
      WHERE red_social_id = ${redSocialId} AND usuario_id = ${usuarioId}`;
    return Boolean(f);
  }

  async crear(p) {
    await this.sql`
      INSERT INTO personal_management.perfil_social (red_social_id, usuario_id, url_perfil)
      VALUES (${p.redSocialId}, ${p.usuarioId}, ${p.urlPerfil})`;
    return this.buscar(p.redSocialId, p.usuarioId);
  }

  async actualizarUrl(p) {
    await this.sql`
      UPDATE personal_management.perfil_social SET url_perfil = ${p.urlPerfil}
      WHERE red_social_id = ${p.redSocialId} AND usuario_id = ${p.usuarioId}`;
    return this.buscar(p.redSocialId, p.usuarioId);
  }

  async eliminar(redSocialId, usuarioId) {
    const filas = await this.sql`
      DELETE FROM personal_management.perfil_social
      WHERE red_social_id = ${redSocialId} AND usuario_id = ${usuarioId} RETURNING red_social_id`;
    return filas.length === 1;
  }
}

module.exports = PerfilSocialRepositorio;
