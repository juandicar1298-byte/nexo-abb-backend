'use strict';

const { perfiles } = require('../servicios');
const { idDe, idsDe } = require('../validaciones/reglas');

const LLAVE = ['redSocialId', 'usuarioId'];

module.exports = {
  async listar(req, res) {
    res.json(await perfiles.listar());
  },

  async listarPorPersona(req, res) {
    res.json(await perfiles.listarPorPersona(idDe(req.params, 'usuarioId')));
  },

  async obtener(req, res) {
    const { redSocialId, usuarioId } = idsDe(req.params, LLAVE);
    res.json(await perfiles.obtener(redSocialId, usuarioId));
  },

  async crear(req, res) {
    res.status(201).json(await perfiles.crear(req.body));
  },

  async actualizar(req, res) {
    const { redSocialId, usuarioId } = idsDe(req.params, LLAVE);
    res.json(await perfiles.actualizar(redSocialId, usuarioId, req.body));
  },

  async eliminar(req, res) {
    const { redSocialId, usuarioId } = idsDe(req.params, LLAVE);
    await perfiles.eliminar(redSocialId, usuarioId);
    res.json({ mensaje: `Perfil de la persona ${usuarioId} en la red social ${redSocialId} eliminado` });
  },
};
