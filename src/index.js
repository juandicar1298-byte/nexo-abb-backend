'use strict';

const config = require('./config');

try {
  for (const aviso of config.validar()) console.warn(`[aviso] ${aviso}`);
} catch (error) {
  console.error(`[error] ${error.message}`);
  process.exit(1);
}

const crearApp = require('./app');
const sql = require('./db');

const servidor = crearApp().listen(config.puerto, () => {
  console.log(`${config.servicio} escuchando en el puerto ${config.puerto}`);
});

process.on('unhandledRejection', (razon) => console.error('[error] promesa rechazada sin manejar', razon));

function apagar() {
  servidor.close(async () => {
    await sql.end({ timeout: 5 }).catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 10_000).unref();
}
process.on('SIGTERM', apagar);
process.on('SIGINT', apagar);
