'use strict';

const { http } = require('../utils/errores');

/**
 * Cliente HTTP de srv-gestion: hace UNA petición y traduce la respuesta.
 * Los reintentos y la medición de tiempos se le agregan desde afuera con los
 * decoradores de clientes/decoradores.js, sin tocar esta clase.
 */
class ClienteGestion {
  constructor({ url, timeoutMs }) {
    this.url = url;
    this.timeoutMs = timeoutMs;
  }

  /** Personas activas con teléfonos y perfiles, reenviando el token del usuario. */
  async personasCompletas(token) {
    let respuesta;
    try {
      respuesta = await fetch(`${this.url}/api/usuarios/completo`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      throw http.noDisponible(error.name === 'TimeoutError'
        ? 'El servicio de gestión tardó demasiado en responder. Intenta en un minuto'
        : 'El servicio de gestión no está disponible en este momento. Intenta en un minuto');
    }

    if (respuesta.status === 401) throw http.noAutorizado('Token inválido o expirado, inicia sesión de nuevo');
    if ([502, 503, 504].includes(respuesta.status)) {
      // Render (plan gratis) responde así mientras despierta un servicio dormido
      throw http.noDisponible('El servicio de gestión no está disponible en este momento. Intenta en un minuto');
    }
    if (!respuesta.ok) {
      console.error('[gestion] respondió', respuesta.status);
      throw http.externo(`El servicio de gestión respondió con un error (${respuesta.status})`);
    }
    let datos;
    try {
      datos = await respuesta.json();
    } catch {
      datos = null;
    }
    if (!Array.isArray(datos)) throw http.externo('El servicio de gestión devolvió una respuesta inválida');
    return datos;
  }
}

module.exports = ClienteGestion;
