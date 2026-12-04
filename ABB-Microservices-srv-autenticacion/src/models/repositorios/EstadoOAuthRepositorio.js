'use strict';

const BaseDatos = require('../../config/baseDatos');

/**
 * Repository del parámetro "state" de OAuth 2.0. Se guarda en la base de
 * datos (no en memoria) porque el servicio puede reiniciarse entre la ida
 * al proveedor y el regreso al callback.
 */
class EstadoOAuthRepositorio {
  constructor(sql = BaseDatos.obtener()) {
    this.sql = sql;
  }

  async guardar({ stateHash, proveedor, expiraEn }, conexion = this.sql) {
    await conexion`DELETE FROM authentication.estado_oauth WHERE expira_en < NOW()`;
    await conexion`
      INSERT INTO authentication.estado_oauth (state_hash, proveedor, expira_en)
      VALUES (${stateHash}, ${proveedor}, ${expiraEn})`;
  }

  /** Consume (borra) el state. Devuelve true solo si existía, era del proveedor y no había vencido. */
  async consumir({ stateHash, proveedor }, conexion = this.sql) {
    const filas = await conexion`
      DELETE FROM authentication.estado_oauth
      WHERE state_hash = ${stateHash} AND proveedor = ${proveedor} AND expira_en > NOW()
      RETURNING state_hash`;
    return filas.length === 1;
  }
}

module.exports = EstadoOAuthRepositorio;
