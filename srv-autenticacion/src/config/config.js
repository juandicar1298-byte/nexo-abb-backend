'use strict';

const entero = (valor, porDefecto) => {
  const n = Number.parseInt(valor, 10);
  return Number.isFinite(n) && n > 0 ? n : porDefecto;
};

// Render publica la URL del servicio en RENDER_EXTERNAL_URL
const puerto = entero(process.env.PORT, 3001);
const urlPublica = (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${puerto}`).replace(/\/+$/, '');

const config = {
  servicio: 'srv-autenticacion',
  puerto,
  urlPublica,
  cors: process.env.CORS_ORIGINS || '*',
  baseDatos: process.env.DATABASE_URL || '',
  jwt: {
    secreto: process.env.JWT_SECRET || '',
    expiraEn: process.env.JWT_EXPIRES_IN || '2h',
  },
  verificacion: {
    minutos: entero(process.env.VERIFICACION_MINUTOS, 15),
    intentos: 5,
  },
  emailjs: {
    serviceId: process.env.EMAILJS_SERVICE_ID || '',
    templateId: process.env.EMAILJS_TEMPLATE_ID || '',
    publicKey: process.env.EMAILJS_PUBLIC_KEY || '',
    privateKey: process.env.EMAILJS_PRIVATE_KEY || '',
  },
  oauth: {
    regreso: process.env.APP_REDIRECT_URL || `${urlPublica}/api/auth/oauth/resultado`,
    // Otras direcciones de regreso que la app puede pedir con ?retorno= (p. ej. la versión web en tu PC).
    // Solo estas: así el código de un solo uso nunca se entrega a una página ajena.
    retornosPermitidos: (process.env.OAUTH_RETORNOS_PERMITIDOS
      || 'http://localhost:8081/auth,http://127.0.0.1:8081/auth,http://localhost:19006/auth,miapp://auth')
      .split(',').map((u) => u.trim()).filter(Boolean),
    minutosEstado: 10,
    minutosCodigo: 5,
    timeoutMs: 15000,
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      callback: process.env.GOOGLE_CALLBACK_URL || `${urlPublica}/api/auth/google/callback`,
    },
    facebook: {
      appId: process.env.FACEBOOK_APP_ID || '',
      appSecret: process.env.FACEBOOK_APP_SECRET || '',
      callback: process.env.FACEBOOK_CALLBACK_URL || `${urlPublica}/api/auth/facebook/callback`,
      version: process.env.FACEBOOK_GRAPH_VERSION || 'v21.0',
    },
  },
};

/** Detiene el arranque si falta algo sin lo cual el servicio no puede funcionar. */
config.comprobar = () => {
  const faltan = [];
  if (config.jwt.secreto.length < 32) faltan.push('JWT_SECRET (mínimo 32 caracteres)');
  if (!config.baseDatos) faltan.push('DATABASE_URL');
  try {
    new URL(config.oauth.regreso);
  } catch {
    faltan.push('APP_REDIRECT_URL (debe ser una URL válida)');
  }
  if (faltan.length) throw new Error(`Faltan variables de entorno: ${faltan.join(', ')}`);
};

module.exports = config;
