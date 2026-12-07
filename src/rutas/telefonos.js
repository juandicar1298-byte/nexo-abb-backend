'use strict';

const { Router } = require('express');
const c = require('../controladores/telefonosControlador');
const { asincrono } = require('../middleware/errores');

const router = Router();
router.get('/', asincrono(c.listar));
router.get('/usuario/:usuarioId', asincrono(c.listarPorPersona));
router.get('/:id', asincrono(c.obtener));
router.post('/', asincrono(c.crear));
router.put('/:id', asincrono(c.actualizar));
router.delete('/:id', asincrono(c.eliminar));

module.exports = router;
