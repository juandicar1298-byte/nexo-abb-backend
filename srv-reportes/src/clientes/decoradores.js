'use strict';

/*
 * Patrón Decorator: envuelven un cliente (cualquier objeto con métodos async) y le
 * añaden comportamiento sin modificarlo. Se pueden apilar:
 *   conTiempos(conReintentos(new ClienteGestion(...)))
 * El decorador expone los mismos métodos que el cliente original.
 */

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function decorar(cliente, envolver) {
  return new Proxy(cliente, {
    get(objetivo, nombre) {
      const valor = objetivo[nombre];
      if (typeof valor !== 'function') return valor;
      return (...args) => envolver(nombre, () => valor.apply(objetivo, args));
    },
  });
}

/** Reintenta cuando el otro servicio no está disponible (503), con espera creciente. */
function conReintentos(cliente, { reintentos = 2, esperaMs = 2000 } = {}) {
  return decorar(cliente, async (nombre, llamar) => {
    for (let intento = 0; ; intento += 1) {
      try {
        return await llamar();
      } catch (error) {
        if (error?.estado !== 503 || intento >= reintentos) throw error;
        console.warn(`[gestion] ${nombre}: no disponible, reintento ${intento + 1} de ${reintentos}`);
        await esperar(esperaMs * (intento + 1));
      }
    }
  });
}

/** Registra en el log cuánto tardó cada llamada y si falló. */
function conTiempos(cliente, etiqueta = 'gestion') {
  return decorar(cliente, async (nombre, llamar) => {
    const inicio = Date.now();
    try {
      const resultado = await llamar();
      console.log(`[${etiqueta}] ${nombre} ok en ${Date.now() - inicio} ms`);
      return resultado;
    } catch (error) {
      console.warn(`[${etiqueta}] ${nombre} falló en ${Date.now() - inicio} ms: ${error.message}`);
      throw error;
    }
  });
}

module.exports = { conReintentos, conTiempos };
