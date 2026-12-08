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
const { configurado: correoListo } = require('./servicios/CorreoServicio');

const servidor = crearApp().listen(config.puerto, () => {
  console.log(`[${config.servicio}] escuchando en el puerto ${config.puerto}`);
  console.log(`[${config.servicio}] regreso OAuth: ${config.oauth.regreso}`);
  console.log(`[${config.servicio}] correo ${correoListo() ? 'configurado' : 'SIN configurar'} · Google ${config.oauth.google.clientId ? 'configurado' : 'SIN configurar'}`);
});

function apagar(senal) {
  console.log(`[${config.servicio}] ${senal}: cerrando`);
  servidor.close(() => BaseDatos.cerrar().finally(() => process.exit(0)));
  setTimeout(() => process.exit(0), 10000).unref();
}
process.on('SIGTERM', apagar);
process.on('SIGINT', apagar);
