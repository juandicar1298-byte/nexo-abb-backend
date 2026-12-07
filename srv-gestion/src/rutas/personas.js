'use strict';

const { Router } = require('express');
const c = require('../controladores/personasControlador');
const { asincrono } = require('../middleware/errores');

const router = Router();
router.get('/', asincrono(c.listar));
router.get('/completo', asincrono(c.listarCompleto)); // personas con teléfonos y perfiles (srv-reportes)
router.get('/:id', asincrono(c.detalle));
router.post('/', asincrono(c.crear));
router.put('/:id', asincrono(c.actualizar));
router.delete('/:id', asincrono(c.eliminar));

module.exports = router;
