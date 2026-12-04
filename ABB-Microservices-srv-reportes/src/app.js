'use strict';

const express = require('express');
const cors = require('cors');
const entorno = require('./config/entorno');
const reporteRoutes = require('./routes/reporteRoutes');
const { manejadorErrores, rutaNoEncontrada } = require('./middlewares/manejadorErrores');

function opcionesCors() {
  const base = { exposedHeaders: ['Content-Disposition'] };
  if (entorno.cors === '*') return { ...base, origin: '*' };
  return { ...base, origin: entorno.cors.split(',').map((o) => o.trim()).filter(Boolean) };
}

function crearApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(cors(opcionesCors()));
  app.use(express.json({ limit: '10kb' }));

  app.get('/', (req, res) => {
    res.json({
      servicio: entorno.servicio,
      estado: 'activo',
      mensaje: 'Microservicio de reportes funcionando',
      fecha: new Date().toISOString(),
    });
  });

  app.use('/api/reportes', reporteRoutes);

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);
  return app;
}

module.exports = crearApp;
