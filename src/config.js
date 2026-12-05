'use strict';

const entero = (v, porDefecto) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) && n >= 0 ? n : porDefecto;
};

const config = {
  servicio: 'srv-reportes',
  puerto: entero(process.env.PORT, 3002),
  cors: process.env.CORS_ORIGINS || '*',
  jwtSecreto: process.env.JWT_SECRET || '',
  zonaHoraria: process.env.ZONA_HORARIA || 'America/Bogota',
  gestion: {
    url: (process.env.GESTION_URL || '').replace(/\/+$/, ''),
    timeoutMs: entero(process.env.GESTION_TIMEOUT_MS, 60000),
    reintentos: entero(process.env.GESTION_REINTENTOS, 2),
  },
};

config.comprobar = () => {
  const faltan = [];
  if (config.jwtSecreto.length < 32) faltan.push('JWT_SECRET (mínimo 32 caracteres)');
  if (!/^https?:\/\//.test(config.gestion.url)) faltan.push('GESTION_URL (http:// o https://)');
  if (faltan.length) throw new Error(`Faltan variables de entorno: ${faltan.join(', ')}`);
};

module.exports = config;
