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
  app.use(cors({ origin: config.cors === '*' ? '*' : config.cors.split(',').map((o) => o.trim()).filter(Boolean) }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/', (req, res) => res.json({
    servicio: config.servicio,
    estado: 'activo',
    mensaje: 'Microservicio de gestión de personal funcionando',
    fecha: new Date().toISOString(),
  }));

  // Todo /api exige el JWT de srv-autenticacion
  const api = express.Router();
  api.use(conToken);
  api.use('/usuarios', require('./rutas/personas'));
  api.use('/telefonos', require('./rutas/telefonos'));
  api.use('/redes-sociales', require('./rutas/redes'));
  api.use('/perfiles-sociales', require('./rutas/perfiles'));
  app.use('/api', api);

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);
  return app;
}

module.exports = crearApp;
