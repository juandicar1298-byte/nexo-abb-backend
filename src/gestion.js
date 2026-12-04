'use strict';

const config = require('./config');
const { http } = require('./errores');

const REINTENTABLES = new Set([502, 503, 504]);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * GET con tiempo límite y reintentos ante 502/503/504 o fallos de red
 * (Render gratis tarda ~1 min en despertar srv-gestion).
 */
async function getConReintentos(url, opciones) {
  let ultimoError = null;
  for (let intento = 0; intento <= config.gestion.reintentos; intento += 1) {
    try {
      const respuesta = await fetch(url, { ...opciones, signal: AbortSignal.timeout(config.gestion.timeoutMs) });
      if (!REINTENTABLES.has(respuesta.status) || intento === config.gestion.reintentos) return respuesta;
      await respuesta.body?.cancel().catch(() => {});
      console.warn(`[gestion] respuesta ${respuesta.status}; reintento ${intento + 1}`);
    } catch (error) {
      ultimoError = error;
      if (intento === config.gestion.reintentos) break;
      console.warn(`[gestion] fallo de red (${error.name}); reintento ${intento + 1}`);
    }
    await esperar(1500 * (intento + 1));
  }
  throw ultimoError;
}

/** Personas activas con teléfonos y perfiles, reenviando el JWT del usuario. */
async function personasCompletas(token) {
  let respuesta;
  try {
    respuesta = await getConReintentos(`${config.gestion.url}/api/usuarios/completo`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
  } catch (error) {
    console.error('[gestion] no respondió', error?.message);
    throw http.noDisponible('El servicio de gestión de personal no responde. Intenta de nuevo en unos minutos');
  }

  if (respuesta.status === 401) throw http.noAutorizado('El servicio de gestión rechazó el token; inicia sesión de nuevo');
  if (REINTENTABLES.has(respuesta.status)) {
    throw http.noDisponible('El servicio de gestión de personal no está disponible. Intenta de nuevo en unos minutos');
  }
  if (!respuesta.ok) throw http.externo(`El servicio de gestión de personal respondió con un error (${respuesta.status})`);

  const datos = await respuesta.json().catch(() => null);
  if (!Array.isArray(datos)) throw http.externo('El servicio de gestión de personal devolvió una respuesta inválida');
  return datos;
}

module.exports = { personasCompletas };
