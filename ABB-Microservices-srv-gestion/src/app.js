'use strict';

const express = require('express');
const cors = require('cors');
const entorno = require('./config/entorno');
const rutas = require('./routes');
const { manejadorErrores, rutaNoEncontrada } = require('./middlewares/manejadorErrores');

function opcionesCors() {
  if (entorno.cors === '*') return { origin: '*' };
  return { origin: entorno.cors.split(',').map((o) => o.trim()).filter(Boolean) };
}

function crearApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(cors(opcionesCors()));
  app.use(express.json({ limit: '100kb' }));

  app.get('/', (req, res) => {
    res.json({
      servicio: entorno.servicio,
      estado: 'activo',
      mensaje: 'Microservicio de gestión de personal funcionando',
      fecha: new Date().toISOString(),
    });
  });

  app.use('/api', rutas);

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);
  return app;
}

module.exports = crearApp;
