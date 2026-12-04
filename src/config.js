'use strict';

require('dotenv').config();

function env(nombre, porDefecto) {
  const valor = process.env[nombre];
  return valor === undefined || valor.trim() === '' ? porDefecto : valor.trim();
}

const config = {
  servicio: 'srv-gestion',
  puerto: Number(env('PORT', env('SERVER_PORT', '3000'))),
  zonaHoraria: env('ZONA_HORARIA', 'America/Bogota'),
  cors: env('CORS_ORIGINS', '*'),
  jwtSecreto: env('JWT_SECRET'),
  db: {
    url: env('DATABASE_URL'),
    host: env('DB_HOST'),
    puerto: Number(env('DB_PORT', '5432')),
    nombre: env('DB_NAME', 'postgres'),
    usuario: env('DB_USER'),
    password: env('DB_PASSWORD'),
    ssl: env('DB_SSL', 'require'),
    prepare: env('DB_PREPARE', 'true') !== 'false',
    max: Number(env('DB_POOL_MAX', '5')),
  },
};

config.validar = function validar() {
  const faltan = [];
  if (!config.jwtSecreto) faltan.push('JWT_SECRET');
  if (!config.db.url && !config.db.host) faltan.push('DATABASE_URL');
  if (faltan.length) throw new Error(`Faltan variables de entorno obligatorias: ${faltan.join(', ')}`);
  return [];
};

module.exports = config;
