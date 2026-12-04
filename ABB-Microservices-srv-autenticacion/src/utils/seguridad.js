'use strict';

const crypto = require('node:crypto');
const { promisify } = require('node:util');
const entorno = require('../config/entorno');

const scrypt = promisify(crypto.scrypt);

// Parámetros de scrypt (función de derivación de clave con sal, recomendada por el enunciado)
const PARAMETROS_SCRYPT = Object.freeze({ N: 16384, r: 8, p: 1 });
const LONGITUD_CLAVE = 64;

// Hash con formato válido usado cuando el correo no existe, para que el
// tiempo de respuesta del login no revele si la cuenta existe.
const HASH_FICTICIO = `scrypt$16384$8$1$${'0'.repeat(32)}$${'0'.repeat(128)}`;

/**
 * Genera el hash de una contraseña con sal aleatoria.
 * Formato guardado: scrypt$N$r$p$salHex$hashHex
 */
async function hashPassword(password) {
  const sal = crypto.randomBytes(16);
  const derivada = await scrypt(password.normalize('NFKC'), sal, LONGITUD_CLAVE, PARAMETROS_SCRYPT);
  const { N, r, p } = PARAMETROS_SCRYPT;
  return `scrypt$${N}$${r}$${p}$${sal.toString('hex')}$${derivada.toString('hex')}`;
}

/** Compara en tiempo constante una contraseña con su hash guardado. */
async function verificarPassword(password, hashGuardado) {
  const partes = String(hashGuardado || HASH_FICTICIO).split('$');
  if (partes.length !== 6 || partes[0] !== 'scrypt') return false;
  const [, N, r, p, salHex, hashHex] = partes;
  const esperado = Buffer.from(hashHex, 'hex');
  const derivada = await scrypt(password.normalize('NFKC'), Buffer.from(salHex, 'hex'), esperado.length, {
    N: Number(N),
    r: Number(r),
    p: Number(p),
  });
  return crypto.timingSafeEqual(derivada, esperado) && Boolean(hashGuardado);
}

/** Código numérico aleatorio criptográficamente seguro (ej. 6 dígitos). */
function generarCodigoNumerico(digitos = 6) {
  return crypto.randomInt(0, 10 ** digitos).toString().padStart(digitos, '0');
}

/** Valor aleatorio opaco en base64url (state de OAuth, código de un solo uso). */
function generarTokenAleatorio(bytes = 32) {
  return crypto.randomBytes(bytes).toString('base64url');
}

/**
 * HMAC-SHA256 con el secreto del servidor. Se usa para guardar códigos y
 * "state" sin almacenarlos en claro (un código de 6 dígitos con SHA-256
 * simple se podría adivinar probando el millón de combinaciones).
 */
function hashSeguro(valor) {
  return crypto.createHmac('sha256', entorno.jwt.secreto).update(String(valor)).digest('hex');
}

function compararHashes(hashA, hashB) {
  const a = Buffer.from(String(hashA), 'hex');
  const b = Buffer.from(String(hashB), 'hex');
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

module.exports = {
  hashPassword,
  verificarPassword,
  generarCodigoNumerico,
  generarTokenAleatorio,
  hashSeguro,
  compararHashes,
};
