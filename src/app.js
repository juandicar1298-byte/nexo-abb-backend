'use strict';

const express = require('express');
const cors = require('cors');
const config = require('./config/config');
const { conToken } = require('./middleware/autenticacion');
const { rutaNoEncontrada, manejadorErrores } = require('./middleware/errores');

function crearApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(cors({
    origin: config.cors === '*' ? '*' : config.cors.split(',').map((o) => o.trim()).filter(Boolean),
    exposedHeaders: ['Content-Disposition'], // la app lee el nombre del archivo
  }));

  app.get('/', (req, res) => res.json({
    servicio: config.servicio,
    estado: 'activo',
    mensaje: 'Microservicio de reportes funcionando',
    fecha: new Date().toISOString(),
  }));

  app.use('/api/reportes', conToken, require('./rutas/reportes'));

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);
  return app;
}

module.exports = crearApp;
