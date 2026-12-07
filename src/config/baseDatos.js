'use strict';

const postgres = require('postgres');
const config = require('./config');

/**
 * Patrón Singleton: una sola conexión (pool) a PostgreSQL para todo el servicio.
 * Todos los repositorios piden la misma instancia con BaseDatos.obtener(), así el
 * servicio no abre un pool por archivo ni supera el límite de conexiones del pooler de Supabase.
 */
class BaseDatos {
  static #instancia = null;

  static obtener() {
    if (!BaseDatos.#instancia) {
      // Supabase exige SSL; en local (localhost) no hace falta
      const local = /@(localhost|127\.0\.0\.1)[:/]/.test(config.baseDatos);
      BaseDatos.#instancia = postgres(config.baseDatos, {
        ssl: local ? false : 'require',
        max: Number(process.env.DB_POOL_MAX) || 5,
        idle_timeout: 30,
        connect_timeout: 15,
        prepare: false, // compatible con el pooler de Supabase
        onnotice: () => {},
      });
    }
    return BaseDatos.#instancia;
  }

  static async cerrar() {
    if (BaseDatos.#instancia) await BaseDatos.#instancia.end({ timeout: 5 });
    BaseDatos.#instancia = null;
  }
}

module.exports = BaseDatos;
