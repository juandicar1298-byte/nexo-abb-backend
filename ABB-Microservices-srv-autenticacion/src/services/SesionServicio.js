'use strict';

const entorno = require('../config/entorno');
const CuentaRepositorio = require('../models/repositorios/CuentaRepositorio');
const IdentidadOAuthRepositorio = require('../models/repositorios/IdentidadOAuthRepositorio');
const CodigoIntercambioRepositorio = require('../models/repositorios/CodigoIntercambioRepositorio');
const { firmarToken } = require('../utils/jwt');
const { generarTokenAleatorio, hashSeguro } = require('../utils/seguridad');
const { ErrorNoAutorizado } = require('../utils/errores');

/**
 * Emite la sesión (JWT HS256) y gestiona el código de un solo uso del
 * flujo OAuth (callback -> app -> POST /api/auth/oauth/token -> JWT).
 */
class SesionServicio {
  constructor({
    cuentaRepositorio = new CuentaRepositorio(),
    identidadRepositorio = new IdentidadOAuthRepositorio(),
    intercambioRepositorio = new CodigoIntercambioRepositorio(),
  } = {}) {
    this.cuentas = cuentaRepositorio;
    this.identidades = identidadRepositorio;
    this.intercambios = intercambioRepositorio;
  }

  async emitirSesion(cuenta) {
    cuenta.proveedores = await this.identidades.listarProveedores(cuenta.id);
    return {
      token: firmarToken({ id: cuenta.id, correo: cuenta.correo }),
      tipo: 'Bearer',
      expiraEn: entorno.jwt.expiraEn,
      cuenta: cuenta.toJSON(),
    };
  }

  async crearCodigoIntercambio(cuentaId) {
    const codigo = generarTokenAleatorio(32);
    const expiraEn = new Date(Date.now() + entorno.oauth.minutosCodigo * 60 * 1000);
    await this.intercambios.crear({ cuentaId, codigoHash: hashSeguro(codigo), expiraEn });
    return codigo;
  }

  async canjearCodigo(codigo) {
    const cuentaId = await this.intercambios.consumir(hashSeguro(codigo));
    if (!cuentaId) throw new ErrorNoAutorizado('El código no es válido, ya fue usado o expiró');
    const cuenta = await this.cuentas.buscarPorId(cuentaId);
    if (!cuenta) throw new ErrorNoAutorizado('El código no es válido, ya fue usado o expiró');
    return this.emitirSesion(cuenta);
  }
}

module.exports = new SesionServicio();
module.exports.SesionServicio = SesionServicio;
