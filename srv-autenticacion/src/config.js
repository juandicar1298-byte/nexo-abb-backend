'use strict';

require('dotenv').config();

function env(nombre, porDefecto) {
  const valor = process.env[nombre];
  return valor === undefined || valor.trim() === '' ? porDefecto : valor.trim();
}

const puerto = Number(env('PORT', env('SERVER_PORT', '3001')));
const urlPublica = env('PUBLIC_URL', env('RENDER_EXTERNAL_URL', `http://localhost:${puerto}`)).replace(/\/+$/, '');

const config = {
  servicio: 'srv-autenticacion',
  puerto,
  urlPublica,
  cors: env('CORS_ORIGINS', '*'),
  jwt: {
    secreto: env('JWT_SECRET'),
    expiraEn: env('JWT_EXPIRES_IN', '2h'),
  },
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
  emailjs: {
    serviceId: env('EMAILJS_SERVICE_ID'),
    templateId: env('EMAILJS_TEMPLATE_ID'),
    publicKey: env('EMAILJS_PUBLIC_KEY'),
    privateKey: env('EMAILJS_PRIVATE_KEY'),
  },
  verificacion: {
    minutos: Math.min(Number(env('VERIFICACION_MINUTOS', '15')) || 15, 15),
    intentosMaximos: 5,
  },
  oauth: {
    appRedirectUrl: env('APP_REDIRECT_URL', `${urlPublica}/api/auth/oauth/resultado`),
    minutosEstado: 10,
    minutosCodigo: 5,
    timeoutMs: Number(env('OAUTH_TIMEOUT_MS', '10000')),
    google: {
      clientId: env('GOOGLE_CLIENT_ID'),
      clientSecret: env('GOOGLE_CLIENT_SECRET'),
      callbackUrl: env('GOOGLE_CALLBACK_URL', `${urlPublica}/api/auth/google/callback`),
    },
    facebook: {
      appId: env('FACEBOOK_APP_ID'),
      appSecret: env('FACEBOOK_APP_SECRET'),
      callbackUrl: env('FACEBOOK_CALLBACK_URL', `${urlPublica}/api/auth/facebook/callback`),
      version: env('FACEBOOK_GRAPH_VERSION', 'v23.0'),
    },
  },
};

/** Lanza un error si faltan variables obligatorias; avisa de las opcionales. */
config.validar = function validar() {
  const faltan = [];
  if (!config.jwt.secreto) faltan.push('JWT_SECRET');
  if (!config.db.url && !config.db.host) faltan.push('DATABASE_URL');
  if (faltan.length) throw new Error(`Faltan variables de entorno obligatorias: ${faltan.join(', ')}`);
  const avisos = [];
  if (!Object.values(config.emailjs).every(Boolean)) avisos.push('EmailJS no configurado: no se enviarán códigos');
  if (!config.oauth.google.clientId || !config.oauth.google.clientSecret) avisos.push('Google OAuth no configurado');
  if (!config.oauth.facebook.appId || !config.oauth.facebook.appSecret) avisos.push('Facebook OAuth no configurado');
  return avisos;
};

module.exports = config;
