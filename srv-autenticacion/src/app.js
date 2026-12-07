'use strict';

const express = require('express');
const cors = require('cors');
const config = require('./config');
const cuentas = require('./cuentas');
const oauth = require('./oauth');
const { conToken } = require('./cripto');
const { reglas, validar } = require('./validar');
const { asincrono, manejadorErrores, rutaNoEncontrada } = require('./errores');
const { registrarPaginas } = require('./paginas');

const rutas = express.Router();

rutas.post('/registro', asincrono(async (req, res) => {
  const datos = validar(req.body, { nombre: reglas.nombre, correo: reglas.correo, password: reglas.passwordNueva });
  res.status(201).json(await cuentas.registrar(datos));
}));

rutas.post('/verificar', asincrono(async (req, res) => {
  res.json(await cuentas.verificar(validar(req.body, { correo: reglas.correo, codigo: reglas.codigoVerificacion })));
}));

rutas.post('/reenviar-verificacion', asincrono(async (req, res) => {
  res.json(await cuentas.reenviar(validar(req.body, { correo: reglas.correo })));
}));

rutas.post('/login', asincrono(async (req, res) => {
  res.json(await cuentas.login(validar(req.body, { correo: reglas.correo, password: reglas.password })));
}));

rutas.get('/perfil', conToken, asincrono(async (req, res) => res.json(await cuentas.perfil(req.cuenta.id))));

for (const proveedor of oauth.PROVEEDORES) {
  rutas.get(`/${proveedor}`, asincrono(async (req, res) => res.redirect(302, await oauth.iniciar(proveedor, req.query.retorno))));
  rutas.get(`/${proveedor}/callback`, asincrono(async (req, res) => res.redirect(302, await oauth.callback(proveedor, req.query))));
}

rutas.post('/oauth/token', asincrono(async (req, res) => {
  res.json(await cuentas.canjear(validar(req.body, { codigo: reglas.codigoOAuth })));
}));

/** Página de prueba cuando APP_REDIRECT_URL no está definida: muestra el código para canjearlo a mano. */
rutas.get('/oauth/resultado', (req, res, next) => {
  try {
    if (typeof req.query.error === 'string') {
      const mensaje = typeof req.query.mensaje === 'string' ? req.query.mensaje : 'No se completó el inicio de sesión';
      return res.status(400).json({ error: mensaje, detalles: [{ campo: 'oauth', mensaje: req.query.error }] });
    }
    const { codigo } = validar(req.query, { codigo: reglas.codigoOAuth });
    return res.json({
      mensaje: 'Inicio de sesión exitoso. Canjea este código (un solo uso) en POST /api/auth/oauth/token',
      codigo,
      expiraEnMinutos: config.oauth.minutosCodigo,
    });
  } catch (error) {
    return next(error);
  }
});

function crearApp() {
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
  app.use('/api/auth', rutas);
  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);
  return app;
}

module.exports = crearApp;
