'use strict';

const logger = require('../utils/logger');
const { ErrorAplicacion } = require('../utils/errores');

const ERRORES_CONEXION_BD = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'ENOTFOUND',
  'EAI_AGAIN',
  'CONNECT_TIMEOUT',
  'CONNECTION_CLOSED',
  'CONNECTION_ENDED',
  'CONNECTION_DESTROYED',
]);

/** Traduce los códigos de error de PostgreSQL a respuestas HTTP. */
function mapearErrorPostgres(error, req) {
  switch (error.code) {
    case '23505':
      return { estado: 409, mensaje: 'El registro ya existe' };
    case '23503':
      return req.method === 'DELETE'
        ? { estado: 409, mensaje: 'No se puede eliminar: el registro tiene datos relacionados' }
        : { estado: 400, mensaje: 'El registro hace referencia a un dato que no existe' };
    case '23502':
    case '23514':
    case '22001':
    case '22007':
    case '22008':
    case '22P02':
    case '22003':
      return { estado: 400, mensaje: 'Los datos enviados no cumplen las reglas de la base de datos' };
    default:
      return null;
  }
}

/**
 * Manejador centralizado de errores: convierte cualquier error en el
 * formato uniforme { error, detalles } con el código HTTP correcto.
 * Nunca envía stack traces, SQL ni datos internos al cliente.
 */
// eslint-disable-next-line no-unused-vars
function manejadorErrores(error, req, res, next) {
  let estado = 500;
  let mensaje = 'Error interno del servidor';
  let detalles = [];

  if (error instanceof ErrorAplicacion) {
    estado = error.estadoHttp;
    mensaje = error.message;
    detalles = error.detalles || [];
  } else if (error && error.type === 'entity.parse.failed') {
    estado = 400;
    mensaje = 'El cuerpo de la petición no es un JSON válido';
  } else if (error && error.type === 'entity.too.large') {
    estado = 400;
    mensaje = 'El cuerpo de la petición es demasiado grande';
  } else if (error && ERRORES_CONEXION_BD.has(error.code)) {
    estado = 503;
    mensaje = 'La base de datos no está disponible en este momento';
  } else if (error && typeof error.code === 'string') {
    const mapeo = mapearErrorPostgres(error, req);
    if (mapeo) ({ estado, mensaje } = mapeo);
  }

  if (estado >= 500) {
    logger.error(`${req.method} ${req.originalUrl} -> ${estado}`, error);
  } else {
    logger.warn(`${req.method} ${req.originalUrl} -> ${estado}: ${mensaje}`);
  }

  if (res.headersSent) return res.end();
  return res.status(estado).json({ error: mensaje, detalles });
}

/** Rutas inexistentes: 404 con el mismo formato. */
function rutaNoEncontrada(req, res) {
  res.status(404).json({ error: `Ruta no encontrada: ${req.method} ${req.originalUrl}`, detalles: [] });
}

module.exports = { manejadorErrores, rutaNoEncontrada };
