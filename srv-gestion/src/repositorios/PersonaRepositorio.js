'use strict';

const BaseDatos = require('../config/baseDatos');
const Persona = require('../modelos/Persona');

/**
 * Patrón Repository: aísla el SQL de la tabla personal_management.usuario.
 * Recibe y devuelve objetos Persona; los servicios no conocen el SQL.
 * Todas las consultas son parametrizadas (plantillas sql`...${valor}`).
 */
class PersonaRepositorio {
  constructor(sql = BaseDatos.obtener()) {
    this.sql = sql;
  }

  async listarActivas() {
    const filas = await this.sql`
      SELECT id, nombre, apellido, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha, ciudad, estado
      FROM personal_management.usuario WHERE estado = 1 ORDER BY apellido, nombre, id`;
    return filas.map(Persona.desdeFila);
  }

  async buscarActiva(id) {
    const [f] = await this.sql`
      SELECT id, nombre, apellido, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha, ciudad, estado
      FROM personal_management.usuario WHERE id = ${id} AND estado = 1`;
    return f ? Persona.desdeFila(f) : null;
  }

  async crear(p) {
    const [f] = await this.sql`
      INSERT INTO personal_management.usuario (nombre, apellido, fecha_nacimiento, ciudad)
      VALUES (${p.nombre}, ${p.apellido}, ${p.fechaNacimiento}::date, ${p.ciudad})
      RETURNING id, nombre, apellido, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha, ciudad, estado`;
    return Persona.desdeFila(f);
  }

  async actualizar(p) {
    const [f] = await this.sql`
      UPDATE personal_management.usuario
      SET nombre = ${p.nombre}, apellido = ${p.apellido}, fecha_nacimiento = ${p.fechaNacimiento}::date,
          ciudad = ${p.ciudad}, actualizado_en = NOW()
      WHERE id = ${p.id} AND estado = 1
      RETURNING id, nombre, apellido, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha, ciudad, estado`;
    return f ? Persona.desdeFila(f) : null;
  }

  /** Borrado lógico (estado = 0). Devuelve false si no había una persona activa con ese id. */
  async desactivar(id) {
    const filas = await this.sql`
      UPDATE personal_management.usuario SET estado = 0, actualizado_en = NOW()
      WHERE id = ${id} AND estado = 1 RETURNING id`;
    return filas.length === 1;
  }
}

module.exports = PersonaRepositorio;
