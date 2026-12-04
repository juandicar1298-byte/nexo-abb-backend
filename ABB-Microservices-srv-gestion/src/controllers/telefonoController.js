'use strict';

const telefonoServicio = require('../services/TelefonoServicio');
const { Validar, cuerpoObjeto } = require('../utils/validacion');

/** Controladores de /api/telefonos. */

async function listar(req, res, next) {
  try {
    res.status(200).json(await telefonoServicio.listar());
  } catch (error) {
    next(error);
  }
}

async function listarPorUsuario(req, res, next) {
  try {
    const usuarioId = Validar.id(req.params.usuarioId, 'usuarioId');
    res.status(200).json(await telefonoServicio.listarPorUsuario(usuarioId));
  } catch (error) {
    next(error);
  }
}

async function obtener(req, res, next) {
  try {
    const id = Validar.id(req.params.id, 'id');
    res.status(200).json(await telefonoServicio.obtener(id));
  } catch (error) {
    next(error);
  }
}

async function crear(req, res, next) {
  try {
    res.status(201).json(await telefonoServicio.crear(cuerpoObjeto(req.body)));
  } catch (error) {
    next(error);
  }
}

async function actualizar(req, res, next) {
  try {
    const id = Validar.id(req.params.id, 'id');
    res.status(200).json(await telefonoServicio.actualizar(id, cuerpoObjeto(req.body)));
  } catch (error) {
    next(error);
  }
}

async function eliminar(req, res, next) {
  try {
    const id = Validar.id(req.params.id, 'id');
    res.status(200).json(await telefonoServicio.eliminar(id));
  } catch (error) {
    next(error);
  }
}

module.exports = { listar, listarPorUsuario, obtener, crear, actualizar, eliminar };
