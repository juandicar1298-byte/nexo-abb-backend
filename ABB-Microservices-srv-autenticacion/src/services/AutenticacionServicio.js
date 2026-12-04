'use strict';

const CuentaRepositorio = require('../models/repositorios/CuentaRepositorio');
const IdentidadOAuthRepositorio = require('../models/repositorios/IdentidadOAuthRepositorio');
const FabricaEstrategias = require('../estrategias/FabricaEstrategias');
const sesionServicio = require('./SesionServicio');
const { EmisorEventos, EVENTOS } = require('../eventos/EmisorEventos');
const { SUSCRIPTOR_CORREO } = require('../eventos/suscriptores');
const { hashPassword } = require('../utils/seguridad');
const { ErrorConflicto, ErrorNoEncontrado } = require('../utils/errores');

/** Casos de uso de registro, inicio de sesión con correo y perfil. */
class AutenticacionServicio {
  constructor({
    cuentaRepositorio = new CuentaRepositorio(),
    identidadRepositorio = new IdentidadOAuthRepositorio(),
    sesion = sesionServicio,
    emisor = EmisorEventos.obtener(),
  } = {}) {
    this.cuentas = cuentaRepositorio;
    this.identidades = identidadRepositorio;
    this.sesion = sesion;
    this.emisor = emisor;
  }

  async registrar({ correo, password, nombre }) {
    const existente = await this.cuentas.buscarPorCorreo(correo);
    if (existente) throw new ErrorConflicto('Ya existe una cuenta registrada con ese correo');

    const passwordHash = await hashPassword(password);
    const cuenta = await this.cuentas.crear({ correo, nombre, passwordHash, verificada: false });

    // Observer: el envío del correo lo hace el suscriptor del evento
    const resultados = await this.emisor.emitir(EVENTOS.CUENTA_REGISTRADA, { cuenta });
    const envio = resultados.find((r) => r.suscriptor === SUSCRIPTOR_CORREO);
    const correoEnviado = Boolean(envio?.exito);

    return {
      mensaje: correoEnviado
        ? 'Cuenta creada. Enviamos un código de verificación a tu correo'
        : 'Cuenta creada, pero no se pudo enviar el correo de verificación. ' +
          'Solicita el reenvío en POST /api/auth/reenviar-verificacion',
      correoEnviado,
      cuenta: cuenta.toJSON(),
    };
  }

  /** Inicio de sesión con correo: usa la estrategia 'correo' de la fábrica. */
  async iniciarSesionCorreo({ correo, password }) {
    const estrategia = FabricaEstrategias.crear('correo');
    const cuenta = await estrategia.autenticar({ correo, password });
    return this.sesion.emitirSesion(cuenta);
  }

  async obtenerPerfil(cuentaId) {
    const cuenta = await this.cuentas.buscarPorId(cuentaId);
    if (!cuenta) throw new ErrorNoEncontrado('La cuenta no existe');
    cuenta.proveedores = await this.identidades.listarProveedores(cuenta.id);
    return cuenta.toJSON();
  }
}

module.exports = new AutenticacionServicio();
module.exports.AutenticacionServicio = AutenticacionServicio;
