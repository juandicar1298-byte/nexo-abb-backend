'use strict';

require('dotenv').config();
const config = require('./config');

try {
  config.comprobar();
} catch (error) {
  console.error(`[${config.servicio}] ${error.message}`);
  process.exit(1);
}

const sql = require('./db');
const crearApp = require('./app');

const servidor = crearApp().listen(config.puerto, () => {
  console.log(`[${config.servicio}] escuchando en el puerto ${config.puerto}`);
});

function apagar(senal) {
  console.log(`[${config.servicio}] ${senal}: cerrando`);
  servidor.close(() => sql.end({ timeout: 5 }).finally(() => process.exit(0)));
  setTimeout(() => process.exit(0), 10000).unref();
}
process.on('SIGTERM', apagar);
process.on('SIGINT', apagar);
