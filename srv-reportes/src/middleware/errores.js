'use strict';

const { ErrorHttp } = require('../utils/errores');

/** Pasa al manejador central cualquier error de un controlador asíncrono. */
const asincrono = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function rutaNoEncontrada(req, res) {
  res.status(404).json({ error: `No existe la ruta ${req.method} ${req.path}`, detalles: [] });
}

/** Manejador central: nunca entrega un PDF a medias ni detalles internos. */
// eslint-disable-next-line no-unused-vars
function manejadorErrores(error, req, res, next) {
  if (res.headersSent) return res.end();
  if (error instanceof ErrorHttp) return res.status(error.estado).json({ error: error.message, detalles: error.detalles });
  console.error('[error]', error);
  return res.status(500).json({ error: 'Error interno del servidor', detalles: [] });
}

module.exports = { asincrono, rutaNoEncontrada, manejadorErrores };
