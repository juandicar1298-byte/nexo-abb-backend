'use strict';

const EstrategiaAutenticacion = require('./EstrategiaAutenticacion');
const CuentaRepositorio = require('../models/repositorios/CuentaRepositorio');
const { verificarPassword } = require('../utils/seguridad');
const { ErrorNoAutorizado, ErrorProhibido } = require('../utils/errores');

const MENSAJE_CREDENCIALES = 'Correo o contraseña incorrectos';

/** Estrategia de ingreso con correo y contraseña. */
class EstrategiaCorreo extends EstrategiaAutenticacion {
  constructor({ cuentaRepositorio = new CuentaRepositorio() } = {}) {
    super('correo');
    this.cuentas = cuentaRepositorio;
  }

  async autenticar({ correo, password }) {
    const cuenta = await this.cuentas.buscarPorCorreo(correo);
    // Se calcula el hash aunque la cuenta no exista para no revelar, por el
    // tiempo de respuesta, si el correo está registrado.
    const coincide = await verificarPassword(password, cuenta?.passwordHash);

    // Mismo mensaje si el correo no existe o la contraseña está mal (401)
    if (!cuenta || !cuenta.tienePassword || !coincide) {
      throw new ErrorNoAutorizado(MENSAJE_CREDENCIALES);
    }
    // Contraseña correcta pero cuenta sin verificar (403)
    if (!cuenta.verificada) {
      throw new ErrorProhibido(
        'La cuenta aún no ha sido verificada. Revisa tu correo o solicita un nuevo código'
      );
    }
    return cuenta;
  }
}

module.exports = EstrategiaCorreo;
