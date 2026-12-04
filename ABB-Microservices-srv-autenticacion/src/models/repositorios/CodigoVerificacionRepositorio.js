'use strict';

const BaseDatos = require('../../config/baseDatos');

/**
 * Repository de los códigos de verificación de correo.
 * Se guarda solo el hash; intentos y uso se controlan con UPDATE atómicos
 * para que funcionen aunque haya varias instancias del servicio.
 */
class CodigoVerificacionRepositorio {
  constructor(sql = BaseDatos.obtener()) {
    this.sql = sql;
  }

  /** Invalida los códigos pendientes (al reenviar, el anterior deja de servir). */
  async invalidarPendientes(cuentaId, conexion = this.sql) {
    await conexion`
      UPDATE authentication.codigo_verificacion
      SET invalidado = TRUE
      WHERE cuenta_id = ${cuentaId} AND usado_en IS NULL AND invalidado = FALSE`;
  }

  async crear({ cuentaId, codigoHash, expiraEn }, conexion = this.sql) {
    const [fila] = await conexion`
      INSERT INTO authentication.codigo_verificacion (cuenta_id, codigo_hash, expira_en)
      VALUES (${cuentaId}, ${codigoHash}, ${expiraEn})
      RETURNING id`;
    return fila.id;
  }

  /** Último código pendiente (ni usado ni invalidado) de la cuenta. */
  async buscarPendiente(cuentaId, conexion = this.sql) {
    const [fila] = await conexion`
      SELECT id, codigo_hash, intentos, expira_en, (expira_en <= NOW()) AS expirado
      FROM authentication.codigo_verificacion
      WHERE cuenta_id = ${cuentaId} AND usado_en IS NULL AND invalidado = FALSE
      ORDER BY creado_en DESC, id DESC
      LIMIT 1`;
    if (!fila) return null;
    return {
      id: fila.id,
      codigoHash: fila.codigo_hash,
      intentos: fila.intentos,
      expiraEn: fila.expira_en,
      expirado: fila.expirado,
    };
  }

  /**
   * Suma un intento solo si no se ha llegado al máximo.
   * Devuelve el número de intentos ya consumidos o null si se agotaron.
   */
  async registrarIntento(id, maximo, conexion = this.sql) {
    const [fila] = await conexion`
      UPDATE authentication.codigo_verificacion
      SET intentos = intentos + 1
      WHERE id = ${id} AND intentos < ${maximo}
      RETURNING intentos`;
    return fila ? fila.intentos : null;
  }

  /** Marca el código como usado. Devuelve false si ya se había usado. */
  async marcarUsado(id, conexion = this.sql) {
    const filas = await conexion`
      UPDATE authentication.codigo_verificacion
      SET usado_en = NOW()
      WHERE id = ${id} AND usado_en IS NULL AND invalidado = FALSE
      RETURNING id`;
    return filas.length === 1;
  }
}

module.exports = CodigoVerificacionRepositorio;
