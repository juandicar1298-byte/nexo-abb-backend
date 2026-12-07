'use strict';

const { telefonos } = require('../servicios');
const { idDe } = require('../validaciones/reglas');

module.exports = {
  async listar(req, res) {
    res.json(await telefonos.listar());
  },

  async listarPorPersona(req, res) {
    res.json(await telefonos.listarPorPersona(idDe(req.params, 'usuarioId')));
  },

  async obtener(req, res) {
    res.json(await telefonos.obtener(idDe(req.params)));
  },

  async crear(req, res) {
    res.status(201).json(await telefonos.crear(req.body));
  },

  async actualizar(req, res) {
    res.json(await telefonos.actualizar(idDe(req.params), req.body));
  },

  async eliminar(req, res) {
    const id = idDe(req.params);
    await telefonos.eliminar(id);
    res.json({ mensaje: `Teléfono con id ${id} eliminado` });
  },
};
