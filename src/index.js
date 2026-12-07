'use strict';

require('dotenv').config();
const config = require('./config/config');

try {
  config.comprobar();
} catch (error) {
  console.error(`[${config.servicio}] ${error.message}`);
  process.exit(1);
}

const BaseDatos = require('./config/baseDatos');
const crearApp = require('./app');

const servidor = crearApp().listen(config.puerto, () => {
  console.log(`[${config.servicio}] escuchando en el puerto ${config.puerto}`);
});

function apagar(senal) {
  console.log(`[${config.servicio}] ${senal}: cerrando`);
  servidor.close(() => BaseDatos.cerrar().finally(() => process.exit(0)));
  setTimeout(() => process.exit(0), 10000).unref();
}
process.on('SIGTERM', apagar);
process.on('SIGINT', apagar);
