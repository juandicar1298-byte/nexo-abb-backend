'use strict';

const { Router } = require('express');
const { requiereToken } = require('../middlewares/autenticacion');
const controlador = require('../controllers/reporteController');

const router = Router();

router.get('/personas', requiereToken, controlador.descargarReportePersonas);

module.exports = router;
