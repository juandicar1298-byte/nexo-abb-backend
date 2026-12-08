'use strict';

const BaseDatos = require('../config/baseDatos');

/** Patrón Repository: identidades de Google y Facebook vinculadas a una cuenta. */
class IdentidadRepositorio {
  constructor(sql = BaseDatos.obtener()) {
    this.sql = sql;
  }

  async cuentaDe(proveedor, proveedorUsuarioId, q = this.sql) {
    const [i] = await q`
      SELECT cuenta_id FROM authentication.identidad_oauth
      WHERE proveedor = ${proveedor} AND proveedor_usuario_id = ${proveedorUsuarioId}`;
    return i ? i.cuenta_id : null;
  }

  async vincular({ cuentaId, proveedor, proveedorUsuarioId, correo }, q = this.sql) {
    await q`
      INSERT INTO authentication.identidad_oauth (cuenta_id, proveedor, proveedor_usuario_id, correo)
      VALUES (${cuentaId}, ${proveedor}, ${proveedorUsuarioId}, ${correo})
      ON CONFLICT (proveedor, proveedor_usuario_id) DO NOTHING`;
  }

  async proveedores(cuentaId) {
    const filas = await this.sql`
      SELECT DISTINCT proveedor FROM authentication.identidad_oauth WHERE cuenta_id = ${cuentaId} ORDER BY proveedor`;
    return filas.map((f) => f.proveedor);
  }
}

module.exports = IdentidadRepositorio;
