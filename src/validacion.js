'use strict';

const { ErrorHttp, http } = require('./errores');

const REGEX_CORREO = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,}$/;

const vacio = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

const reglas = {
  texto(valor, campo, { min = 1, max }) {
    if (vacio(valor)) throw http.invalido(campo, 'es obligatorio');
    if (typeof valor !== 'string') throw http.invalido(campo, 'debe ser texto');
    const limpio = valor.trim().replace(/\s+/g, ' ');
    if (limpio.length < min) throw http.invalido(campo, `debe tener al menos ${min} caracteres`);
    if (limpio.length > max) throw http.invalido(campo, `no puede superar ${max} caracteres`);
    return limpio;
  },

  correo(valor, campo = 'correo') {
    if (vacio(valor)) throw http.invalido(campo, 'es obligatorio');
    if (typeof valor !== 'string') throw http.invalido(campo, 'debe ser texto');
    const correo = valor.trim().toLowerCase();
    if (correo.length > 254 || !REGEX_CORREO.test(correo)) throw http.invalido(campo, 'no tiene un formato de correo válido');
    return correo;
  },

  /** Contraseña nueva: 8+ caracteres con mayúscula, minúscula y número. */
  passwordNueva(valor, campo = 'password') {
    if (vacio(valor)) throw http.invalido(campo, 'es obligatoria');
    if (typeof valor !== 'string') throw http.invalido(campo, 'debe ser texto');
    if (valor.length < 8) throw http.invalido(campo, 'debe tener al menos 8 caracteres');
    if (valor.length > 128) throw http.invalido(campo, 'no puede superar 128 caracteres');
    if (!/[A-Z]/.test(valor)) throw http.invalido(campo, 'debe incluir al menos una letra mayúscula');
    if (!/[a-z]/.test(valor)) throw http.invalido(campo, 'debe incluir al menos una letra minúscula');
    if (!/\d/.test(valor)) throw http.invalido(campo, 'debe incluir al menos un número');
    return valor;
  },

  passwordIngreso(valor, campo = 'password') {
    if (vacio(valor)) throw http.invalido(campo, 'es obligatoria');
    if (typeof valor !== 'string') throw http.invalido(campo, 'debe ser texto');
    if (valor.length > 128) throw http.invalido(campo, 'no puede superar 128 caracteres');
    return valor;
  },

  codigoVerificacion(valor, campo = 'codigo') {
    if (vacio(valor)) throw http.invalido(campo, 'es obligatorio');
    const codigo = String(valor).trim();
    if (!/^\d{6}$/.test(codigo)) throw http.invalido(campo, 'debe ser un código de 6 dígitos');
    return codigo;
  },

  codigoOpaco(valor, campo = 'codigo') {
    if (vacio(valor)) throw http.invalido(campo, 'es obligatorio');
    if (typeof valor !== 'string') throw http.invalido(campo, 'debe ser texto');
    const codigo = valor.trim();
    if (!/^[A-Za-z0-9_-]{20,100}$/.test(codigo)) throw http.invalido(campo, 'no tiene un formato válido');
    return codigo;
  },
};

/**
 * Corre todas las reglas y junta todos los errores en un solo 400.
 * @param {Record<string, () => any>} campos
 */
function validar(campos) {
  const datos = {};
  const detalles = [];
  for (const [clave, regla] of Object.entries(campos)) {
    try {
      datos[clave] = regla();
    } catch (error) {
      if (error instanceof ErrorHttp && error.estado === 400) detalles.push(...error.detalles);
      else throw error;
    }
  }
  if (detalles.length) {
    const nombres = [...new Set(detalles.map((d) => d.campo))].join(', ');
    throw new ErrorHttp(400, `Datos inválidos en: ${nombres}`, detalles);
  }
  return datos;
}

const cuerpo = (body) => (body && typeof body === 'object' && !Array.isArray(body) ? body : {});

module.exports = { reglas, validar, cuerpo };
