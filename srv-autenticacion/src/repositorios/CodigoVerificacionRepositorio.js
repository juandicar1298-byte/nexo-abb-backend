'use strict';

const BaseDatos = require('../config/baseDatos');

/** Patrón Repository: códigos de verificación (se guardan como huella HMAC, nunca en claro). */
class CodigoVerificacionRepositorio {
  constructor(sql = BaseDatos.obtener()) {
    this.sql = sql;
  }

  /** El reenvío anula los códigos anteriores. */
  async anularPendientes(cuentaId, q = this.sql) {
    await q`
      UPDATE authentication.codigo_verificacion SET invalidado = TRUE
      WHERE cuenta_id = ${cuentaId} AND usado_en IS NULL AND invalidado = FALSE`;
  }

  async crear({ cuentaId, huella, expiraEn }, q = this.sql) {
    await q`
      INSERT INTO authentication.codigo_verificacion (cuenta_id, codigo_hash, expira_en)
      VALUES (${cuentaId}, ${huella}, ${expiraEn})`;
  }

  async ultimoPendiente(cuentaId) {
    const [c] = await this.sql`
      SELECT id, codigo_hash, intentos, expira_en < NOW() AS expirado
      FROM authentication.codigo_verificacion
      WHERE cuenta_id = ${cuentaId} AND usado_en IS NULL AND invalidado = FALSE
      ORDER BY creado_en DESC, id DESC LIMIT 1`;
    return c || null;
  }

  /** Suma un intento si quedan; devuelve el total de intentos o null si ya no quedaban. */
  async sumarIntento(id, maximo) {
    const [c] = await this.sql`
      UPDATE authentication.codigo_verificacion SET intentos = intentos + 1
      WHERE id = ${id} AND intentos < ${maximo} RETURNING intentos`;
    return c ? c.intentos : null;
  }

  /** Un solo uso: solo marca el código si todavía no se había usado. */
  async usar(id, q = this.sql) {
    const filas = await q`
      UPDATE authentication.codigo_verificacion SET usado_en = NOW()
      WHERE id = ${id} AND usado_en IS NULL RETURNING id`;
    return filas.length === 1;
  }
}

module.exports = CodigoVerificacionRepositorio;
