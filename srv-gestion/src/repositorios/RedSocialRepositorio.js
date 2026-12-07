'use strict';

const BaseDatos = require('../config/baseDatos');
const RedSocial = require('../modelos/RedSocial');

/** Patrón Repository: SQL de la tabla personal_management.red_social. */
class RedSocialRepositorio {
  constructor(sql = BaseDatos.obtener()) {
    this.sql = sql;
  }

  async listar() {
    const filas = await this.sql`SELECT id, nombre, url FROM personal_management.red_social ORDER BY nombre`;
    return filas.map(RedSocial.desdeFila);
  }

  async buscar(id) {
    const [f] = await this.sql`SELECT id, nombre, url FROM personal_management.red_social WHERE id = ${id}`;
    return f ? RedSocial.desdeFila(f) : null;
  }

  /** El nombre es único sin importar mayúsculas. */
  async nombreOcupado(nombre, excluirId = 0) {
    const [f] = await this.sql`
      SELECT 1 FROM personal_management.red_social
      WHERE LOWER(nombre) = LOWER(${nombre}) AND id <> ${excluirId} LIMIT 1`;
    return Boolean(f);
  }

  async crear(r) {
    const [f] = await this.sql`
      INSERT INTO personal_management.red_social (nombre, url) VALUES (${r.nombre}, ${r.url})
      RETURNING id, nombre, url`;
    return RedSocial.desdeFila(f);
  }

  async actualizar(r) {
    const [f] = await this.sql`
      UPDATE personal_management.red_social SET nombre = ${r.nombre}, url = ${r.url}
      WHERE id = ${r.id} RETURNING id, nombre, url`;
    return f ? RedSocial.desdeFila(f) : null;
  }

  async contarPerfiles(id) {
    const [{ total }] = await this.sql`
      SELECT COUNT(*)::int AS total FROM personal_management.perfil_social WHERE red_social_id = ${id}`;
    return total;
  }

  async eliminar(id) {
    const filas = await this.sql`DELETE FROM personal_management.red_social WHERE id = ${id} RETURNING id`;
    return filas.length === 1;
  }
}

module.exports = RedSocialRepositorio;
