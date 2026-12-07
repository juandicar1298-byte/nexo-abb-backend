'use strict';

/** Error con código HTTP. Se responde como { error, detalles: [] }. */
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

module.exports = { ErrorHttp, http };
