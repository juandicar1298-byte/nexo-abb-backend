'use strict';

const logger = require('../utils/logger');

/** Componente base: hace la petición GET con fetch nativo de Node. */
class ClienteHttp {
  async get(url, opciones = {}) {
    return fetch(url, { method: 'GET', ...opciones });
  }
}

/**
 * Patrón Decorator: cada decorador envuelve a un cliente HTTP y le agrega
 * una responsabilidad sin modificarlo (tiempo límite, reintentos, medición).
 * Se componen en cualquier orden porque todos tienen la misma interfaz get().
 */
class DecoradorClienteHttp {
  constructor(cliente) {
    this.cliente = cliente;
  }

  async get(url, opciones) {
    return this.cliente.get(url, opciones);
  }
}

/** Corta la petición si no hay respuesta en `milisegundos`. */
class ConTiempoLimite extends DecoradorClienteHttp {
  constructor(cliente, milisegundos) {
    super(cliente);
    this.milisegundos = milisegundos;
  }

  async get(url, opciones = {}) {
    return this.cliente.get(url, { ...opciones, signal: AbortSignal.timeout(this.milisegundos) });
  }
}

const ESTADOS_REINTENTABLES = new Set([502, 503, 504]);
const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

/**
 * Reintenta ante errores de red o respuestas 502/503/504 (por ejemplo,
 * mientras Render despierta el servicio), con espera creciente.
 */
class ConReintentos extends DecoradorClienteHttp {
  constructor(cliente, reintentos = 2, esperaBaseMs = 1500) {
    super(cliente);
    this.reintentos = reintentos;
    this.esperaBaseMs = esperaBaseMs;
  }

  async get(url, opciones) {
    let ultimoError = null;
    for (let intento = 0; intento <= this.reintentos; intento += 1) {
      try {
        const respuesta = await this.cliente.get(url, opciones);
        if (!ESTADOS_REINTENTABLES.has(respuesta.status) || intento === this.reintentos) return respuesta;
        await respuesta.body?.cancel().catch(() => {});
        logger.warn(`Respuesta ${respuesta.status} de ${url}; reintento ${intento + 1}/${this.reintentos}`);
      } catch (error) {
        ultimoError = error;
        if (intento === this.reintentos) break;
        logger.warn(`Fallo de red con ${url} (${error.name}); reintento ${intento + 1}/${this.reintentos}`);
      }
      await esperar(this.esperaBaseMs * (intento + 1));
    }
    throw ultimoError;
  }
}

/** Registra en el log cuánto tardó cada llamada entre servicios. */
class ConMedicionTiempo extends DecoradorClienteHttp {
  async get(url, opciones) {
    const inicio = process.hrtime.bigint();
    try {
      const respuesta = await this.cliente.get(url, opciones);
      logger.info(`GET ${url} -> ${respuesta.status} en ${Number(process.hrtime.bigint() - inicio) / 1e6} ms`);
      return respuesta;
    } catch (error) {
      logger.warn(`GET ${url} falló tras ${Number(process.hrtime.bigint() - inicio) / 1e6} ms: ${error.name}`);
      throw error;
    }
  }
}

module.exports = { ClienteHttp, DecoradorClienteHttp, ConTiempoLimite, ConReintentos, ConMedicionTiempo };
