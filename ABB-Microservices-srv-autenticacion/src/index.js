'use strict';

const entorno = require('./config/entorno');
const logger = require('./utils/logger');

try {
  entorno.validarEntorno(logger);
} catch (error) {
  logger.error(error.message);
  process.exit(1);
}

const crearApp = require('./app');
const BaseDatos = require('./config/baseDatos');

const app = crearApp();
const servidor = app.listen(entorno.puerto, () => {
  logger.info(`${entorno.servicio} escuchando en el puerto ${entorno.puerto} (${entorno.modo})`);
});

// Un error en una petición no debe detener el servicio
process.on('unhandledRejection', (razon) => logger.error('Promesa rechazada sin manejar', razon));
process.on('uncaughtException', (error) => logger.error('Excepción no capturada', error));

async function apagar(senal) {
  logger.info(`Señal ${senal} recibida, cerrando el servidor...`);
  servidor.close(async () => {
    await BaseDatos.cerrar().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 10000).unref();
}

process.on('SIGTERM', () => apagar('SIGTERM'));
process.on('SIGINT', () => apagar('SIGINT'));
