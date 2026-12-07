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
  referencia: (campo, mensaje) => new ErrorHttp(400, mensaje, [{ campo, mensaje: 'no corresponde a un registro existente' }]),
  noAutorizado: (m) => new ErrorHttp(401, m),
  noEncontrado: (m) => new ErrorHttp(404, m),
  conflicto: (m) => new ErrorHttp(409, m),
};

module.exports = { ErrorHttp, http };
