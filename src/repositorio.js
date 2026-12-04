'use strict';

const sql = require('./db');

/**
 * Todo el SQL del esquema "authentication". Consultas parametrizadas;
 * el parámetro `db` permite correrlas dentro de una transacción.
 */

const cuentas = {
  async porCorreo(correo, db = sql) {
    const [fila] = await db`SELECT id, correo, nombre, password_hash, verificada, creado_en FROM authentication.cuenta WHERE correo = ${correo}`;
    return fila || null;
  },

  async porId(id, db = sql) {
    const [fila] = await db`SELECT id, correo, nombre, password_hash, verificada, creado_en FROM authentication.cuenta WHERE id = ${id}`;
    return fila || null;
  },

  async crear({ correo, nombre, passwordHash = null, verificada = false }, db = sql) {
    const [fila] = await db`
      INSERT INTO authentication.cuenta (correo, nombre, password_hash, verificada)
      VALUES (${correo}, ${nombre}, ${passwordHash}, ${verificada})
      RETURNING id, correo, nombre, password_hash, verificada, creado_en`;
    return fila;
  },

  async marcarVerificada(id, db = sql) {
    await db`UPDATE authentication.cuenta SET verificada = TRUE, actualizado_en = NOW() WHERE id = ${id}`;
  },

  /** OAuth sobre una cuenta sin verificar: se verifica y se borra la contraseña de quien la registró. */
  async verificarSinPassword(id, db = sql) {
    await db`
      UPDATE authentication.cuenta
      SET verificada = TRUE, password_hash = NULL, actualizado_en = NOW()
      WHERE id = ${id}`;
  },
};

const codigosVerificacion = {
  async invalidarPendientes(cuentaId, db = sql) {
    await db`
      UPDATE authentication.codigo_verificacion SET invalidado = TRUE
      WHERE cuenta_id = ${cuentaId} AND usado_en IS NULL AND invalidado = FALSE`;
  },

  async crear({ cuentaId, codigoHash, expiraEn }, db = sql) {
    await db`
      INSERT INTO authentication.codigo_verificacion (cuenta_id, codigo_hash, expira_en)
      VALUES (${cuentaId}, ${codigoHash}, ${expiraEn})`;
  },

  async pendiente(cuentaId, db = sql) {
    const [fila] = await db`
      SELECT id, codigo_hash, intentos, (expira_en <= NOW()) AS expirado
      FROM authentication.codigo_verificacion
      WHERE cuenta_id = ${cuentaId} AND usado_en IS NULL AND invalidado = FALSE
      ORDER BY creado_en DESC, id DESC
      LIMIT 1`;
    return fila || null;
  },

  /** Suma un intento si no se llegó al máximo; devuelve los intentos usados o null. */
  async sumarIntento(id, maximo, db = sql) {
    const [fila] = await db`
      UPDATE authentication.codigo_verificacion SET intentos = intentos + 1
      WHERE id = ${id} AND intentos < ${maximo}
      RETURNING intentos`;
    return fila ? fila.intentos : null;
  },

  async marcarUsado(id, db = sql) {
    const filas = await db`
      UPDATE authentication.codigo_verificacion SET usado_en = NOW()
      WHERE id = ${id} AND usado_en IS NULL AND invalidado = FALSE
      RETURNING id`;
    return filas.length === 1;
  },
};

const estadosOAuth = {
  async guardar({ stateHash, proveedor, expiraEn }, db = sql) {
    await db`DELETE FROM authentication.estado_oauth WHERE expira_en < NOW()`;
    await db`
      INSERT INTO authentication.estado_oauth (state_hash, proveedor, expira_en)
      VALUES (${stateHash}, ${proveedor}, ${expiraEn})`;
  },

  /** Borra el state; true solo si existía, era del proveedor y no había vencido. */
  async consumir({ stateHash, proveedor }, db = sql) {
    const filas = await db`
      DELETE FROM authentication.estado_oauth
      WHERE state_hash = ${stateHash} AND proveedor = ${proveedor} AND expira_en > NOW()
      RETURNING state_hash`;
    return filas.length === 1;
  },
};

const identidades = {
  async cuentaId(proveedor, proveedorUsuarioId, db = sql) {
    const [fila] = await db`
      SELECT cuenta_id FROM authentication.identidad_oauth
      WHERE proveedor = ${proveedor} AND proveedor_usuario_id = ${proveedorUsuarioId}`;
    return fila ? fila.cuenta_id : null;
  },

  async vincular({ cuentaId, proveedor, proveedorUsuarioId, correo }, db = sql) {
    await db`
      INSERT INTO authentication.identidad_oauth (cuenta_id, proveedor, proveedor_usuario_id, correo)
      VALUES (${cuentaId}, ${proveedor}, ${proveedorUsuarioId}, ${correo})
      ON CONFLICT (proveedor, proveedor_usuario_id) DO NOTHING`;
  },

  async proveedores(cuentaId, db = sql) {
    const filas = await db`
      SELECT DISTINCT proveedor FROM authentication.identidad_oauth
      WHERE cuenta_id = ${cuentaId} ORDER BY proveedor`;
    return filas.map((f) => f.proveedor);
  },
};

const codigosIntercambio = {
  async crear({ cuentaId, codigoHash, expiraEn }, db = sql) {
    await db`DELETE FROM authentication.codigo_intercambio WHERE expira_en < NOW() - INTERVAL '1 day'`;
    await db`
      INSERT INTO authentication.codigo_intercambio (cuenta_id, codigo_hash, expira_en)
      VALUES (${cuentaId}, ${codigoHash}, ${expiraEn})`;
  },

  /** Marca el código como usado de forma atómica; devuelve el id de la cuenta o null. */
  async consumir(codigoHash, db = sql) {
    const [fila] = await db`
      UPDATE authentication.codigo_intercambio SET usado_en = NOW()
      WHERE codigo_hash = ${codigoHash} AND usado_en IS NULL AND expira_en > NOW()
      RETURNING cuenta_id`;
    return fila ? fila.cuenta_id : null;
  },
};

module.exports = { sql, cuentas, codigosVerificacion, estadosOAuth, identidades, codigosIntercambio };
