'use strict';

const { Router } = require('express');
const { requiereToken } = require('../middlewares/autenticacion');
const usuarios = require('../controllers/usuarioController');
const telefonos = require('../controllers/telefonoController');
const redes = require('../controllers/redSocialController');
const perfiles = require('../controllers/perfilSocialController');

const router = Router();

// TODAS las rutas de este servicio requieren un JWT válido (correo, Google o Facebook)
router.use(requiereToken);

// Personas
router.get('/usuarios', usuarios.listar);
router.get('/usuarios/completo', usuarios.listarCompletos); // personas + teléfonos + perfiles (para reportes)
router.get('/usuarios/:id', usuarios.obtener);
router.post('/usuarios', usuarios.crear);
router.put('/usuarios/:id', usuarios.actualizar);
router.delete('/usuarios/:id', usuarios.eliminar);

// Teléfonos
router.get('/telefonos', telefonos.listar);
router.get('/telefonos/usuario/:usuarioId', telefonos.listarPorUsuario);
router.get('/telefonos/:id', telefonos.obtener);
router.post('/telefonos', telefonos.crear);
router.put('/telefonos/:id', telefonos.actualizar);
router.delete('/telefonos/:id', telefonos.eliminar);

// Redes sociales
router.get('/redes-sociales', redes.listar);
router.get('/redes-sociales/:id', redes.obtener);
router.post('/redes-sociales', redes.crear);
router.put('/redes-sociales/:id', redes.actualizar);
router.delete('/redes-sociales/:id', redes.eliminar);

// Perfiles sociales (llave compuesta redSocialId + usuarioId)
router.get('/perfiles-sociales', perfiles.listar);
router.get('/perfiles-sociales/usuario/:usuarioId', perfiles.listarPorUsuario);
router.get('/perfiles-sociales/:redSocialId/:usuarioId', perfiles.obtener);
router.post('/perfiles-sociales', perfiles.crear);
router.put('/perfiles-sociales/:redSocialId/:usuarioId', perfiles.actualizar);
router.delete('/perfiles-sociales/:redSocialId/:usuarioId', perfiles.eliminar);

module.exports = router;
