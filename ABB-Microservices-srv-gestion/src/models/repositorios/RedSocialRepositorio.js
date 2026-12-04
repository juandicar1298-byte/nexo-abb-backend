'use strict';

const BaseDatos = require('../../config/baseDatos');
const RedSocial = require('../entidades/RedSocial');

/** Repository de personal_management.red_social. */
class RedSocialRepositorio {
  constructor(sql = BaseDatos.obtener()) {
    this.sql = sql;
  }

  async listar() {
    const filas = await this.sql`
      SELECT id, nombre, url FROM personal_management.red_social ORDER BY nombre`;
    return filas.map((f) => RedSocial.desdeFila(f));
  }

  async buscarPorId(id) {
    const [fila] = await this.sql`
      SELECT id, nombre, url FROM personal_management.red_social WHERE id = ${id}`;
    return fila ? RedSocial.desdeFila(fila) : null;
  }

  /** Búsqueda sin distinguir mayúsculas, para impedir "Facebook" y "facebook". */
  async existeNombre(nombre, excluirId = 0) {
    const [fila] = await this.sql`
      SELECT 1 AS existe
      FROM personal_management.red_social
      WHERE LOWER(nombre) = LOWER(${nombre}) AND id <> ${excluirId}
      LIMIT 1`;
    return Boolean(fila);
  }

  async contarPerfiles(id) {
    const [fila] = await this.sql`
      SELECT COUNT(*)::int AS total
      FROM personal_management.perfil_social
      WHERE red_social_id = ${id}`;
    return fila.total;
  }

  async crear(red) {
    const [fila] = await this.sql`
      INSERT INTO personal_management.red_social (nombre, url)
      VALUES (${red.nombre}, ${red.url})
      RETURNING id, nombre, url`;
    return RedSocial.desdeFila(fila);
  }

  async actualizar(red) {
    const [fila] = await this.sql`
      UPDATE personal_management.red_social
      SET nombre = ${red.nombre}, url = ${red.url}
      WHERE id = ${red.id}
      RETURNING id, nombre, url`;
    return fila ? RedSocial.desdeFila(fila) : null;
  }

  async eliminar(id) {
    const filas = await this.sql`
      DELETE FROM personal_management.red_social WHERE id = ${id} RETURNING id`;
    return filas.length === 1;
  }
}

module.exports = RedSocialRepositorio;
