'use strict';

const { redes } = require('../servicios');
const { idDe } = require('../validaciones/reglas');

module.exports = {
  async listar(req, res) {
    res.json(await redes.listar());
  },

  async obtener(req, res) {
    res.json(await redes.obtener(idDe(req.params)));
  },

  async crear(req, res) {
    res.status(201).json(await redes.crear(req.body));
  },

  async actualizar(req, res) {
    res.json(await redes.actualizar(idDe(req.params), req.body));
  },

  async eliminar(req, res) {
    const id = idDe(req.params);
    await redes.eliminar(id);
    res.json({ mensaje: `Red social con id ${id} eliminada` });
  },
};
