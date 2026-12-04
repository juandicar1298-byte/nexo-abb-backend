'use strict';

const BaseDatos = require('../config/baseDatos');
const CuentaRepositorio = require('../models/repositorios/CuentaRepositorio');
const IdentidadOAuthRepositorio = require('../models/repositorios/IdentidadOAuthRepositorio');
const CodigoVerificacionRepositorio = require('../models/repositorios/CodigoVerificacionRepositorio');
const { ErrorOAuth } = require('../utils/errores');

/**
 * Regla "una cuenta por correo" para Google y Facebook:
 *  1. Si la identidad del proveedor ya está vinculada -> esa cuenta.
 *  2. Si existe una cuenta con el mismo correo -> se vincula la identidad.
 *     Si esa cuenta NO estaba verificada se le borra la contraseña (evita
 *     que alguien registre un correo ajeno y luego entre con él).
 *  3. Si no existe -> se crea una cuenta ya verificada, sin contraseña.
 * Todo ocurre en una transacción.
 */
class VinculacionCuentaServicio {
  constructor({
    sql = BaseDatos.obtener(),
    cuentaRepositorio = new CuentaRepositorio(),
    identidadRepositorio = new IdentidadOAuthRepositorio(),
    codigoRepositorio = new CodigoVerificacionRepositorio(),
  } = {}) {
    this.sql = sql;
    this.cuentas = cuentaRepositorio;
    this.identidades = identidadRepositorio;
    this.codigos = codigoRepositorio;
  }

  /** @param {import('../adaptadores/PerfilOAuth')} perfil perfil ya normalizado por el adaptador */
  async resolverCuenta(perfil) {
    if (!perfil.correo) {
      throw new ErrorOAuth(
        'sin_correo',
        `Tu cuenta de ${perfil.nombreProveedor} no compartió un correo electrónico. ` +
          'Autoriza el permiso de correo o regístrate con tu correo y contraseña'
      );
    }
    if (!perfil.correoVerificado) {
      throw new ErrorOAuth(
        'correo_no_verificado',
        `El correo de tu cuenta de ${perfil.nombreProveedor} no está verificado por el proveedor`
      );
    }

    return this.sql.begin(async (tx) => {
      const cuentaVinculadaId = await this.identidades.buscarCuentaId(perfil.proveedor, perfil.proveedorId, tx);
      if (cuentaVinculadaId) {
        return this.cuentas.buscarPorId(cuentaVinculadaId, tx);
      }

      let cuenta = await this.cuentas.buscarPorCorreo(perfil.correo, tx);
      if (cuenta && !cuenta.verificada) {
        await this.cuentas.verificarYQuitarPassword(cuenta.id, tx);
        await this.codigos.invalidarPendientes(cuenta.id, tx);
      }
      if (!cuenta) {
        cuenta = await this.cuentas.crear(
          { correo: perfil.correo, nombre: perfil.nombre, passwordHash: null, verificada: true },
          tx
        );
      }

      await this.identidades.vincular(
        {
          cuentaId: cuenta.id,
          proveedor: perfil.proveedor,
          proveedorUsuarioId: perfil.proveedorId,
          correo: perfil.correo,
        },
        tx
      );
      return this.cuentas.buscarPorId(cuenta.id, tx);
    });
  }
}

module.exports = new VinculacionCuentaServicio();
module.exports.VinculacionCuentaServicio = VinculacionCuentaServicio;
