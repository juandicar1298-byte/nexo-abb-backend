'use strict';

const BaseDatos = require('../../config/baseDatos');
const PerfilSocial = require('../entidades/PerfilSocial');

/** Repository de personal_management.perfil_social (con el nombre de la red). */
class PerfilSocialRepositorio {
  constructor(sql = BaseDatos.obtener()) {
    this.sql = sql;
  }

  async listar() {
    const filas = await this.sql`
      SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red_social_nombre
      FROM personal_management.perfil_social p
      JOIN personal_management.usuario u ON u.id = p.usuario_id AND u.estado = 1
      JOIN personal_management.red_social r ON r.id = p.red_social_id
      ORDER BY p.usuario_id, r.nombre`;
    return filas.map((f) => PerfilSocial.desdeFila(f));
  }

  async listarPorUsuario(usuarioId) {
    const filas = await this.sql`
      SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red_social_nombre
      FROM personal_management.perfil_social p
      JOIN personal_management.red_social r ON r.id = p.red_social_id
      WHERE p.usuario_id = ${usuarioId}
      ORDER BY r.nombre`;
    return filas.map((f) => PerfilSocial.desdeFila(f));
  }

  async buscar(redSocialId, usuarioId) {
    const [fila] = await this.sql`
      SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red_social_nombre
      FROM personal_management.perfil_social p
      JOIN personal_management.usuario u ON u.id = p.usuario_id AND u.estado = 1
      JOIN personal_management.red_social r ON r.id = p.red_social_id
      WHERE p.red_social_id = ${redSocialId} AND p.usuario_id = ${usuarioId}`;
    return fila ? PerfilSocial.desdeFila(fila) : null;
  }

  async existe(redSocialId, usuarioId) {
    const [fila] = await this.sql`
      SELECT 1 AS existe
      FROM personal_management.perfil_social
      WHERE red_social_id = ${redSocialId} AND usuario_id = ${usuarioId}`;
    return Boolean(fila);
  }

  async crear(perfil) {
    await this.sql`
      INSERT INTO personal_management.perfil_social (red_social_id, usuario_id, url_perfil)
      VALUES (${perfil.redSocialId}, ${perfil.usuarioId}, ${perfil.urlPerfil})`;
    return this.buscar(perfil.redSocialId, perfil.usuarioId);
  }

  async actualizar(perfil) {
    await this.sql`
      UPDATE personal_management.perfil_social
      SET url_perfil = ${perfil.urlPerfil}
      WHERE red_social_id = ${perfil.redSocialId} AND usuario_id = ${perfil.usuarioId}`;
    return this.buscar(perfil.redSocialId, perfil.usuarioId);
  }

  async eliminar(redSocialId, usuarioId) {
    const filas = await this.sql`
      DELETE FROM personal_management.perfil_social
      WHERE red_social_id = ${redSocialId} AND usuario_id = ${usuarioId}
      RETURNING red_social_id`;
    return filas.length === 1;
  }
}

module.exports = PerfilSocialRepositorio;
