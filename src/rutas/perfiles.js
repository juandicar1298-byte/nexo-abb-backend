'use strict';

const { Router } = require('express');
const c = require('../controladores/perfilesControlador');
const { asincrono } = require('../middleware/errores');

const router = Router();
router.get('/', asincrono(c.listar));
router.get('/usuario/:usuarioId', asincrono(c.listarPorPersona));
router.get('/:redSocialId/:usuarioId', asincrono(c.obtener));
router.post('/', asincrono(c.crear));
router.put('/:redSocialId/:usuarioId', asincrono(c.actualizar));
router.delete('/:redSocialId/:usuarioId', asincrono(c.eliminar));

module.exports = router;
