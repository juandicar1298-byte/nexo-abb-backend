'use strict';

/**
 * Jerarquía de errores de la aplicación. Cada error conoce su código HTTP
 * y el manejador centralizado los convierte al formato uniforme:
 *   { "error": "mensaje", "detalles": [] }
 */
class ErrorAplicacion extends Error {
  constructor(mensaje, estadoHttp = 500, detalles = []) {
    super(mensaje);
    this.name = this.constructor.name;
    this.estadoHttp = estadoHttp;
    this.detalles = detalles;
  }
}

class ErrorValidacion extends ErrorAplicacion {
  constructor(mensaje = 'Datos inválidos', detalles = []) {
    super(mensaje, 400, detalles);
  }

  static campo(campo, mensaje) {
    return new ErrorValidacion(`Dato inválido en el campo '${campo}': ${mensaje}`, [{ campo, mensaje }]);
  }

  static desdeDetalles(detalles) {
    const campos = [...new Set(detalles.map((d) => d.campo))];
    return new ErrorValidacion(`Datos inválidos en: ${campos.join(', ')}`, detalles);
  }
}

class ErrorNoAutorizado extends ErrorAplicacion {
  constructor(mensaje = 'No autorizado') {
    super(mensaje, 401);
  }
}

class ErrorProhibido extends ErrorAplicacion {
  constructor(mensaje = 'Acceso denegado') {
    super(mensaje, 403);
  }
}

class ErrorNoEncontrado extends ErrorAplicacion {
  constructor(mensaje = 'Recurso no encontrado') {
    super(mensaje, 404);
  }
}

class ErrorConflicto extends ErrorAplicacion {
  constructor(mensaje = 'El recurso ya existe') {
    super(mensaje, 409);
  }
}

class ErrorServicioExterno extends ErrorAplicacion {
  constructor(mensaje = 'Un servicio externo respondió con error') {
    super(mensaje, 502);
  }
}

class ErrorServicioNoDisponible extends ErrorAplicacion {
  constructor(mensaje = 'Servicio no disponible temporalmente') {
    super(mensaje, 503);
  }
}

/**
 * Error del flujo OAuth: además del mensaje lleva un código corto
 * (cancelado, sin_correo, estado_invalido...) que viaja en la redirección.
 */
class ErrorOAuth extends ErrorAplicacion {
  constructor(codigoError, mensaje, estadoHttp = 400) {
    super(mensaje, estadoHttp);
    this.codigoError = codigoError;
  }
}

module.exports = {
  ErrorAplicacion,
  ErrorValidacion,
  ErrorNoAutorizado,
  ErrorProhibido,
  ErrorNoEncontrado,
  ErrorConflicto,
  ErrorServicioExterno,
  ErrorServicioNoDisponible,
  ErrorOAuth,
};
