'use strict';

const jwt = require('jsonwebtoken');
const entorno = require('../config/entorno');

/** Verifica (no firma) el JWT emitido por srv-autenticacion: mismo secreto, HS256. */
function verificarToken(token) {
  const payload = jwt.verify(token, entorno.jwt.secreto, { algorithms: ['HS256'] });
  return { id: Number(payload.id ?? payload.sub), correo: payload.correo, expiraEn: payload.exp };
}

module.exports = { verificarToken };
