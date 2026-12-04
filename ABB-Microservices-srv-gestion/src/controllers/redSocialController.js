'use strict';

const redSocialServicio = require('../services/RedSocialServicio');
const { Validar, cuerpoObjeto } = require('../utils/validacion');

/** Controladores de /api/redes-sociales. */

async function listar(req, res, next) {
  try {
    res.status(200).json(await redSocialServicio.listar());
  } catch (error) {
    next(error);
  }
}

async function obtener(req, res, next) {
  try {
    const id = Validar.id(req.params.id, 'id');
    res.status(200).json(await redSocialServicio.obtener(id));
  } catch (error) {
    next(error);
  }
}

async function crear(req, res, next) {
  try {
    res.status(201).json(await redSocialServicio.crear(cuerpoObjeto(req.body)));
  } catch (error) {
    next(error);
  }
}

async function actualizar(req, res, next) {
  try {
    const id = Validar.id(req.params.id, 'id');
    res.status(200).json(await redSocialServicio.actualizar(id, cuerpoObjeto(req.body)));
  } catch (error) {
    next(error);
  }
}

async function eliminar(req, res, next) {
  try {
    const id = Validar.id(req.params.id, 'id');
    res.status(200).json(await redSocialServicio.eliminar(id));
  } catch (error) {
    next(error);
  }
}

module.exports = { listar, obtener, crear, actualizar, eliminar };
