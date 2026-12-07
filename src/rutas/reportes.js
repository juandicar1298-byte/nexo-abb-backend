'use strict';

const { Router } = require('express');
const c = require('../controladores/reportesControlador');
const { asincrono } = require('../middleware/errores');

const router = Router();
router.get('/personas', asincrono(c.personas));

module.exports = router;
