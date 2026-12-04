'use strict';

const BaseDatos = require('../../config/baseDatos');

/**
 * Repository del código de un solo uso que el callback OAuth entrega a la
 * app. La app lo cambia por el JWT, así el token nunca viaja en la URL.
 */
class CodigoIntercambioRepositorio {
  constructor(sql = BaseDatos.obtener()) {
    this.sql = sql;
  }

  async crear({ cuentaId, codigoHash, expiraEn }, conexion = this.sql) {
    await conexion`DELETE FROM authentication.codigo_intercambio WHERE expira_en < NOW() - INTERVAL '1 day'`;
    await conexion`
      INSERT INTO authentication.codigo_intercambio (cuenta_id, codigo_hash, expira_en)
      VALUES (${cuentaId}, ${codigoHash}, ${expiraEn})`;
  }

  /** Marca el código como usado de forma atómica y devuelve el id de la cuenta, o null. */
  async consumir(codigoHash, conexion = this.sql) {
    const [fila] = await conexion`
      UPDATE authentication.codigo_intercambio
      SET usado_en = NOW()
      WHERE codigo_hash = ${codigoHash} AND usado_en IS NULL AND expira_en > NOW()
      RETURNING cuenta_id`;
    return fila ? fila.cuenta_id : null;
  }
}

module.exports = CodigoIntercambioRepositorio;
