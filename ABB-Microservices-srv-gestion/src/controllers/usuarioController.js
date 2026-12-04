'use strict';

const usuarioServicio = require('../services/UsuarioServicio');
const { Validar, cuerpoObjeto } = require('../utils/validacion');

/** Controladores de /api/usuarios: sin SQL, solo HTTP <-> servicio. */

async function listar(req, res, next) {
  try {
    res.status(200).json(await usuarioServicio.listar());
  } catch (error) {
    next(error);
  }
}

async function listarCompletos(req, res, next) {
  try {
    res.status(200).json(await usuarioServicio.listarCompletos());
  } catch (error) {
    next(error);
  }
}

async function obtener(req, res, next) {
  try {
    const id = Validar.id(req.params.id, 'id');
    res.status(200).json(await usuarioServicio.obtenerDetalle(id));
  } catch (error) {
    next(error);
  }
}

async function crear(req, res, next) {
  try {
    const usuario = await usuarioServicio.crear(cuerpoObjeto(req.body));
    res.status(201).json(usuario);
  } catch (error) {
    next(error);
  }
}

async function actualizar(req, res, next) {
  try {
    const id = Validar.id(req.params.id, 'id');
    res.status(200).json(await usuarioServicio.actualizar(id, cuerpoObjeto(req.body)));
  } catch (error) {
    next(error);
  }
}

async function eliminar(req, res, next) {
  try {
    const id = Validar.id(req.params.id, 'id');
    res.status(200).json(await usuarioServicio.eliminar(id));
  } catch (error) {
    next(error);
  }
}

module.exports = { listar, listarCompletos, obtener, crear, actualizar, eliminar };
