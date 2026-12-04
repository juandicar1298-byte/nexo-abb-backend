'use strict';

require('dotenv').config();

function env(nombre, porDefecto) {
  const valor = process.env[nombre];
  return valor === undefined || valor.trim() === '' ? porDefecto : valor.trim();
}

const config = {
  servicio: 'srv-reportes',
  puerto: Number(env('PORT', env('SERVER_PORT', '3002'))),
  zonaHoraria: env('ZONA_HORARIA', 'America/Bogota'),
  cors: env('CORS_ORIGINS', '*'),
  jwtSecreto: env('JWT_SECRET'),
  gestion: {
    url: (env('GESTION_URL', '') || '').replace(/\/+$/, ''),
    timeoutMs: Number(env('GESTION_TIMEOUT_MS', '60000')),
    reintentos: Math.max(0, Number(env('GESTION_REINTENTOS', '2'))),
  },
};

config.validar = function validar() {
  const faltan = [];
  if (!config.jwtSecreto) faltan.push('JWT_SECRET');
  if (!config.gestion.url) faltan.push('GESTION_URL');
  if (faltan.length) throw new Error(`Faltan variables de entorno obligatorias: ${faltan.join(', ')}`);
  if (!/^https?:\/\//.test(config.gestion.url)) throw new Error('GESTION_URL debe comenzar con http:// o https://');
  return [];
};

module.exports = config;
