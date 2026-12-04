'use strict';

const express = require('express');
const cors = require('cors');
const config = require('./config');

try {
  config.validar();
} catch (error) {
  console.error(`[error] ${error.message}`);
  process.exit(1);
}

const sql = require('./db');
const rutas = require('./rutas');
const { manejadorErrores, rutaNoEncontrada } = require('./errores');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(cors({ origin: config.cors === '*' ? '*' : config.cors.split(',').map((o) => o.trim()).filter(Boolean) }));
app.use(express.json({ limit: '100kb' }));

app.get('/', (req, res) => res.json({
  servicio: config.servicio,
  estado: 'activo',
  mensaje: 'Microservicio de gestión de personal funcionando',
  fecha: new Date().toISOString(),
}));
app.use('/api', rutas);
app.use(rutaNoEncontrada);
app.use(manejadorErrores);

const servidor = app.listen(config.puerto, () => console.log(`${config.servicio} escuchando en el puerto ${config.puerto}`));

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
