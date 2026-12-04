'use strict';

const perfilSocialServicio = require('../services/PerfilSocialServicio');
const { Validar, cuerpoObjeto } = require('../utils/validacion');
const { ErrorValidacion } = require('../utils/errores');

/** Lee y valida la llave compuesta (:redSocialId/:usuarioId) reuniendo ambos errores. */
function llaveDesdeParametros(params) {
  const detalles = [];
  let redSocialId;
  let usuarioId;
  try {
    redSocialId = Validar.id(params.redSocialId, 'redSocialId');
  } catch (error) {
    detalles.push(...error.detalles);
  }
  try {
    usuarioId = Validar.id(params.usuarioId, 'usuarioId');
  } catch (error) {
    detalles.push(...error.detalles);
  }
  if (detalles.length) throw ErrorValidacion.desdeDetalles(detalles);
  return { redSocialId, usuarioId };
}

/** Controladores de /api/perfiles-sociales. */

async function listar(req, res, next) {
  try {
    res.status(200).json(await perfilSocialServicio.listar());
  } catch (error) {
    next(error);
  }
}

async function listarPorUsuario(req, res, next) {
  try {
    const usuarioId = Validar.id(req.params.usuarioId, 'usuarioId');
    res.status(200).json(await perfilSocialServicio.listarPorUsuario(usuarioId));
  } catch (error) {
    next(error);
  }
}

async function obtener(req, res, next) {
  try {
    const { redSocialId, usuarioId } = llaveDesdeParametros(req.params);
    res.status(200).json(await perfilSocialServicio.obtener(redSocialId, usuarioId));
  } catch (error) {
    next(error);
  }
}

async function crear(req, res, next) {
  try {
    res.status(201).json(await perfilSocialServicio.crear(cuerpoObjeto(req.body)));
  } catch (error) {
    next(error);
  }
}

async function actualizar(req, res, next) {
  try {
    const { redSocialId, usuarioId } = llaveDesdeParametros(req.params);
    res.status(200).json(await perfilSocialServicio.actualizar(redSocialId, usuarioId, cuerpoObjeto(req.body)));
  } catch (error) {
    next(error);
  }
}

async function eliminar(req, res, next) {
  try {
    const { redSocialId, usuarioId } = llaveDesdeParametros(req.params);
    res.status(200).json(await perfilSocialServicio.eliminar(redSocialId, usuarioId));
  } catch (error) {
    next(error);
  }
}

module.exports = { listar, listarPorUsuario, obtener, crear, actualizar, eliminar };
