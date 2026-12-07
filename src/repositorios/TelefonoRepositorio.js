'use strict';

const BaseDatos = require('../config/baseDatos');
const Telefono = require('../modelos/Telefono');

/** Patrón Repository: SQL de la tabla personal_management.telefono. */
class TelefonoRepositorio {
  constructor(sql = BaseDatos.obtener()) {
    this.sql = sql;
  }

  /** Solo teléfonos de personas activas. */
  async listar() {
    const filas = await this.sql`
      SELECT t.id, t.numero, t.tipo, t.estado, t.usuario_id
      FROM personal_management.telefono t
      JOIN personal_management.usuario u ON u.id = t.usuario_id AND u.estado = 1
      ORDER BY t.usuario_id, t.id`;
    return filas.map(Telefono.desdeFila);
  }

  async listarPorPersona(usuarioId) {
    const filas = await this.sql`
      SELECT id, numero, tipo, estado, usuario_id FROM personal_management.telefono
      WHERE usuario_id = ${usuarioId} ORDER BY id`;
    return filas.map(Telefono.desdeFila);
  }

  async buscar(id) {
    const [f] = await this.sql`
      SELECT t.id, t.numero, t.tipo, t.estado, t.usuario_id
      FROM personal_management.telefono t
      JOIN personal_management.usuario u ON u.id = t.usuario_id AND u.estado = 1
      WHERE t.id = ${id}`;
    return f ? Telefono.desdeFila(f) : null;
  }

  async numeroRepetido(usuarioId, numero, excluirId = 0) {
    const [f] = await this.sql`
      SELECT 1 FROM personal_management.telefono
      WHERE usuario_id = ${usuarioId} AND numero = ${numero} AND id <> ${excluirId} LIMIT 1`;
    return Boolean(f);
  }

  async crear(t) {
    const [f] = await this.sql`
      INSERT INTO personal_management.telefono (numero, tipo, estado, usuario_id)
      VALUES (${t.numero}, ${t.tipo}, ${t.estado}, ${t.usuarioId})
      RETURNING id, numero, tipo, estado, usuario_id`;
    return Telefono.desdeFila(f);
  }

  async actualizar(t) {
    const [f] = await this.sql`
      UPDATE personal_management.telefono
      SET numero = ${t.numero}, tipo = ${t.tipo}, estado = ${t.estado}, usuario_id = ${t.usuarioId}
      WHERE id = ${t.id}
      RETURNING id, numero, tipo, estado, usuario_id`;
    return f ? Telefono.desdeFila(f) : null;
  }

  async eliminar(id) {
    const filas = await this.sql`DELETE FROM personal_management.telefono WHERE id = ${id} RETURNING id`;
    return filas.length === 1;
  }
}

module.exports = TelefonoRepositorio;
