'use strict';

const express = require('express');
const cors = require('cors');
const config = require('./config');
const servicios = require('./servicios');
const oauth = require('./oauth');
const { requiereToken } = require('./seguridad');
const { reglas, validar, cuerpo } = require('./validacion');
const { asincrono, manejadorErrores, rutaNoEncontrada } = require('./errores');

const auth = express.Router();

auth.post('/registro', asincrono(async (req, res) => {
  const b = cuerpo(req.body);
  const datos = validar({
    correo: () => reglas.correo(b.correo),
    password: () => reglas.passwordNueva(b.password),
    nombre: () => reglas.texto(b.nombre, 'nombre', { min: 2, max: 100 }),
  });
  res.status(201).json(await servicios.registrar(datos));
}));

auth.post('/verificar', asincrono(async (req, res) => {
  const b = cuerpo(req.body);
  const datos = validar({
    correo: () => reglas.correo(b.correo),
    codigo: () => reglas.codigoVerificacion(b.codigo),
  });
  res.json(await servicios.verificar(datos));
}));

auth.post('/reenviar-verificacion', asincrono(async (req, res) => {
  const { correo } = validar({ correo: () => reglas.correo(cuerpo(req.body).correo) });
  res.json(await servicios.reenviarVerificacion(correo));
}));

auth.post('/login', asincrono(async (req, res) => {
  const b = cuerpo(req.body);
  const datos = validar({
    correo: () => reglas.correo(b.correo),
    password: () => reglas.passwordIngreso(b.password),
  });
  res.json(await servicios.login(datos));
}));

for (const proveedor of ['google', 'facebook']) {
  auth.get(`/${proveedor}`, asincrono(async (req, res) => res.redirect(302, await oauth.iniciar(proveedor))));
  auth.get(`/${proveedor}/callback`, asincrono(async (req, res) => res.redirect(302, await oauth.callback(proveedor, req.query))));
}

auth.post('/oauth/token', asincrono(async (req, res) => {
  const { codigo } = validar({ codigo: () => reglas.codigoOpaco(cuerpo(req.body).codigo) });
  res.json(await servicios.canjearCodigo(codigo));
}));

/** Destino de prueba de APP_REDIRECT_URL: muestra el código para canjearlo sin la app. */
auth.get('/oauth/resultado', (req, res, next) => {
  try {
    if (typeof req.query.error === 'string') {
      const mensaje = typeof req.query.mensaje === 'string' ? req.query.mensaje : 'No se completó el inicio de sesión';
      return res.status(400).json({ error: mensaje, detalles: [{ campo: 'oauth', mensaje: req.query.error }] });
    }
    const { codigo } = validar({ codigo: () => reglas.codigoOpaco(req.query.codigo) });
    return res.json({
      mensaje: 'Inicio de sesión exitoso. Canjea este código (un solo uso) en POST /api/auth/oauth/token',
      codigo,
      expiraEnMinutos: config.oauth.minutosCodigo,
    });
  } catch (error) {
    return next(error);
  }
});

auth.get('/perfil', requiereToken, asincrono(async (req, res) => res.json(await servicios.perfil(req.cuenta.id))));

function crearApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(cors({ origin: config.cors === '*' ? '*' : config.cors.split(',').map((o) => o.trim()).filter(Boolean) }));
  app.use(express.json({ limit: '50kb' }));

  app.get('/', (req, res) => res.json({
    servicio: config.servicio,
    estado: 'activo',
    mensaje: 'Microservicio de autenticación funcionando',
    fecha: new Date().toISOString(),
  }));
  app.use('/api/auth', auth);

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);
  return app;
}

module.exports = crearApp;
