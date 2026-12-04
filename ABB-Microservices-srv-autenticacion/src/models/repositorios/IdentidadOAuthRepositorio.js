'use strict';

const BaseDatos = require('../../config/baseDatos');

/** Repository de las identidades de Google / Facebook vinculadas a cuentas. */
class IdentidadOAuthRepositorio {
  constructor(sql = BaseDatos.obtener()) {
    this.sql = sql;
  }

  async buscarCuentaId(proveedor, proveedorUsuarioId, conexion = this.sql) {
    const [fila] = await conexion`
      SELECT cuenta_id
      FROM authentication.identidad_oauth
      WHERE proveedor = ${proveedor} AND proveedor_usuario_id = ${proveedorUsuarioId}`;
    return fila ? fila.cuenta_id : null;
  }

  async vincular({ cuentaId, proveedor, proveedorUsuarioId, correo }, conexion = this.sql) {
    await conexion`
      INSERT INTO authentication.identidad_oauth (cuenta_id, proveedor, proveedor_usuario_id, correo)
      VALUES (${cuentaId}, ${proveedor}, ${proveedorUsuarioId}, ${correo})
      ON CONFLICT (proveedor, proveedor_usuario_id) DO NOTHING`;
  }

  async listarProveedores(cuentaId, conexion = this.sql) {
    const filas = await conexion`
      SELECT DISTINCT proveedor
      FROM authentication.identidad_oauth
      WHERE cuenta_id = ${cuentaId}
      ORDER BY proveedor`;
    return filas.map((f) => f.proveedor);
  }
}

module.exports = IdentidadOAuthRepositorio;
