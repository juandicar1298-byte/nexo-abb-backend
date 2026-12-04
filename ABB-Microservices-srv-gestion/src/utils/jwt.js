'use strict';

const jwt = require('jsonwebtoken');
const entorno = require('../config/entorno');

/**
 * Este servicio NO firma tokens: solo verifica los que emite
 * srv-autenticacion (mismo JWT_SECRET, algoritmo HS256). Sirven por igual
 * los tokens obtenidos con correo, Google o Facebook.
 */
function verificarToken(token) {
  const payload = jwt.verify(token, entorno.jwt.secreto, { algorithms: ['HS256'] });
  return { id: Number(payload.id ?? payload.sub), correo: payload.correo, expiraEn: payload.exp };
}

module.exports = { verificarToken };
