'use strict';

const sql = require('./db');

// Columnas públicas de una cuenta (el hash se pide aparte solo cuando hace falta)
const CUENTA = 'id, correo, nombre, password_hash, verificada, creado_en';

const cuentas = {
  async porCorreo(correo, q = sql) {
    const [c] = await q.unsafe(`SELECT ${CUENTA} FROM authentication.cuenta WHERE correo = $1`, [correo]);
    return c || null;
  },

  async porId(id, q = sql) {
    const [c] = await q.unsafe(`SELECT ${CUENTA} FROM authentication.cuenta WHERE id = $1`, [id]);
    return c || null;
  },

  async crear({ correo, nombre, passwordHash = null, verificada = false }, q = sql) {
    const [c] = await q.unsafe(
      `INSERT INTO authentication.cuenta (correo, nombre, password_hash, verificada)
       VALUES ($1, $2, $3, $4) RETURNING ${CUENTA}`,
      [correo, nombre, passwordHash, verificada],
    );
    return c;
  },

  async verificar(id, q = sql) {
    await q`UPDATE authentication.cuenta SET verificada = TRUE, actualizado_en = NOW() WHERE id = ${id}`;
  },

  /** Al entrar con Google/Facebook sobre una cuenta sin verificar: se verifica y se anula la contraseña. */
  async verificarSinPassword(id, q = sql) {
    await q`UPDATE authentication.cuenta SET verificada = TRUE, password_hash = NULL, actualizado_en = NOW() WHERE id = ${id}`;
  },
};

const codigos = {
  async anularPendientes(cuentaId, q = sql) {
    await q`
      UPDATE authentication.codigo_verificacion SET invalidado = TRUE
      WHERE cuenta_id = ${cuentaId} AND usado_en IS NULL AND invalidado = FALSE`;
  },

  async crear({ cuentaId, huella, expiraEn }, q = sql) {
    await q`
      INSERT INTO authentication.codigo_verificacion (cuenta_id, codigo_hash, expira_en)
      VALUES (${cuentaId}, ${huella}, ${expiraEn})`;
  },

  async ultimoPendiente(cuentaId) {
    const [c] = await sql`
      SELECT id, codigo_hash, intentos, expira_en < NOW() AS expirado
      FROM authentication.codigo_verificacion
      WHERE cuenta_id = ${cuentaId} AND usado_en IS NULL AND invalidado = FALSE
      ORDER BY creado_en DESC, id DESC LIMIT 1`;
    return c || null;
  },

  /** Suma un intento si quedan; devuelve el total de intentos o null si ya no quedaban. */
  async sumarIntento(id, maximo) {
    const [c] = await sql`
      UPDATE authentication.codigo_verificacion SET intentos = intentos + 1
      WHERE id = ${id} AND intentos < ${maximo} RETURNING intentos`;
    return c ? c.intentos : null;
  },

  async usar(id, q = sql) {
    const filas = await q`
      UPDATE authentication.codigo_verificacion SET usado_en = NOW()
      WHERE id = ${id} AND usado_en IS NULL RETURNING id`;
    return filas.length === 1;
  },
};

const estados = {
  async guardar({ huella, proveedor, expiraEn }) {
    await sql`DELETE FROM authentication.estado_oauth WHERE expira_en < NOW()`;
    await sql`
      INSERT INTO authentication.estado_oauth (state_hash, proveedor, expira_en)
      VALUES (${huella}, ${proveedor}, ${expiraEn})`;
  },

  /** Borra el state (un solo uso) y dice si era válido. */
  async consumir({ huella, proveedor }) {
    const [e] = await sql`
      DELETE FROM authentication.estado_oauth WHERE state_hash = ${huella}
      RETURNING proveedor, expira_en > NOW() AS vigente`;
    return Boolean(e && e.vigente && e.proveedor === proveedor);
  },
};

const identidades = {
  async cuentaDe(proveedor, proveedorUsuarioId, q = sql) {
    const [i] = await q`
      SELECT cuenta_id FROM authentication.identidad_oauth
      WHERE proveedor = ${proveedor} AND proveedor_usuario_id = ${proveedorUsuarioId}`;
    return i ? i.cuenta_id : null;
  },

  async vincular({ cuentaId, proveedor, proveedorUsuarioId, correo }, q = sql) {
    await q`
      INSERT INTO authentication.identidad_oauth (cuenta_id, proveedor, proveedor_usuario_id, correo)
      VALUES (${cuentaId}, ${proveedor}, ${proveedorUsuarioId}, ${correo})
      ON CONFLICT (proveedor, proveedor_usuario_id) DO NOTHING`;
  },

  async proveedores(cuentaId) {
    const filas = await sql`
      SELECT DISTINCT proveedor FROM authentication.identidad_oauth WHERE cuenta_id = ${cuentaId} ORDER BY proveedor`;
    return filas.map((f) => f.proveedor);
  },
};

const intercambios = {
  async crear({ cuentaId, huella, expiraEn }) {
    await sql`DELETE FROM authentication.codigo_intercambio WHERE expira_en < NOW() - INTERVAL '1 day'`;
    await sql`
      INSERT INTO authentication.codigo_intercambio (cuenta_id, codigo_hash, expira_en)
      VALUES (${cuentaId}, ${huella}, ${expiraEn})`;
  },

  /** Marca el código como usado si está vigente y devuelve el id de la cuenta. */
  async consumir(huella) {
    const [c] = await sql`
      UPDATE authentication.codigo_intercambio SET usado_en = NOW()
      WHERE codigo_hash = ${huella} AND usado_en IS NULL AND expira_en > NOW()
      RETURNING cuenta_id`;
    return c ? c.cuenta_id : null;
  },
};

module.exports = { sql, cuentas, codigos, estados, identidades, intercambios };
