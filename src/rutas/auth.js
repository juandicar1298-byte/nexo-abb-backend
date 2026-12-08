'use strict';

const { Router } = require('express');
const c = require('../controladores/authControlador');
const { fabrica } = require('../servicios');
const { conToken } = require('../middleware/autenticacion');
const { asincrono } = require('../middleware/errores');

const router = Router();
router.post('/registro', asincrono(c.registro));
router.post('/verificar', asincrono(c.verificar));
router.post('/reenviar-verificacion', asincrono(c.reenviar));
router.post('/login', asincrono(c.login));
router.get('/perfil', conToken, asincrono(c.perfil));

// Una ruta de inicio y una de callback por cada estrategia OAuth (google, facebook)
for (const proveedor of fabrica.proveedoresOAuth) {
  router.get(`/${proveedor}`, asincrono(c.iniciarOAuth(proveedor)));
  router.get(`/${proveedor}/callback`, asincrono(c.callbackOAuth(proveedor)));
}

router.post('/oauth/token', asincrono(c.canjear));
router.get('/oauth/resultado', asincrono(c.resultado));

module.exports = router;
