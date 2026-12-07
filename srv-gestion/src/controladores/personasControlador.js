'use strict';

const { personas } = require('../servicios');
const { idDe } = require('../validaciones/reglas');

/** Controlador: traduce la petición HTTP a una llamada al servicio. No contiene SQL. */
module.exports = {
  async listar(req, res) {
    res.json(await personas.listar());
  },

  async listarCompleto(req, res) {
    res.json(await personas.listarCompleto());
  },

  async detalle(req, res) {
    res.json(await personas.detalle(idDe(req.params)));
  },

  async crear(req, res) {
    res.status(201).json(await personas.crear(req.body));
  },

  async actualizar(req, res) {
    res.json(await personas.actualizar(idDe(req.params), req.body));
  },

  async eliminar(req, res) {
    const id = idDe(req.params);
    await personas.eliminar(id);
    res.json({ mensaje: `Persona con id ${id} eliminada (borrado lógico)` });
  },
};
