'use strict';

const jwt = require('jsonwebtoken');
const entorno = require('../config/entorno');

const ALGORITMO = 'HS256';

/**
 * Firma el JWT de sesión. Es el mismo tipo de token para los tres métodos
 * de ingreso (correo, Google, Facebook): id de la cuenta, correo y vencimiento.
 */
function firmarToken({ id, correo }) {
  return jwt.sign({ id, correo }, entorno.jwt.secreto, {
    algorithm: ALGORITMO,
    expiresIn: entorno.jwt.expiraEn,
    subject: String(id),
  });
}

/** Verifica firma, algoritmo y vencimiento. Lanza los errores de jsonwebtoken. */
function verificarToken(token) {
  const payload = jwt.verify(token, entorno.jwt.secreto, { algorithms: [ALGORITMO] });
  return { id: Number(payload.id ?? payload.sub), correo: payload.correo, expiraEn: payload.exp };
}

module.exports = { firmarToken, verificarToken };
