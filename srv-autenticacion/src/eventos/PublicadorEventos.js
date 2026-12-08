'use strict';

/**
 * Patrón Observer (implementación propia): los servicios publican eventos
 * ("verificacion.solicitada") y los oyentes suscritos reaccionan (enviar el correo),
 * sin que quien publica conozca a quien escucha.
 * publicar() espera a todos los oyentes y devuelve si alguno falló, sin lanzar el error:
 * así un fallo del correo no tumba el registro.
 */
class PublicadorEventos {
  #oyentes = new Map();

  suscribir(evento, oyente) {
    if (typeof oyente !== 'function') throw new TypeError('El oyente debe ser una función');
    if (!this.#oyentes.has(evento)) this.#oyentes.set(evento, new Set());
    this.#oyentes.get(evento).add(oyente);
    return () => this.#oyentes.get(evento).delete(oyente); // para cancelar la suscripción
  }

  async publicar(evento, datos) {
    const oyentes = [...(this.#oyentes.get(evento) || [])];
    const resultados = await Promise.allSettled(oyentes.map((oyente) => oyente(datos)));
    const errores = resultados.filter((r) => r.status === 'rejected').map((r) => r.reason);
    return { ok: errores.length === 0, oyentes: oyentes.length, errores };
  }
}

const EVENTOS = Object.freeze({
  VERIFICACION_SOLICITADA: 'verificacion.solicitada', // { cuenta, codigo, minutos }
});

// Una sola instancia compartida por el servicio
const eventos = new PublicadorEventos();

module.exports = { PublicadorEventos, eventos, EVENTOS };
