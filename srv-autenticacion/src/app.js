'use strict';

const express = require('express');
const cors = require('cors');
const config = require('./config/config');
const { registrarSuscripciones } = require('./eventos/suscripciones');
const { registrarPaginas } = require('./rutas/paginas');
const { rutaNoEncontrada, manejadorErrores } = require('./middleware/errores');

function crearApp() {
  registrarSuscripciones(); // Observer: el evento de verificación dispara el correo

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(cors({ origin: config.cors === '*' ? '*' : config.cors.split(',').map((o) => o.trim()).filter(Boolean) }));
  app.use(express.json({ limit: '50kb' }));

  // Lo consulta la app (pantalla de estado) y Render (health check)
  app.get('/', (req, res) => res.json({
    servicio: config.servicio,
    estado: 'activo',
    mensaje: 'Microservicio de autenticación funcionando',
    fecha: new Date().toISOString(),
  }));
  registrarPaginas(app); // /privacidad y /terminos (las pide Google)
  app.use('/api/auth', require('./rutas/auth'));
  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);
  return app;
}

module.exports = crearApp;
