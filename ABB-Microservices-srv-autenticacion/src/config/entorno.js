'use strict';

require('dotenv').config();

/**
 * Lee una variable de entorno y devuelve el valor por defecto si está vacía.
 */
function leer(nombre, valorPorDefecto = undefined) {
  const valor = process.env[nombre];
  if (valor === undefined || valor.trim() === '') return valorPorDefecto;
  return valor.trim();
}

function quitarBarraFinal(url) {
  return url ? url.replace(/\/+$/, '') : url;
}

const puerto = Number(leer('PORT', leer('SERVER_PORT', '3001')));
const urlPublica = quitarBarraFinal(
  leer('PUBLIC_URL', leer('RENDER_EXTERNAL_URL', `http://localhost:${puerto}`))
);
const minutosVerificacion = Math.min(Number(leer('VERIFICACION_MINUTOS', '15')) || 15, 15);

const entorno = Object.freeze({
  servicio: 'srv-autenticacion',
  puerto,
  modo: leer('NODE_ENV', 'development'),
  urlPublica,
  zonaHoraria: leer('ZONA_HORARIA', 'America/Bogota'),
  jwt: Object.freeze({
    secreto: leer('JWT_SECRET'),
    expiraEn: leer('JWT_EXPIRES_IN', '2h'),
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
  emailjs: Object.freeze({
    serviceId: leer('EMAILJS_SERVICE_ID'),
    templateId: leer('EMAILJS_TEMPLATE_ID'),
    publicKey: leer('EMAILJS_PUBLIC_KEY'),
    privateKey: leer('EMAILJS_PRIVATE_KEY'),
  }),
  verificacion: Object.freeze({
    minutos: minutosVerificacion,
    intentosMaximos: 5,
  }),
  oauth: Object.freeze({
    appRedirectUrl: leer('APP_REDIRECT_URL', `${urlPublica}/api/auth/oauth/resultado`),
    minutosEstado: 10,
    minutosCodigo: 5,
    timeoutMs: Number(leer('OAUTH_TIMEOUT_MS', '10000')),
    google: Object.freeze({
      clientId: leer('GOOGLE_CLIENT_ID'),
      clientSecret: leer('GOOGLE_CLIENT_SECRET'),
      callbackUrl: leer('GOOGLE_CALLBACK_URL', `${urlPublica}/api/auth/google/callback`),
    }),
    facebook: Object.freeze({
      appId: leer('FACEBOOK_APP_ID'),
      appSecret: leer('FACEBOOK_APP_SECRET'),
      callbackUrl: leer('FACEBOOK_CALLBACK_URL', `${urlPublica}/api/auth/facebook/callback`),
      versionGraph: leer('FACEBOOK_GRAPH_VERSION', 'v23.0'),
    }),
  }),
});

/**
 * Verifica las variables obligatorias al arrancar. Las opcionales
 * (EmailJS, Google, Facebook) solo generan advertencias: el servicio
 * arranca y responde con un error claro si se usa esa función.
 */
function validarEntorno(logger) {
  const faltantes = [];
  if (!entorno.jwt.secreto) faltantes.push('JWT_SECRET');
  if (!entorno.db.url && !entorno.db.host) faltantes.push('DATABASE_URL (o DB_HOST, DB_USER, DB_PASSWORD)');
  if (faltantes.length) {
    throw new Error(`Faltan variables de entorno obligatorias: ${faltantes.join(', ')}`);
  }
  if (entorno.jwt.secreto.length < 32) {
    logger.warn('JWT_SECRET tiene menos de 32 caracteres; usa un secreto más largo en producción');
  }
  const { emailjs, oauth } = entorno;
  if (!emailjs.serviceId || !emailjs.templateId || !emailjs.publicKey || !emailjs.privateKey) {
    logger.warn('EmailJS no está configurado: no se podrán enviar códigos de verificación');
  }
  if (!oauth.google.clientId || !oauth.google.clientSecret) {
    logger.warn('Google OAuth no está configurado (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)');
  }
  if (!oauth.facebook.appId || !oauth.facebook.appSecret) {
    logger.warn('Facebook OAuth no está configurado (FACEBOOK_APP_ID / FACEBOOK_APP_SECRET)');
  }
}

module.exports = Object.freeze({ ...entorno, validarEntorno });
