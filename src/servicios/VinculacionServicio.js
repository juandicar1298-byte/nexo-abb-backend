'use strict';

const BaseDatos = require('../config/baseDatos');
const CuentaRepositorio = require('../repositorios/CuentaRepositorio');
const CodigoVerificacionRepositorio = require('../repositorios/CodigoVerificacionRepositorio');
const IdentidadRepositorio = require('../repositorios/IdentidadRepositorio');
const { ErrorOAuth } = require('../utils/errores');

/**
 * Una sola cuenta por correo para Google y Facebook:
 *  - la identidad ya estaba vinculada -> esa cuenta
 *  - el correo ya existe -> se vincula (si no estaba verificada, queda verificada y SIN contraseña,
 *    para que nadie se apropie de un correo ajeno)
 *  - correo nuevo -> se crea una cuenta verificada, sin contraseña
 */
class VinculacionServicio {
  constructor({
    sql = BaseDatos.obtener(),
    cuentas = new CuentaRepositorio(),
    codigos = new CodigoVerificacionRepositorio(),
    identidades = new IdentidadRepositorio(),
  } = {}) {
    Object.assign(this, { sql, cuentas, codigos, identidades });
  }

  async cuentaDelPerfil(perfil, nombreProveedor) {
    if (!perfil.correo) {
      throw new ErrorOAuth('sin_correo', `Tu cuenta de ${nombreProveedor} no compartió un correo electrónico. `
        + 'Autoriza el permiso de correo o regístrate con tu correo y contraseña');
    }
    if (!perfil.correoVerificado) {
      throw new ErrorOAuth('correo_no_verificado', `El correo de tu cuenta de ${nombreProveedor} no está verificado por el proveedor`);
    }

    return this.sql.begin(async (tx) => {
      const vinculada = await this.identidades.cuentaDe(perfil.proveedor, perfil.id, tx);
      if (vinculada) return this.cuentas.porId(vinculada, tx);

      let cuenta = await this.cuentas.porCorreo(perfil.correo, tx);
      if (cuenta && !cuenta.verificada) {
        await this.cuentas.verificarSinPassword(cuenta.id, tx);
        await this.codigos.anularPendientes(cuenta.id, tx);
      }
      if (!cuenta) cuenta = await this.cuentas.crear({ correo: perfil.correo, nombre: perfil.nombre, verificada: true }, tx);
      await this.identidades.vincular({
        cuentaId: cuenta.id, proveedor: perfil.proveedor, proveedorUsuarioId: perfil.id, correo: perfil.correo,
      }, tx);
      return this.cuentas.porId(cuenta.id, tx);
    });
  }
}

module.exports = VinculacionServicio;
