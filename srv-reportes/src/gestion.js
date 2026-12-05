'use strict';

const config = require('./config');
const { http } = require('./errores');

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
// Render (plan gratis) responde 502/503/504 mientras despierta un servicio dormido
const REINTENTABLE = new Set([502, 503, 504]);

/**
 * Pide a srv-gestion todas las personas con teléfonos y perfiles,
 * reenviando el mismo token del usuario. Reintenta si gestión está despertando.
 */
async function personasCompletas(token) {
  const url = `${config.gestion.url}/api/usuarios/completo`;
  let ultimo = null;

  for (let intento = 0; intento <= config.gestion.reintentos; intento += 1) {
    if (intento > 0) await esperar(2000 * intento);
    let respuesta;
    try {
      respuesta = await fetch(url, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(config.gestion.timeoutMs),
      });
    } catch (error) {
      ultimo = error.name === 'TimeoutError' ? 'tardó demasiado en responder' : 'no respondió';
      continue;
    }

    if (respuesta.ok) {
      const datos = await respuesta.json().catch(() => null);
      if (!Array.isArray(datos)) throw http.externo('El servicio de gestión devolvió una respuesta inválida');
      return datos;
    }
    if (respuesta.status === 401) throw http.noAutorizado('Token inválido o expirado, inicia sesión de nuevo');
    if (!REINTENTABLE.has(respuesta.status)) {
      console.error('[gestion] respondió', respuesta.status);
      throw http.externo(`El servicio de gestión respondió con un error (${respuesta.status})`);
    }
    ultimo = `respondió ${respuesta.status}`;
  }

  console.error(`[gestion] sin respuesta útil: ${ultimo}`);
  throw http.noDisponible('El servicio de gestión no está disponible en este momento. Intenta en un minuto');
}

module.exports = { personasCompletas };
