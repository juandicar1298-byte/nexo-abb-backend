'use strict';

const config = require('../config/config');
const CuentaRepositorio = require('../repositorios/CuentaRepositorio');
const IdentidadRepositorio = require('../repositorios/IdentidadRepositorio');
const CodigoIntercambioRepositorio = require('../repositorios/CodigoIntercambioRepositorio');
const cripto = require('../utils/cripto');
const { http } = require('../utils/errores');

/**
 * Inicio de sesión: elige la estrategia con la fábrica (Strategy + Factory Method) y
 * entrega el mismo tipo de JWT para los tres métodos.
 */
class SesionServicio {
  constructor({
    fabrica,
    cuentas = new CuentaRepositorio(),
    identidades = new IdentidadRepositorio(),
    intercambios = new CodigoIntercambioRepositorio(),
  }) {
    Object.assign(this, { fabrica, cuentas, identidades, intercambios });
  }

  async crearSesion(cuenta) {
    return {
      token: cripto.firmarJwt(cuenta),
      tipo: 'Bearer',
      expiraEn: config.jwt.expiraEn,
      cuenta: cuenta.vista(await this.identidades.proveedores(cuenta.id)),
    };
  }

  /** ingresar('correo', { correo, password }) */
  async ingresar(metodo, datos) {
    const cuenta = await this.fabrica.crear(metodo).autenticar(datos);
    return this.crearSesion(cuenta);
  }

  /** Código de un solo uso (5 minutos) que la app cambia por el JWT después de Google/Facebook. */
  async codigoParaApp(cuentaId) {
    const codigo = cripto.aleatorio(32);
    const expiraEn = new Date(Date.now() + config.oauth.minutosCodigo * 60_000);
    await this.intercambios.crear({ cuentaId, huella: cripto.huella(codigo), expiraEn });
    return codigo;
  }

  async canjear({ codigo }) {
    const cuentaId = await this.intercambios.consumir(cripto.huella(codigo));
    const cuenta = cuentaId ? await this.cuentas.porId(cuentaId) : null;
    if (!cuenta) throw http.noAutorizado('El código no es válido, ya fue usado o expiró');
    return this.crearSesion(cuenta);
  }
}

module.exports = SesionServicio;
