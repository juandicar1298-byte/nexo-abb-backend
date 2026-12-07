'use strict';

const jwt = require('jsonwebtoken');
const config = require('../config/config');
const { http } = require('../utils/errores');

/** Middleware: exige el JWT que firma srv-autenticacion (Authorization: Bearer <token>). */
function conToken(req, res, next) {
  const partes = (req.get('authorization') || '').trim().split(/\s+/);
  if (partes.length !== 2 || !/^Bearer$/i.test(partes[0])) {
    return next(http.noAutorizado('Se requiere un token de acceso (Authorization: Bearer <token>)'));
  }
  try {
    const datos = jwt.verify(partes[1], config.jwtSecreto, { algorithms: ['HS256'] });
    const id = Number(datos.id ?? datos.sub);
    if (!Number.isInteger(id) || id < 1 || !datos.correo) return next(http.noAutorizado('Token inválido'));
    req.cuenta = { id, correo: datos.correo };
    req.token = partes[1]; // srv-reportes lo reenvía a srv-gestion
    return next();
  } catch (error) {
    return next(http.noAutorizado(error.name === 'TokenExpiredError' ? 'El token ha expirado, inicia sesión de nuevo' : 'Token inválido'));
  }
}

module.exports = { conToken };
