'use strict';

require('dotenv').config();

function leer(nombre, valorPorDefecto = undefined) {
  const valor = process.env[nombre];
  if (valor === undefined || valor.trim() === '') return valorPorDefecto;
  return valor.trim();
}

const entorno = Object.freeze({
  servicio: 'srv-gestion',
  puerto: Number(leer('PORT', leer('SERVER_PORT', '3000'))),
  modo: leer('NODE_ENV', 'development'),
  zonaHoraria: leer('ZONA_HORARIA', 'America/Bogota'),
  jwt: Object.freeze({
    secreto: leer('JWT_SECRET'),
  }),
  db: Object.freeze({
    url: leer('DATABASE_URL'),
    host: leer('DB_HOST'),
    puerto: Number(leer('DB_PORT', '5432')),
    nombre: leer('DB_NAME', 'postgres'),
    usuario: leer('DB_USER'),
    password: leer('DB_PASSWORD'),
    ssl: leer('DB_SSL', 'require'),
    prepare: leer('DB_PREPARE', 'true') !== 'false',
    maxConexiones: Number(leer('DB_POOL_MAX', '5')),
  }),
  cors: leer('CORS_ORIGINS', '*'),
});

function validarEntorno(logger) {
  const faltantes = [];
  if (!entorno.jwt.secreto) faltantes.push('JWT_SECRET');
  if (!entorno.db.url && !entorno.db.host) faltantes.push('DATABASE_URL (o DB_HOST, DB_USER, DB_PASSWORD)');
  if (faltantes.length) throw new Error(`Faltan variables de entorno obligatorias: ${faltantes.join(', ')}`);
  if (entorno.jwt.secreto.length < 32) logger.warn('JWT_SECRET tiene menos de 32 caracteres');
}

module.exports = Object.freeze({ ...entorno, validarEntorno });
