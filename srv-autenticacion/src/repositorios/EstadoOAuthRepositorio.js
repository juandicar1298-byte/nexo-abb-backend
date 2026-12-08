'use strict';

const BaseDatos = require('../config/baseDatos');

/** Patrón Repository: el state de OAuth se guarda en la base (no en memoria) como huella HMAC. */
class EstadoOAuthRepositorio {
  constructor(sql = BaseDatos.obtener()) {
    this.sql = sql;
  }

  async guardar({ huella, proveedor, expiraEn }) {
    await this.sql`DELETE FROM authentication.estado_oauth WHERE expira_en < NOW()`;
    await this.sql`
      INSERT INTO authentication.estado_oauth (state_hash, proveedor, expira_en)
      VALUES (${huella}, ${proveedor}, ${expiraEn})`;
  }

  /** Borra el state (un solo uso) y dice si era válido para ese proveedor. */
  async consumir({ huella, proveedor }) {
    const [e] = await this.sql`
      DELETE FROM authentication.estado_oauth WHERE state_hash = ${huella}
      RETURNING proveedor, expira_en > NOW() AS vigente`;
    return Boolean(e && e.vigente && e.proveedor === proveedor);
  }
}

module.exports = EstadoOAuthRepositorio;
