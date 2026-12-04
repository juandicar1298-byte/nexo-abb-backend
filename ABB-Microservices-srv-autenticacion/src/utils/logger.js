'use strict';

/**
 * Patrón Singleton: un único registrador compartido por todo el servicio.
 * Los detalles internos de los errores (stack, SQL) se escriben aquí,
 * nunca en la respuesta al cliente.
 */
class Logger {
  static #instancia = null;

  static obtener() {
    if (!Logger.#instancia) Logger.#instancia = new Logger();
    return Logger.#instancia;
  }

  #escribir(nivel, mensaje, extra) {
    const linea = `[${new Date().toISOString()}] [${nivel}] ${mensaje}`;
    const salida = nivel === 'ERROR' ? console.error : nivel === 'WARN' ? console.warn : console.log;
    if (extra === undefined) salida(linea);
    else salida(linea, extra);
  }

  info(mensaje, extra) {
    this.#escribir('INFO', mensaje, extra);
  }

  warn(mensaje, extra) {
    this.#escribir('WARN', mensaje, extra);
  }

  error(mensaje, extra) {
    this.#escribir('ERROR', mensaje, extra);
  }
}

module.exports = Logger.obtener();
