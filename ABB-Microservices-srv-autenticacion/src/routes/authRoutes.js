'use strict';

const { Router } = require('express');
const controlador = require('../controllers/authController');
const { requiereToken } = require('../middlewares/autenticacion');

const router = Router();

// Registro y verificación por correo (EmailJS)
router.post('/registro', controlador.registrar);
router.post('/verificar', controlador.verificar);
router.post('/reenviar-verificacion', controlador.reenviarVerificacion);

// Inicio de sesión con correo y contraseña
router.post('/login', controlador.login);

// OAuth 2.0 (Authorization Code)
router.get('/google', controlador.iniciarOAuth('google'));
router.get('/google/callback', controlador.callbackOAuth('google'));
router.get('/facebook', controlador.iniciarOAuth('facebook'));
router.get('/facebook/callback', controlador.callbackOAuth('facebook'));
router.post('/oauth/token', controlador.canjearCodigoOAuth);
router.get('/oauth/resultado', controlador.resultadoOAuth);

// Perfil de la cuenta autenticada (requiere JWT)
router.get('/perfil', requiereToken, controlador.perfil);

module.exports = router;
