'use strict';

const { verificarToken } = require('../utils/jwt');
const { ErrorNoAutorizado } = require('../utils/errores');

/**
 * Exige el encabezado "Authorization: Bearer <token>" con un JWT válido.
 * Responde 401 si falta, es falso o está vencido.
 */
function requiereToken(req, res, next) {
  try {
    const encabezado = req.get('authorization') || '';
    const [tipo, token, ...resto] = encabezado.trim().split(/\s+/);
    if (!/^Bearer$/i.test(tipo || '') || !token || resto.length) {
      throw new ErrorNoAutorizado('Se requiere un token de acceso (Authorization: Bearer <token>)');
    }
    const cuenta = verificarToken(token);
    if (!Number.isInteger(cuenta.id) || cuenta.id <= 0 || !cuenta.correo) {
      throw new ErrorNoAutorizado('Token inválido');
    }
    req.cuenta = cuenta;
    req.token = token;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new ErrorNoAutorizado('El token ha expirado, inicia sesión de nuevo'));
    }
    if (error.name === 'JsonWebTokenError' || error.name === 'NotBeforeError') {
      return next(new ErrorNoAutorizado('Token inválido'));
    }
    return next(error);
  }
}

module.exports = { requiereToken };
