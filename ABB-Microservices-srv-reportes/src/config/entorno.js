'use strict';

require('dotenv').config();

function leer(nombre, valorPorDefecto = undefined) {
  const valor = process.env[nombre];
  if (valor === undefined || valor.trim() === '') return valorPorDefecto;
  return valor.trim();
}

const entorno = Object.freeze({
  servicio: 'srv-reportes',
  puerto: Number(leer('PORT', leer('SERVER_PORT', '3002'))),
  modo: leer('NODE_ENV', 'development'),
  zonaHoraria: leer('ZONA_HORARIA', 'America/Bogota'),
  jwt: Object.freeze({
    secreto: leer('JWT_SECRET'),
  }),
  gestion: Object.freeze({
    url: (leer('GESTION_URL') || '').replace(/\/+$/, ''),
    timeoutMs: Number(leer('GESTION_TIMEOUT_MS', '60000')),
    reintentos: Math.max(0, Number(leer('GESTION_REINTENTOS', '2'))),
  }),
  cors: leer('CORS_ORIGINS', '*'),
});

function validarEntorno(logger) {
  const faltantes = [];
  if (!entorno.jwt.secreto) faltantes.push('JWT_SECRET');
  if (!entorno.gestion.url) faltantes.push('GESTION_URL');
  if (faltantes.length) throw new Error(`Faltan variables de entorno obligatorias: ${faltantes.join(', ')}`);
  if (!/^https?:\/\//.test(entorno.gestion.url)) throw new Error('GESTION_URL debe comenzar con http:// o https://');
  if (entorno.jwt.secreto.length < 32) logger.warn('JWT_SECRET tiene menos de 32 caracteres');
}

module.exports = Object.freeze({ ...entorno, validarEntorno });
