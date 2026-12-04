'use strict';

const logger = require('../utils/logger');

const EVENTOS = Object.freeze({
  CUENTA_REGISTRADA: 'cuenta.registrada',
});

/**
 * Patrón Observer: los servicios publican eventos de dominio y los
 * suscriptores reaccionan sin que el publicador los conozca.
 * Ejemplo real: "cuenta.registrada" dispara el envío del correo de
 * verificación y el registro de auditoría.
 *
 * emitir() espera a todos los suscriptores y devuelve el resultado de
 * cada uno: si uno falla (p. ej. EmailJS caído) los demás siguen y el
 * publicador puede informar el problema sin tumbar la petición.
 */
class EmisorEventos {
  static #instancia = null;
  #suscriptores = new Map();

  static obtener() {
    if (!EmisorEventos.#instancia) EmisorEventos.#instancia = new EmisorEventos();
    return EmisorEventos.#instancia;
  }

  suscribir(evento, nombre, manejador) {
    if (typeof manejador !== 'function') throw new TypeError('El manejador debe ser una función');
    const lista = this.#suscriptores.get(evento) || [];
    if (!lista.some((s) => s.nombre === nombre)) lista.push({ nombre, manejador });
    this.#suscriptores.set(evento, lista);
  }

  async emitir(evento, datos) {
    const lista = this.#suscriptores.get(evento) || [];
    const resultados = await Promise.allSettled(lista.map((s) => s.manejador(datos)));
    return lista.map((suscriptor, i) => {
      const resultado = resultados[i];
      if (resultado.status === 'rejected') {
        logger.error(`El suscriptor '${suscriptor.nombre}' del evento '${evento}' falló`, resultado.reason?.message);
        return { suscriptor: suscriptor.nombre, exito: false, error: resultado.reason };
      }
      return { suscriptor: suscriptor.nombre, exito: true, valor: resultado.value };
    });
  }
}

module.exports = { EmisorEventos, EVENTOS };
