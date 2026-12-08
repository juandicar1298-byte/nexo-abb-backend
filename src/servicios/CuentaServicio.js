'use strict';

const CuentaRepositorio = require('../repositorios/CuentaRepositorio');
const IdentidadRepositorio = require('../repositorios/IdentidadRepositorio');
const cripto = require('../utils/cripto');
const { http } = require('../utils/errores');

/** Registro (queda pendiente de verificación) y perfil de la cuenta. */
class CuentaServicio {
  constructor({ verificacion, cuentas = new CuentaRepositorio(), identidades = new IdentidadRepositorio() }) {
    Object.assign(this, { verificacion, cuentas, identidades });
  }

  async registrar({ correo, password, nombre }) {
    if (await this.cuentas.porCorreo(correo)) throw http.conflicto('Ya existe una cuenta registrada con ese correo');
    let cuenta;
    try {
      cuenta = await this.cuentas.crear({ correo, nombre, passwordHash: await cripto.hashPassword(password) });
    } catch (error) {
      if (error.code === '23505') throw http.conflicto('Ya existe una cuenta registrada con ese correo');
      throw error;
    }

    // Si falla el correo, la cuenta queda creada y se puede pedir el reenvío
    let correoEnviado = false;
    try {
      ({ enviado: correoEnviado } = await this.verificacion.nuevoCodigo(cuenta));
    } catch (error) {
      console.error('[registro] no se pudo crear el código de verificación', error);
    }
    return {
      mensaje: correoEnviado
        ? 'Cuenta creada. Enviamos un código de verificación a tu correo'
        : 'Cuenta creada, pero no se pudo enviar el correo de verificación. Solicita el reenvío en POST /api/auth/reenviar-verificacion',
      correoEnviado,
      cuenta: cuenta.vista(),
    };
  }

  async perfil(id) {
    const cuenta = await this.cuentas.porId(id);
    if (!cuenta) throw http.noEncontrado('La cuenta no existe');
    return cuenta.vista(await this.identidades.proveedores(id));
  }
}

module.exports = CuentaServicio;
