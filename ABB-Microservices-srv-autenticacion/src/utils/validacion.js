'use strict';

const { ErrorValidacion } = require('./errores');

const REGEX_CORREO = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.[a-z]{2,}$/;

function estaVacio(valor) {
  return valor === undefined || valor === null || (typeof valor === 'string' && valor.trim() === '');
}

/**
 * Reglas de validación reutilizables. Cada una devuelve el valor
 * normalizado o lanza ErrorValidacion indicando el campo que falla.
 */
const Validar = {
  texto(valor, { campo, max, min = 1, requerido = true }) {
    if (estaVacio(valor)) {
      if (requerido) throw ErrorValidacion.campo(campo, 'es obligatorio');
      return null;
    }
    if (typeof valor !== 'string') throw ErrorValidacion.campo(campo, 'debe ser texto');
    const limpio = valor.trim().replace(/\s+/g, ' ');
    if (limpio.length < min) throw ErrorValidacion.campo(campo, `debe tener al menos ${min} caracteres`);
    if (limpio.length > max) throw ErrorValidacion.campo(campo, `no puede superar ${max} caracteres`);
    return limpio;
  },

  correo(valor, campo = 'correo') {
    if (estaVacio(valor)) throw ErrorValidacion.campo(campo, 'es obligatorio');
    if (typeof valor !== 'string') throw ErrorValidacion.campo(campo, 'debe ser texto');
    const correo = valor.trim().toLowerCase();
    if (correo.length > 254 || !REGEX_CORREO.test(correo)) {
      throw ErrorValidacion.campo(campo, 'no tiene un formato de correo válido');
    }
    return correo;
  },

  /** Contraseña nueva: mínimo 8 caracteres con mayúscula, minúscula y dígito. */
  passwordNueva(valor, campo = 'password') {
    if (estaVacio(valor)) throw ErrorValidacion.campo(campo, 'es obligatoria');
    if (typeof valor !== 'string') throw ErrorValidacion.campo(campo, 'debe ser texto');
    if (valor.length < 8) throw ErrorValidacion.campo(campo, 'debe tener al menos 8 caracteres');
    if (valor.length > 128) throw ErrorValidacion.campo(campo, 'no puede superar 128 caracteres');
    if (!/[A-Z]/.test(valor)) throw ErrorValidacion.campo(campo, 'debe incluir al menos una letra mayúscula');
    if (!/[a-z]/.test(valor)) throw ErrorValidacion.campo(campo, 'debe incluir al menos una letra minúscula');
    if (!/\d/.test(valor)) throw ErrorValidacion.campo(campo, 'debe incluir al menos un número');
    return valor;
  },

  /** Contraseña al iniciar sesión: solo se exige que venga. */
  passwordIngreso(valor, campo = 'password') {
    if (estaVacio(valor)) throw ErrorValidacion.campo(campo, 'es obligatoria');
    if (typeof valor !== 'string') throw ErrorValidacion.campo(campo, 'debe ser texto');
    if (valor.length > 128) throw ErrorValidacion.campo(campo, 'no puede superar 128 caracteres');
    return valor;
  },

  codigoVerificacion(valor, campo = 'codigo') {
    if (estaVacio(valor)) throw ErrorValidacion.campo(campo, 'es obligatorio');
    const codigo = String(valor).trim();
    if (!/^\d{6}$/.test(codigo)) throw ErrorValidacion.campo(campo, 'debe ser un código de 6 dígitos');
    return codigo;
  },

  codigoOpaco(valor, campo = 'codigo') {
    if (estaVacio(valor)) throw ErrorValidacion.campo(campo, 'es obligatorio');
    if (typeof valor !== 'string') throw ErrorValidacion.campo(campo, 'debe ser texto');
    const codigo = valor.trim();
    if (!/^[A-Za-z0-9_-]{20,100}$/.test(codigo)) throw ErrorValidacion.campo(campo, 'no tiene un formato válido');
    return codigo;
  },
};

/**
 * Ejecuta varias validaciones y junta TODOS los errores en una sola
 * respuesta 400 (así el cliente ve de una vez todos los campos que fallan).
 * @param {Record<string, () => any>} reglas
 */
function validarCampos(reglas) {
  const resultado = {};
  const detalles = [];
  for (const [clave, regla] of Object.entries(reglas)) {
    try {
      resultado[clave] = regla();
    } catch (error) {
      if (error instanceof ErrorValidacion) detalles.push(...error.detalles);
      else throw error;
    }
  }
  if (detalles.length) throw ErrorValidacion.desdeDetalles(detalles);
  return resultado;
}

/** Devuelve el cuerpo de la petición solo si es un objeto JSON. */
function cuerpoObjeto(cuerpo) {
  return cuerpo && typeof cuerpo === 'object' && !Array.isArray(cuerpo) ? cuerpo : {};
}

module.exports = { Validar, validarCampos, cuerpoObjeto };
