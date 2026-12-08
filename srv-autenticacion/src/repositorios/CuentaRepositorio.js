'use strict';

const BaseDatos = require('../config/baseDatos');
const Cuenta = require('../modelos/Cuenta');

/**
 * Patrón Repository: aísla el SQL de authentication.cuenta y devuelve objetos Cuenta.
 * El parámetro q permite ejecutar la consulta dentro de una transacción.
 */
class CuentaRepositorio {
  constructor(sql = BaseDatos.obtener()) {
    this.sql = sql;
  }

  async porCorreo(correo, q = this.sql) {
    const [f] = await q`
      SELECT id, correo, nombre, password_hash, verificada, creado_en
      FROM authentication.cuenta WHERE correo = ${correo}`;
    return f ? Cuenta.desdeFila(f) : null;
  }

  async porId(id, q = this.sql) {
    const [f] = await q`
      SELECT id, correo, nombre, password_hash, verificada, creado_en
      FROM authentication.cuenta WHERE id = ${id}`;
    return f ? Cuenta.desdeFila(f) : null;
  }

  async crear({ correo, nombre, passwordHash = null, verificada = false }, q = this.sql) {
    const [f] = await q`
      INSERT INTO authentication.cuenta (correo, nombre, password_hash, verificada)
      VALUES (${correo}, ${nombre}, ${passwordHash}, ${verificada})
      RETURNING id, correo, nombre, password_hash, verificada, creado_en`;
    return Cuenta.desdeFila(f);
  }

  async marcarVerificada(id, q = this.sql) {
    await q`UPDATE authentication.cuenta SET verificada = TRUE, actualizado_en = NOW() WHERE id = ${id}`;
  }

  /** Al entrar con Google/Facebook sobre una cuenta sin verificar: se verifica y se anula la contraseña. */
  async verificarSinPassword(id, q = this.sql) {
    await q`
      UPDATE authentication.cuenta SET verificada = TRUE, password_hash = NULL, actualizado_en = NOW()
      WHERE id = ${id}`;
  }
}

module.exports = CuentaRepositorio;
