'use strict';

const postgres = require('postgres');
const entorno = require('./entorno');
const logger = require('../utils/logger');

/**
 * Patrón Singleton: un único pool de conexiones a PostgreSQL (Supabase)
 * compartido por todos los repositorios del servicio.
 */
class BaseDatos {
  static #instancia = null;

  static obtener() {
    if (!BaseDatos.#instancia) {
      const { db } = entorno;
      const opciones = {
        ssl: db.ssl === 'disable' ? false : db.ssl,
        max: db.maxConexiones,
        idle_timeout: 20,
        connect_timeout: 15,
        prepare: db.prepare,
        onnotice: () => {},
      };
      BaseDatos.#instancia = db.url
        ? postgres(db.url, opciones)
        : postgres({
            ...opciones,
            host: db.host,
            port: db.puerto,
            database: db.nombre,
            username: db.usuario,
            password: db.password,
          });
      logger.info('Pool de conexiones a PostgreSQL inicializado');
    }
    return BaseDatos.#instancia;
  }

  static async cerrar() {
    if (BaseDatos.#instancia) {
      await BaseDatos.#instancia.end({ timeout: 5 });
      BaseDatos.#instancia = null;
    }
  }
}

module.exports = BaseDatos;
