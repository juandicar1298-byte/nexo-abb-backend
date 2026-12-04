'use strict';

const jwt = require('jsonwebtoken');
const { jwtSecreto } = require('./config');
const { http } = require('./errores');

/** Exige Authorization: Bearer <jwt> firmado por srv-autenticacion (mismo JWT_SECRET). */
function requiereToken(req, res, next) {
  const [tipo, token, ...resto] = (req.get('authorization') || '').trim().split(/\s+/);
  if (!/^Bearer$/i.test(tipo || '') || !token || resto.length) {
    return next(http.noAutorizado('Se requiere un token de acceso (Authorization: Bearer <token>)'));
  }
  try {
    const datos = jwt.verify(token, jwtSecreto, { algorithms: ['HS256'] });
    const id = Number(datos.id ?? datos.sub);
    if (!Number.isInteger(id) || id <= 0 || !datos.correo) return next(http.noAutorizado('Token inválido'));
    req.cuenta = { id, correo: datos.correo };
    req.token = token;
    return next();
  } catch (error) {
    return next(http.noAutorizado(error.name === 'TokenExpiredError'
      ? 'El token ha expirado, inicia sesión de nuevo'
      : 'Token inválido'));
  }
}

module.exports = { requiereToken };
