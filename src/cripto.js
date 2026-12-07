'use strict';

const crypto = require('node:crypto');
const { promisify } = require('node:util');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const config = require('./config');
const { http } = require('./errores');

const scrypt = promisify(crypto.scrypt);
const PARAMS = { N: 16384, r: 8, p: 1 };
// Se compara contra este hash cuando el correo no existe, así el tiempo de respuesta no lo delata
const HASH_VACIO = `scrypt$16384$8$1$${'00'.repeat(16)}$${'00'.repeat(64)}`;

/** Guarda la contraseña como scrypt$N$r$p$sal$hash (el mismo formato de las cuentas existentes). */
async function hashPassword(password) {
  const sal = crypto.randomBytes(16);
  const hash = await scrypt(password.normalize('NFKC'), sal, 64, PARAMS);
  return ['scrypt', PARAMS.N, PARAMS.r, PARAMS.p, sal.toString('hex'), hash.toString('hex')].join('$');
}

async function compararPassword(password, guardado) {
  // Cuentas creadas por la versión anterior del backend: hash bcrypt ($2a$/$2b$/$2y$)
  if (/^\$2[aby]\$\d{2}\$/.test(guardado || '')) return bcrypt.compare(password, guardado);
  const [tipo, N, r, p, sal, hash] = String(guardado || HASH_VACIO).split('$');
  if (tipo !== 'scrypt' || !hash) return false;
  const esperado = Buffer.from(hash, 'hex');
  const obtenido = await scrypt(password.normalize('NFKC'), Buffer.from(sal, 'hex'), esperado.length, {
    N: Number(N), r: Number(r), p: Number(p), maxmem: 64 * 1024 * 1024,
  });
  return crypto.timingSafeEqual(obtenido, esperado) && Boolean(guardado);
}

const codigoSeisDigitos = () => crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
const aleatorio = (bytes = 32) => crypto.randomBytes(bytes).toString('base64url');

/** Los códigos y el state de OAuth se guardan como HMAC-SHA256, nunca en claro. */
const huella = (valor) => crypto.createHmac('sha256', config.jwt.secreto).update(String(valor)).digest('hex');

function mismasHuellas(a, b) {
  const x = Buffer.from(String(a || ''), 'hex');
  const y = Buffer.from(String(b || ''), 'hex');
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
}

function firmarJwt(cuenta) {
  return jwt.sign({ id: cuenta.id, correo: cuenta.correo }, config.jwt.secreto, {
    algorithm: 'HS256',
    expiresIn: config.jwt.expiraEn,
    subject: String(cuenta.id),
  });
}

/** Middleware: exige Authorization: Bearer <jwt>. Deja la cuenta en req.cuenta. */
function conToken(req, res, next) {
  const partes = (req.get('authorization') || '').trim().split(/\s+/);
  if (partes.length !== 2 || !/^Bearer$/i.test(partes[0])) {
    return next(http.noAutorizado('Se requiere un token de acceso (Authorization: Bearer <token>)'));
  }
  try {
    const datos = jwt.verify(partes[1], config.jwt.secreto, { algorithms: ['HS256'] });
    const id = Number(datos.id ?? datos.sub);
    if (!Number.isInteger(id) || id < 1 || !datos.correo) return next(http.noAutorizado('Token inválido'));
    req.cuenta = { id, correo: datos.correo };
    return next();
  } catch (error) {
    return next(http.noAutorizado(error.name === 'TokenExpiredError' ? 'El token ha expirado, inicia sesión de nuevo' : 'Token inválido'));
  }
}

module.exports = { hashPassword, compararPassword, codigoSeisDigitos, aleatorio, huella, mismasHuellas, firmarJwt, conToken };
