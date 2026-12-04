'use strict';

const autenticacionServicio = require('../services/AutenticacionServicio');
const verificacionServicio = require('../services/VerificacionServicio');
const oauthServicio = require('../services/OAuthServicio');
const sesionServicio = require('../services/SesionServicio');
const entorno = require('../config/entorno');
const { Validar, validarCampos, cuerpoObjeto } = require('../utils/validacion');

/**
 * Controladores: traducen HTTP <-> casos de uso. No contienen SQL ni
 * reglas de negocio; validan la entrada y delegan en los servicios.
 */

async function registrar(req, res, next) {
  try {
    const cuerpo = cuerpoObjeto(req.body);
    const datos = validarCampos({
      correo: () => Validar.correo(cuerpo.correo),
      password: () => Validar.passwordNueva(cuerpo.password),
      nombre: () => Validar.texto(cuerpo.nombre, { campo: 'nombre', min: 2, max: 100 }),
    });
    const resultado = await autenticacionServicio.registrar(datos);
    res.status(201).json(resultado);
  } catch (error) {
    next(error);
  }
}

async function verificar(req, res, next) {
  try {
    const cuerpo = cuerpoObjeto(req.body);
    const datos = validarCampos({
      correo: () => Validar.correo(cuerpo.correo),
      codigo: () => Validar.codigoVerificacion(cuerpo.codigo),
    });
    res.status(200).json(await verificacionServicio.verificar(datos));
  } catch (error) {
    next(error);
  }
}

async function reenviarVerificacion(req, res, next) {
  try {
    const cuerpo = cuerpoObjeto(req.body);
    const { correo } = validarCampos({ correo: () => Validar.correo(cuerpo.correo) });
    res.status(200).json(await verificacionServicio.reenviar(correo));
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const cuerpo = cuerpoObjeto(req.body);
    const datos = validarCampos({
      correo: () => Validar.correo(cuerpo.correo),
      password: () => Validar.passwordIngreso(cuerpo.password),
    });
    res.status(200).json(await autenticacionServicio.iniciarSesionCorreo(datos));
  } catch (error) {
    next(error);
  }
}

/** GET /api/auth/google | /api/auth/facebook -> redirección al proveedor */
function iniciarOAuth(proveedor) {
  return async (req, res, next) => {
    try {
      const url = await oauthServicio.iniciar(proveedor);
      res.redirect(302, url);
    } catch (error) {
      next(error);
    }
  };
}

/** GET /api/auth/{proveedor}/callback -> redirección a APP_REDIRECT_URL con codigo o error */
function callbackOAuth(proveedor) {
  return async (req, res, next) => {
    try {
      const destino = await oauthServicio.procesarCallback(proveedor, req.query);
      res.redirect(302, destino);
    } catch (error) {
      next(error);
    }
  };
}

async function canjearCodigoOAuth(req, res, next) {
  try {
    const cuerpo = cuerpoObjeto(req.body);
    const { codigo } = validarCampos({ codigo: () => Validar.codigoOpaco(cuerpo.codigo) });
    res.status(200).json(await sesionServicio.canjearCodigo(codigo));
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/auth/oauth/resultado: destino de prueba de APP_REDIRECT_URL.
 * Muestra el código recibido para canjearlo desde Postman sin la app.
 */
function resultadoOAuth(req, res, next) {
  try {
    const codigo = typeof req.query.codigo === 'string' ? req.query.codigo : null;
    const error = typeof req.query.error === 'string' ? req.query.error : null;
    if (error) {
      const mensaje = typeof req.query.mensaje === 'string' ? req.query.mensaje : 'No se completó el inicio de sesión';
      return res.status(400).json({ error: mensaje, detalles: [{ campo: 'oauth', mensaje: error }] });
    }
    const { codigo: valido } = validarCampos({ codigo: () => Validar.codigoOpaco(codigo) });
    return res.status(200).json({
      mensaje: 'Inicio de sesión exitoso. Canjea este código (un solo uso) en POST /api/auth/oauth/token',
      codigo: valido,
      expiraEnMinutos: entorno.oauth.minutosCodigo,
    });
  } catch (error) {
    return next(error);
  }
}

async function perfil(req, res, next) {
  try {
    res.status(200).json(await autenticacionServicio.obtenerPerfil(req.cuenta.id));
  } catch (error) {
    next(error);
  }
}

module.exports = {
  registrar,
  verificar,
  reenviarVerificacion,
  login,
  iniciarOAuth,
  callbackOAuth,
  canjearCodigoOAuth,
  resultadoOAuth,
  perfil,
};
