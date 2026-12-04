'use strict';

const express = require('express');
const cors = require('cors');
const entorno = require('./config/entorno');
const authRoutes = require('./routes/authRoutes');
const { registrarSuscriptores } = require('./eventos/suscriptores');
const { manejadorErrores, rutaNoEncontrada } = require('./middlewares/manejadorErrores');

function opcionesCors() {
  if (entorno.cors === '*') return { origin: '*' };
  const permitidos = entorno.cors.split(',').map((o) => o.trim()).filter(Boolean);
  return { origin: permitidos };
}

function crearApp() {
  registrarSuscriptores();

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(cors(opcionesCors()));
  app.use(express.json({ limit: '50kb' }));

  app.get('/', (req, res) => {
    res.json({
      servicio: entorno.servicio,
      estado: 'activo',
      mensaje: 'Microservicio de autenticación funcionando',
      fecha: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);
  return app;
}

module.exports = crearApp;
