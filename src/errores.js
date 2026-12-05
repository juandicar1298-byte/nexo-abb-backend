'use strict';

class ErrorHttp extends Error {
  constructor(estado, mensaje, detalles = []) {
    super(mensaje);
    this.estado = estado;
    this.detalles = detalles;
  }
}

const http = {
  noAutorizado: (m) => new ErrorHttp(401, m),
  externo: (m) => new ErrorHttp(502, m),
  noDisponible: (m) => new ErrorHttp(503, m),
};

const asincrono = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function rutaNoEncontrada(req, res) {
  res.status(404).json({ error: `No existe la ruta ${req.method} ${req.path}`, detalles: [] });
}

// eslint-disable-next-line no-unused-vars
function manejadorErrores(error, req, res, next) {
  if (res.headersSent) return res.end();
  if (error instanceof ErrorHttp) return res.status(error.estado).json({ error: error.message, detalles: error.detalles });
  console.error('[error]', error);
  return res.status(500).json({ error: 'Error interno del servidor', detalles: [] });
}

module.exports = { ErrorHttp, http, asincrono, rutaNoEncontrada, manejadorErrores };
