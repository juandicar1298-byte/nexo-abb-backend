'use strict';

/** Error con código HTTP. Se responde como { error, detalles: [{ campo, mensaje }] }. */
class ErrorHttp extends Error {
  constructor(estado, mensaje, detalles = []) {
    super(mensaje);
    this.estado = estado;
    this.detalles = detalles;
  }
}

const http = {
  campo: (campo, mensaje) => new ErrorHttp(400, `Datos inválidos en: ${campo}`, [{ campo, mensaje }]),
  noAutorizado: (m) => new ErrorHttp(401, m),
  noEncontrado: (m) => new ErrorHttp(404, m),
  conflicto: (m) => new ErrorHttp(409, m),
};

const asincrono = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function rutaNoEncontrada(req, res) {
  res.status(404).json({ error: `No existe la ruta ${req.method} ${req.path}`, detalles: [] });
}

// eslint-disable-next-line no-unused-vars
function manejadorErrores(error, req, res, next) {
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido', detalles: [] });
  }
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'El cuerpo de la petición es demasiado grande', detalles: [] });
  }
  if (error instanceof ErrorHttp) {
    return res.status(error.estado).json({ error: error.message, detalles: error.detalles });
  }
  // Restricciones de la base: si se cuelan, se responden como error del cliente
  if (error?.code === '23505') return res.status(409).json({ error: 'El registro ya existe', detalles: [] });
  if (error?.code === '23503') {
    return res.status(409).json({ error: 'No se puede completar: el registro está relacionado con otros datos', detalles: [] });
  }
  if (['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'CONNECT_TIMEOUT', '28P01', '3D000'].includes(error?.code)) {
    console.error('[db] sin conexión con la base de datos:', error.code);
    return res.status(503).json({ error: 'La base de datos no está disponible en este momento', detalles: [] });
  }
  console.error('[error]', error);
  return res.status(500).json({ error: 'Error interno del servidor', detalles: [] });
}

module.exports = { ErrorHttp, http, asincrono, rutaNoEncontrada, manejadorErrores };
