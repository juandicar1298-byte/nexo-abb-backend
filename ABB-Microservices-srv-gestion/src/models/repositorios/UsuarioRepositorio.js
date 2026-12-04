'use strict';

const BaseDatos = require('../../config/baseDatos');
const Usuario = require('../entidades/Usuario');

/**
 * Patrón Repository: todo el SQL de personal_management.usuario.
 * Consultas parametrizadas; la fecha se devuelve como texto AAAA-MM-DD
 * para no sufrir corrimientos por zona horaria.
 */
class UsuarioRepositorio {
  constructor(sql = BaseDatos.obtener()) {
    this.sql = sql;
  }

  async listarActivos() {
    const filas = await this.sql`
      SELECT id, nombre, apellido, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento, ciudad, estado
      FROM personal_management.usuario
      WHERE estado = 1
      ORDER BY apellido, nombre, id`;
    return filas.map((f) => Usuario.desdeFila(f));
  }

  async buscarActivoPorId(id) {
    const [fila] = await this.sql`
      SELECT id, nombre, apellido, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento, ciudad, estado
      FROM personal_management.usuario
      WHERE id = ${id} AND estado = 1`;
    return fila ? Usuario.desdeFila(fila) : null;
  }

  async crear(usuario) {
    const [fila] = await this.sql`
      INSERT INTO personal_management.usuario (nombre, apellido, fecha_nacimiento, ciudad)
      VALUES (${usuario.nombre}, ${usuario.apellido}, ${usuario.fechaNacimiento}::date, ${usuario.ciudad})
      RETURNING id, nombre, apellido, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento, ciudad, estado`;
    return Usuario.desdeFila(fila);
  }

  async actualizar(usuario) {
    const [fila] = await this.sql`
      UPDATE personal_management.usuario
      SET nombre = ${usuario.nombre},
          apellido = ${usuario.apellido},
          fecha_nacimiento = ${usuario.fechaNacimiento}::date,
          ciudad = ${usuario.ciudad},
          actualizado_en = NOW()
      WHERE id = ${usuario.id} AND estado = 1
      RETURNING id, nombre, apellido, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento, ciudad, estado`;
    return fila ? Usuario.desdeFila(fila) : null;
  }

  /** Borrado lógico: estado = 0. Devuelve false si no existía o ya estaba eliminado. */
  async eliminarLogico(id) {
    const filas = await this.sql`
      UPDATE personal_management.usuario
      SET estado = 0, actualizado_en = NOW()
      WHERE id = ${id} AND estado = 1
      RETURNING id`;
    return filas.length === 1;
  }
}

module.exports = UsuarioRepositorio;
