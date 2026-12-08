'use strict';

const config = require('../config/config');
const BaseDatos = require('../config/baseDatos');
const CuentaRepositorio = require('../repositorios/CuentaRepositorio');
const CodigoVerificacionRepositorio = require('../repositorios/CodigoVerificacionRepositorio');
const { eventos, EVENTOS } = require('../eventos/PublicadorEventos');
const cripto = require('../utils/cripto');
const { ErrorHttp } = require('../utils/errores');

const errorCodigo = (mensaje) => new ErrorHttp(400, mensaje, [{ campo: 'codigo', mensaje }]);
const AVISO_REENVIO = 'Si la cuenta existe y está pendiente de verificación, se envió un nuevo código al correo';

/** Código de verificación: aleatorio, 6 dígitos, guardado como huella, un solo uso, vence y máximo 5 intentos. */
class VerificacionServicio {
  constructor({
    sql = BaseDatos.obtener(),
    cuentas = new CuentaRepositorio(),
    codigos = new CodigoVerificacionRepositorio(),
  } = {}) {
    Object.assign(this, { sql, cuentas, codigos });
  }

  /**
   * Crea un código nuevo (anula los anteriores) y publica el evento que dispara el correo (Observer).
   * Devuelve { expiraEn, enviado, error }: no lanza si falla el correo.
   */
  async nuevoCodigo(cuenta) {
    const { minutos } = config.verificacion;
    const codigo = cripto.codigoSeisDigitos();
    const expiraEn = new Date(Date.now() + minutos * 60_000);
    await this.sql.begin(async (tx) => {
      await this.codigos.anularPendientes(cuenta.id, tx);
      await this.codigos.crear({ cuentaId: cuenta.id, huella: cripto.huella(codigo), expiraEn }, tx);
    });
    const { ok, errores } = await eventos.publicar(EVENTOS.VERIFICACION_SOLICITADA, { cuenta, codigo, minutos });
    return { expiraEn, enviado: ok, error: errores[0] || null };
  }

  async verificar({ correo, codigo }) {
    const maximo = config.verificacion.intentos;
    const cuenta = await this.cuentas.porCorreo(correo);
    if (!cuenta) throw errorCodigo('El código de verificación no es válido');
    if (cuenta.verificada) throw errorCodigo('La cuenta ya fue verificada; el código ya no es válido');

    const pendiente = await this.codigos.ultimoPendiente(cuenta.id);
    if (!pendiente) throw errorCodigo('No hay un código pendiente para esta cuenta. Solicita uno nuevo');
    if (pendiente.expirado) throw errorCodigo('El código ha expirado. Solicita uno nuevo');

    const intentos = await this.codigos.sumarIntento(pendiente.id, maximo);
    if (intentos === null) throw errorCodigo(`Se superó el máximo de ${maximo} intentos. Solicita un nuevo código`);

    if (!cripto.mismasHuellas(cripto.huella(codigo), pendiente.codigo_hash)) {
      const quedan = maximo - intentos;
      throw errorCodigo(quedan > 0
        ? `Código incorrecto. Te quedan ${quedan} intento(s)`
        : 'Código incorrecto. Se agotaron los intentos; solicita un nuevo código');
    }

    await this.sql.begin(async (tx) => {
      if (!(await this.codigos.usar(pendiente.id, tx))) throw errorCodigo('El código ya fue utilizado');
      await this.cuentas.marcarVerificada(cuenta.id, tx);
    });
    return { mensaje: 'Cuenta verificada correctamente. Ya puedes iniciar sesión' };
  }

  async reenviar({ correo }) {
    const cuenta = await this.cuentas.porCorreo(correo);
    if (!cuenta) return { mensaje: AVISO_REENVIO };
    if (cuenta.verificada) return { mensaje: 'La cuenta ya está verificada; puedes iniciar sesión' };
    const { expiraEn, enviado, error } = await this.nuevoCodigo(cuenta);
    if (!enviado) throw error; // 502/503 con mensaje claro; se puede volver a pedir
    return { mensaje: AVISO_REENVIO, expiraEn };
  }
}

module.exports = VerificacionServicio;
