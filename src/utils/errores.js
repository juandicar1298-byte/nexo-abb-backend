'use strict';

/** Error con código HTTP. Se responde como { error, detalles: [{ campo, mensaje }] }. */
class ErrorHttp extends Error {
  constructor(estado, mensaje, detalles = []) {
    super(mensaje);
    this.estado = estado;
    this.detalles = detalles;
  }
}

/** Error del flujo OAuth: viaja a la app como ?error=<codigo>&mensaje=<mensaje>. */
class ErrorOAuth extends ErrorHttp {
  constructor(codigo, mensaje, estado = 400) {
    super(estado, mensaje);
    this.codigo = codigo;
  }
}

const campo = (nombre, mensaje) => new ErrorHttp(400, `Datos inválidos en: ${nombre}`, [{ campo: nombre, mensaje }]);

const http = {
  campo,
  noAutorizado: (m) => new ErrorHttp(401, m),
  prohibido: (m) => new ErrorHttp(403, m),
  noEncontrado: (m) => new ErrorHttp(404, m),
  conflicto: (m) => new ErrorHttp(409, m),
  externo: (m) => new ErrorHttp(502, m),
  noDisponible: (m) => new ErrorHttp(503, m),
};

module.exports = { ErrorHttp, ErrorOAuth, http };
