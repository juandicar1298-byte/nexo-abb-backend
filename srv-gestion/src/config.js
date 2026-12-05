'use strict';

const config = {
  servicio: 'srv-gestion',
  puerto: Number.parseInt(process.env.PORT, 10) || 3000,
  cors: process.env.CORS_ORIGINS || '*',
  baseDatos: process.env.DATABASE_URL || '',
  jwtSecreto: process.env.JWT_SECRET || '',
  zonaHoraria: process.env.ZONA_HORARIA || 'America/Bogota',
};

config.comprobar = () => {
  const faltan = [];
  if (config.jwtSecreto.length < 32) faltan.push('JWT_SECRET (mínimo 32 caracteres)');
  if (!config.baseDatos) faltan.push('DATABASE_URL');
  if (faltan.length) throw new Error(`Faltan variables de entorno: ${faltan.join(', ')}`);
};

module.exports = config;
