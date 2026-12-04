'use strict';

const crypto = require('node:crypto');
const { promisify } = require('node:util');
const jwt = require('jsonwebtoken');
const config = require('./config');
const { http } = require('./errores');

const scrypt = promisify(crypto.scrypt);
const SCRYPT = { N: 16384, r: 8, p: 1 };
// Hash válido para comparar cuando el correo no existe (el tiempo de respuesta no lo delata)
const HASH_FICTICIO = `scrypt$16384$8$1$${'0'.repeat(32)}$${'0'.repeat(128)}`;

/** Formato guardado: scrypt$N$r$p$salHex$hashHex (compatible con las cuentas existentes). */
async function hashPassword(password) {
  const sal = crypto.randomBytes(16);
  const clave = await scrypt(password.normalize('NFKC'), sal, 64, SCRYPT);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${sal.toString('hex')}$${clave.toString('hex')}`;
}

async function verificarPassword(password, guardado) {
  const partes = String(guardado || HASH_FICTICIO).split('$');
  if (partes.length !== 6 || partes[0] !== 'scrypt') return false;
  const [, N, r, p, sal, hash] = partes;
  const esperado = Buffer.from(hash, 'hex');
  const clave = await scrypt(password.normalize('NFKC'), Buffer.from(sal, 'hex'), esperado.length, {
    N: Number(N), r: Number(r), p: Number(p),
  });
  return crypto.timingSafeEqual(clave, esperado) && Boolean(guardado);
}

const codigoNumerico = (digitos = 6) => crypto.randomInt(0, 10 ** digitos).toString().padStart(digitos, '0');
const tokenAleatorio = (bytes = 32) => crypto.randomBytes(bytes).toString('base64url');

/** HMAC-SHA256: los códigos y el state se guardan así, nunca en claro. */
const hmac = (valor) => crypto.createHmac('sha256', config.jwt.secreto).update(String(valor)).digest('hex');

function hashesIguales(a, b) {
  const x = Buffer.from(String(a), 'hex');
  const y = Buffer.from(String(b), 'hex');
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
}

function firmarToken({ id, correo }) {
  return jwt.sign({ id, correo }, config.jwt.secreto, {
    algorithm: 'HS256',
    expiresIn: config.jwt.expiraEn,
    subject: String(id),
  });
}

/** Middleware: exige Authorization: Bearer <jwt> válido. */
function requiereToken(req, res, next) {
  const [tipo, token, ...resto] = (req.get('authorization') || '').trim().split(/\s+/);
  if (!/^Bearer$/i.test(tipo || '') || !token || resto.length) {
    return next(http.noAutorizado('Se requiere un token de acceso (Authorization: Bearer <token>)'));
  }
  try {
    const datos = jwt.verify(token, config.jwt.secreto, { algorithms: ['HS256'] });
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

module.exports = {
  hashPassword, verificarPassword, codigoNumerico, tokenAleatorio, hmac, hashesIguales, firmarToken, requiereToken,
};
