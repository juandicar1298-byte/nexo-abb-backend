'use strict';

const BaseDatos = require('../../config/baseDatos');
const Cuenta = require('../entidades/Cuenta');

/**
 * Patrón Repository: aísla todo el SQL de la tabla authentication.cuenta.
 * Todas las consultas son parametrizadas (tagged templates de `postgres`).
 * El parámetro `conexion` permite ejecutar dentro de una transacción.
 */
class CuentaRepositorio {
  constructor(sql = BaseDatos.obtener()) {
    this.sql = sql;
  }

  async buscarPorCorreo(correo, conexion = this.sql) {
    const [fila] = await conexion`
      SELECT id, correo, nombre, password_hash, verificada, creado_en
      FROM authentication.cuenta
      WHERE correo = ${correo}`;
    return fila ? Cuenta.desdeFila(fila) : null;
  }

  async buscarPorId(id, conexion = this.sql) {
    const [fila] = await conexion`
      SELECT id, correo, nombre, password_hash, verificada, creado_en
      FROM authentication.cuenta
      WHERE id = ${id}`;
    return fila ? Cuenta.desdeFila(fila) : null;
  }

  async crear({ correo, nombre, passwordHash = null, verificada = false }, conexion = this.sql) {
    const [fila] = await conexion`
      INSERT INTO authentication.cuenta (correo, nombre, password_hash, verificada)
      VALUES (${correo}, ${nombre}, ${passwordHash}, ${verificada})
      RETURNING id, correo, nombre, password_hash, verificada, creado_en`;
    return Cuenta.desdeFila(fila);
  }

  async marcarVerificada(id, conexion = this.sql) {
    await conexion`
      UPDATE authentication.cuenta
      SET verificada = TRUE, actualizado_en = NOW()
      WHERE id = ${id}`;
  }

  /**
   * Caso OAuth sobre una cuenta NO verificada con el mismo correo: se
   * verifica la cuenta y se borra su contraseña, para que quien la registró
   * sin ser dueño del correo no pueda entrar.
   */
  async verificarYQuitarPassword(id, conexion = this.sql) {
    await conexion`
      UPDATE authentication.cuenta
      SET verificada = TRUE, password_hash = NULL, actualizado_en = NOW()
      WHERE id = ${id}`;
  }
}

module.exports = CuentaRepositorio;
