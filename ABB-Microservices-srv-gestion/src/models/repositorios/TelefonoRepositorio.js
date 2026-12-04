'use strict';

const BaseDatos = require('../../config/baseDatos');
const Telefono = require('../entidades/Telefono');

/**
 * Repository de personal_management.telefono.
 * Solo se muestran teléfonos de personas activas (borrado lógico).
 */
class TelefonoRepositorio {
  constructor(sql = BaseDatos.obtener()) {
    this.sql = sql;
  }

  async listar() {
    const filas = await this.sql`
      SELECT t.id, t.numero, t.tipo, t.estado, t.usuario_id
      FROM personal_management.telefono t
      JOIN personal_management.usuario u ON u.id = t.usuario_id AND u.estado = 1
      ORDER BY t.usuario_id, t.id`;
    return filas.map((f) => Telefono.desdeFila(f));
  }

  async listarPorUsuario(usuarioId) {
    const filas = await this.sql`
      SELECT id, numero, tipo, estado, usuario_id
      FROM personal_management.telefono
      WHERE usuario_id = ${usuarioId}
      ORDER BY id`;
    return filas.map((f) => Telefono.desdeFila(f));
  }

  async buscarPorId(id) {
    const [fila] = await this.sql`
      SELECT t.id, t.numero, t.tipo, t.estado, t.usuario_id
      FROM personal_management.telefono t
      JOIN personal_management.usuario u ON u.id = t.usuario_id AND u.estado = 1
      WHERE t.id = ${id}`;
    return fila ? Telefono.desdeFila(fila) : null;
  }

  /** ¿La persona ya tiene ese número? (excluyendo opcionalmente un teléfono) */
  async existeNumero(usuarioId, numero, excluirId = 0) {
    const [fila] = await this.sql`
      SELECT 1 AS existe
      FROM personal_management.telefono
      WHERE usuario_id = ${usuarioId} AND numero = ${numero} AND id <> ${excluirId}
      LIMIT 1`;
    return Boolean(fila);
  }

  async crear(telefono) {
    const [fila] = await this.sql`
      INSERT INTO personal_management.telefono (numero, tipo, estado, usuario_id)
      VALUES (${telefono.numero}, ${telefono.tipo}, ${telefono.estado}, ${telefono.usuarioId})
      RETURNING id, numero, tipo, estado, usuario_id`;
    return Telefono.desdeFila(fila);
  }

  async actualizar(telefono) {
    const [fila] = await this.sql`
      UPDATE personal_management.telefono
      SET numero = ${telefono.numero},
          tipo = ${telefono.tipo},
          estado = ${telefono.estado},
          usuario_id = ${telefono.usuarioId}
      WHERE id = ${telefono.id}
      RETURNING id, numero, tipo, estado, usuario_id`;
    return fila ? Telefono.desdeFila(fila) : null;
  }

  async eliminar(id) {
    const filas = await this.sql`
      DELETE FROM personal_management.telefono WHERE id = ${id} RETURNING id`;
    return filas.length === 1;
  }
}

module.exports = TelefonoRepositorio;
