'use strict';

/** Error con código HTTP. Se responde como { error, detalles }. */
class ErrorHttp extends Error {
  constructor(estado, mensaje, detalles = []) {
    super(mensaje);
    this.estado = estado;
    this.detalles = detalles;
  }
}

/** Error del flujo OAuth: lleva un código corto que viaja en la redirección a la app. */
class ErrorOAuth extends ErrorHttp {
  constructor(codigo, mensaje, estado = 400) {
    super(estado, mensaje);
    this.codigo = codigo;
  }
}

const http = {
  invalido: (campo, mensaje) => new ErrorHttp(400, `Dato inválido en el campo '${campo}': ${mensaje}`, [{ campo, mensaje }]),
  noAutorizado: (mensaje = 'No autorizado') => new ErrorHttp(401, mensaje),
  prohibido: (mensaje = 'Acceso denegado') => new ErrorHttp(403, mensaje),
  noEncontrado: (mensaje = 'Recurso no encontrado') => new ErrorHttp(404, mensaje),
  conflicto: (mensaje = 'El recurso ya existe') => new ErrorHttp(409, mensaje),
  externo: (mensaje) => new ErrorHttp(502, mensaje),
  noDisponible: (mensaje) => new ErrorHttp(503, mensaje),
};

const CONEXION_BD = new Set([
  'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN',
  'CONNECT_TIMEOUT', 'CONNECTION_CLOSED', 'CONNECTION_ENDED', 'CONNECTION_DESTROYED',
]);

/** Middleware final: todo error sale con el formato uniforme y sin datos internos. */
// eslint-disable-next-line no-unused-vars
function manejadorErrores(error, req, res, next) {
  let estado = 500;
  let mensaje = 'Error interno del servidor';
  let detalles = [];

  if (error instanceof ErrorHttp) {
    ({ estado, detalles } = error);
    mensaje = error.message;
  } else if (error?.type === 'entity.parse.failed') {
    estado = 400;
    mensaje = 'El cuerpo de la petición no es un JSON válido';
  } else if (error?.type === 'entity.too.large') {
    estado = 400;
    mensaje = 'El cuerpo de la petición es demasiado grande';
  } else if (CONEXION_BD.has(error?.code)) {
    estado = 503;
    mensaje = 'La base de datos no está disponible en este momento';
  } else if (error?.code === '23505') {
    estado = 409;
    mensaje = 'El registro ya existe';
  } else if (error?.code === '23503' && req.method === 'DELETE') {
    estado = 409;
    mensaje = 'No se puede eliminar: el registro tiene datos relacionados';
  } else if (error?.code === '23503') {
    estado = 400;
    mensaje = 'El registro hace referencia a un dato que no existe';
  } else if (/^22|^23/.test(error?.code || '')) {
    estado = 400;
    mensaje = 'Los datos enviados no cumplen las reglas de la base de datos';
  }

  if (estado >= 500) console.error(`[error] ${req.method} ${req.originalUrl} -> ${estado}`, error);
  if (res.headersSent) return res.end();
  return res.status(estado).json({ error: mensaje, detalles });
}

function rutaNoEncontrada(req, res) {
  res.status(404).json({ error: `Ruta no encontrada: ${req.method} ${req.originalUrl}`, detalles: [] });
}

/** Envuelve un handler async para que sus errores lleguen al manejador. */
const asincrono = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { ErrorHttp, ErrorOAuth, http, manejadorErrores, rutaNoEncontrada, asincrono };
