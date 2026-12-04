'use strict';

const BaseDatos = require('../config/baseDatos');
const entorno = require('../config/entorno');
const CuentaRepositorio = require('../models/repositorios/CuentaRepositorio');
const CodigoVerificacionRepositorio = require('../models/repositorios/CodigoVerificacionRepositorio');
const correoServicio = require('./CorreoServicio');
const { generarCodigoNumerico, hashSeguro, compararHashes } = require('../utils/seguridad');
const { ErrorValidacion } = require('../utils/errores');

const MENSAJE_REENVIO_GENERICO =
  'Si la cuenta existe y está pendiente de verificación, se envió un nuevo código al correo';

function errorCodigo(mensaje) {
  return new ErrorValidacion(mensaje, [{ campo: 'codigo', mensaje }]);
}

/**
 * Verificación de correo con código de 6 dígitos:
 *  - aleatorio (crypto.randomInt), guardado como HMAC-SHA256
 *  - vence en máx. 15 minutos, máx. 5 intentos, un solo uso
 *  - al reenviar, el código anterior queda invalidado
 */
class VerificacionServicio {
  constructor({
    sql = BaseDatos.obtener(),
    cuentaRepositorio = new CuentaRepositorio(),
    codigoRepositorio = new CodigoVerificacionRepositorio(),
    correo = correoServicio,
  } = {}) {
    this.sql = sql;
    this.cuentas = cuentaRepositorio;
    this.codigos = codigoRepositorio;
    this.correo = correo;
  }

  async generarYEnviarCodigo(cuenta) {
    const { minutos } = entorno.verificacion;
    const codigo = generarCodigoNumerico(6);
    const expiraEn = new Date(Date.now() + minutos * 60 * 1000);

    await this.sql.begin(async (tx) => {
      await this.codigos.invalidarPendientes(cuenta.id, tx);
      await this.codigos.crear({ cuentaId: cuenta.id, codigoHash: hashSeguro(codigo), expiraEn }, tx);
    });

    await this.correo.enviarCodigoVerificacion({
      correo: cuenta.correo,
      nombre: cuenta.nombre,
      codigo,
      minutos,
    });
    return { expiraEn };
  }

  async verificar({ correo, codigo }) {
    const { intentosMaximos } = entorno.verificacion;
    const cuenta = await this.cuentas.buscarPorCorreo(correo);
    if (!cuenta) throw errorCodigo('El código de verificación no es válido');
    if (cuenta.verificada) throw errorCodigo('La cuenta ya fue verificada; el código ya no es válido');

    const pendiente = await this.codigos.buscarPendiente(cuenta.id);
    if (!pendiente) throw errorCodigo('No hay un código pendiente para esta cuenta. Solicita uno nuevo');
    if (pendiente.expirado) throw errorCodigo('El código ha expirado. Solicita uno nuevo');

    const intentos = await this.codigos.registrarIntento(pendiente.id, intentosMaximos);
    if (intentos === null) {
      throw errorCodigo(`Se superó el máximo de ${intentosMaximos} intentos. Solicita un nuevo código`);
    }

    if (!compararHashes(hashSeguro(codigo), pendiente.codigoHash)) {
      const restantes = intentosMaximos - intentos;
      throw errorCodigo(
        restantes > 0
          ? `Código incorrecto. Te quedan ${restantes} intento(s)`
          : 'Código incorrecto. Se agotaron los intentos; solicita un nuevo código'
      );
    }

    await this.sql.begin(async (tx) => {
      const marcado = await this.codigos.marcarUsado(pendiente.id, tx);
      if (!marcado) throw errorCodigo('El código ya fue utilizado');
      await this.cuentas.marcarVerificada(cuenta.id, tx);
    });

    return { mensaje: 'Cuenta verificada correctamente. Ya puedes iniciar sesión' };
  }

  async reenviar(correo) {
    const cuenta = await this.cuentas.buscarPorCorreo(correo);
    if (!cuenta) return { mensaje: MENSAJE_REENVIO_GENERICO };
    if (cuenta.verificada) return { mensaje: 'La cuenta ya está verificada; puedes iniciar sesión' };

    // Si EmailJS falla, el error (502/503) sube al manejador central y el usuario puede reintentar
    const { expiraEn } = await this.generarYEnviarCodigo(cuenta);
    return { mensaje: MENSAJE_REENVIO_GENERICO, expiraEn };
  }
}

module.exports = new VerificacionServicio();
module.exports.VerificacionServicio = VerificacionServicio;
