'use strict';

const config = require('../config/config');
const { cuentas, verificacion, sesiones, oauth } = require('../servicios');
const { reglas, validar } = require('../validaciones/reglas');

/**
 * Controlador: lee y valida la petición, llama al servicio y responde.
 * No contiene SQL ni reglas de negocio.
 */
module.exports = {
  async registro(req, res) {
    const datos = validar(req.body, { nombre: reglas.nombre, correo: reglas.correo, password: reglas.passwordNueva });
    res.status(201).json(await cuentas.registrar(datos));
  },

  async verificar(req, res) {
    res.json(await verificacion.verificar(validar(req.body, { correo: reglas.correo, codigo: reglas.codigoVerificacion })));
  },

  async reenviar(req, res) {
    res.json(await verificacion.reenviar(validar(req.body, { correo: reglas.correo })));
  },

  async login(req, res) {
    res.json(await sesiones.ingresar('correo', validar(req.body, { correo: reglas.correo, password: reglas.password })));
  },

  async perfil(req, res) {
    res.json(await cuentas.perfil(req.cuenta.id));
  },

  /** GET /api/auth/:proveedor -> redirige al proveedor (Google o Facebook). */
  iniciarOAuth: (proveedor) => async (req, res) => {
    res.redirect(302, await oauth.iniciar(proveedor, req.query.retorno));
  },

  /** GET /api/auth/:proveedor/callback -> vuelve a la app con ?codigo= o ?error=. */
  callbackOAuth: (proveedor) => async (req, res) => {
    res.redirect(302, await oauth.callback(proveedor, req.query));
  },

  async canjear(req, res) {
    res.json(await sesiones.canjear(validar(req.body, { codigo: reglas.codigoOAuth })));
  },

  /** Página de prueba cuando APP_REDIRECT_URL apunta aquí: muestra el código para canjearlo a mano. */
  async resultado(req, res) {
    if (typeof req.query.error === 'string') {
      const mensaje = typeof req.query.mensaje === 'string' ? req.query.mensaje : 'No se completó el inicio de sesión';
      return res.status(400).json({ error: mensaje, detalles: [{ campo: 'oauth', mensaje: req.query.error }] });
    }
    const { codigo } = validar(req.query, { codigo: reglas.codigoOAuth });
    return res.json({
      mensaje: 'Inicio de sesión exitoso. Canjea este código (un solo uso) en POST /api/auth/oauth/token',
      codigo,
      expiraEnMinutos: config.oauth.minutosCodigo,
    });
  },
};
