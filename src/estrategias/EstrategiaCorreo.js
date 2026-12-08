'use strict';

const EstrategiaIngreso = require('./EstrategiaIngreso');
const CuentaRepositorio = require('../repositorios/CuentaRepositorio');
const cripto = require('../utils/cripto');
const { http } = require('../utils/errores');

/** Ingreso con correo y contraseña: 401 con el mismo mensaje si falla el correo o la clave; 403 sin verificar. */
class EstrategiaCorreo extends EstrategiaIngreso {
  constructor({ cuentas = new CuentaRepositorio() } = {}) {
    super();
    this.cuentas = cuentas;
  }

  get id() { return 'correo'; }

  async autenticar({ correo, password }) {
    const cuenta = await this.cuentas.porCorreo(correo);
    // Si el correo no existe se compara igual (contra un hash vacío) para no delatarlo por el tiempo de respuesta
    const valida = cuenta ? await cuenta.compararPassword(password) : await cripto.compararPassword(password, null);
    if (!cuenta || !valida) throw http.noAutorizado('Correo o contraseña incorrectos');
    if (!cuenta.verificada) throw http.prohibido('La cuenta aún no ha sido verificada. Revisa tu correo o solicita un nuevo código');
    return cuenta;
  }
}

module.exports = EstrategiaCorreo;
