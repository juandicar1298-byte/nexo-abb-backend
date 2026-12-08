'use strict';

const BaseDatos = require('../config/baseDatos');

/** Patrón Repository: código de un solo uso que la app cambia por el JWT después de Google/Facebook. */
class CodigoIntercambioRepositorio {
  constructor(sql = BaseDatos.obtener()) {
    this.sql = sql;
  }

  async crear({ cuentaId, huella, expiraEn }) {
    await this.sql`DELETE FROM authentication.codigo_intercambio WHERE expira_en < NOW() - INTERVAL '1 day'`;
    await this.sql`
      INSERT INTO authentication.codigo_intercambio (cuenta_id, codigo_hash, expira_en)
      VALUES (${cuentaId}, ${huella}, ${expiraEn})`;
  }

  /** Marca el código como usado si está vigente y devuelve el id de la cuenta. */
  async consumir(huella) {
    const [c] = await this.sql`
      UPDATE authentication.codigo_intercambio SET usado_en = NOW()
      WHERE codigo_hash = ${huella} AND usado_en IS NULL AND expira_en > NOW()
      RETURNING cuenta_id`;
    return c ? c.cuenta_id : null;
  }
}

module.exports = CodigoIntercambioRepositorio;
