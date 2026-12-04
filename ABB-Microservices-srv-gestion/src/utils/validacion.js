'use strict';

const { ErrorValidacion } = require('./errores');
const { esFechaReal, hoyISO } = require('./fechas');

const TIPOS_TELEFONO = Object.freeze(['Celular', 'Fijo', 'Trabajo', 'Otro']);
const ID_MAXIMO = 2147483647;

function estaVacio(valor) {
  return valor === undefined || valor === null || (typeof valor === 'string' && valor.trim() === '');
}

/**
 * Reglas de validación del servidor. Cada una devuelve el valor normalizado
 * o lanza ErrorValidacion (400) indicando el campo que falla.
 */
const Validar = {
  texto(valor, { campo, max, min = 1 }) {
    if (estaVacio(valor)) throw ErrorValidacion.campo(campo, 'es obligatorio');
    if (typeof valor !== 'string') throw ErrorValidacion.campo(campo, 'debe ser texto');
    const limpio = valor.trim().replace(/\s+/g, ' ');
    if (limpio.length < min) throw ErrorValidacion.campo(campo, `debe tener al menos ${min} caracteres`);
    if (limpio.length > max) throw ErrorValidacion.campo(campo, `no puede superar ${max} caracteres`);
    return limpio;
  },

  /** Fecha AAAA-MM-DD real, desde 1900 y que no esté en el futuro. */
  fechaPasada(valor, campo) {
    if (estaVacio(valor)) throw ErrorValidacion.campo(campo, 'es obligatoria');
    if (typeof valor !== 'string' || !esFechaReal(valor.trim())) {
      throw ErrorValidacion.campo(campo, 'debe ser una fecha real con formato AAAA-MM-DD');
    }
    const fecha = valor.trim();
    if (fecha < '1900-01-01') throw ErrorValidacion.campo(campo, 'no puede ser anterior a 1900-01-01');
    if (fecha > hoyISO()) throw ErrorValidacion.campo(campo, 'no puede estar en el futuro');
    return fecha;
  },

  /** 7 a 15 dígitos, con + inicial opcional. */
  numeroTelefono(valor, campo = 'numero') {
    if (estaVacio(valor)) throw ErrorValidacion.campo(campo, 'es obligatorio');
    if (typeof valor !== 'string' && typeof valor !== 'number') throw ErrorValidacion.campo(campo, 'debe ser texto');
    const numero = String(valor).trim();
    if (!/^\+?\d{7,15}$/.test(numero)) {
      throw ErrorValidacion.campo(campo, 'debe tener entre 7 y 15 dígitos (se permite + al inicio)');
    }
    return numero;
  },

  tipoTelefono(valor, campo = 'tipo') {
    if (estaVacio(valor)) throw ErrorValidacion.campo(campo, 'es obligatorio');
    const tipo = TIPOS_TELEFONO.find((t) => t.toLowerCase() === String(valor).trim().toLowerCase());
    if (!tipo) throw ErrorValidacion.campo(campo, `debe ser uno de: ${TIPOS_TELEFONO.join(', ')}`);
    return tipo;
  },

  url(valor, { campo, max = 255 }) {
    if (estaVacio(valor)) throw ErrorValidacion.campo(campo, 'es obligatoria');
    if (typeof valor !== 'string') throw ErrorValidacion.campo(campo, 'debe ser texto');
    const url = valor.trim();
    if (!/^https?:\/\//i.test(url)) throw ErrorValidacion.campo(campo, 'debe comenzar con http:// o https://');
    if (url.length > max) throw ErrorValidacion.campo(campo, `no puede superar ${max} caracteres`);
    try {
      const analizada = new URL(url);
      if (!analizada.hostname || /\s/.test(url)) throw new Error('sin host');
    } catch {
      throw ErrorValidacion.campo(campo, 'no es una dirección web válida');
    }
    return url;
  },

  /** Identificadores: enteros positivos (acepta "5" desde la URL). */
  id(valor, campo = 'id') {
    const texto = typeof valor === 'number' ? String(valor) : typeof valor === 'string' ? valor.trim() : '';
    if (!/^\d+$/.test(texto) || Number(texto) < 1 || Number(texto) > ID_MAXIMO) {
      throw ErrorValidacion.campo(campo, 'debe ser un número entero positivo');
    }
    return Number(texto);
  },

  booleano(valor, campo) {
    if (valor === true || valor === 1 || valor === 'true' || valor === '1') return true;
    if (valor === false || valor === 0 || valor === 'false' || valor === '0') return false;
    throw ErrorValidacion.campo(campo, 'debe ser true o false');
  },
};

/**
 * Asigna los campos de `datos` a una entidad usando sus setters (que validan)
 * y reúne todos los errores en una sola respuesta 400.
 *  - todos=true  (crear):      se asignan todos los campos; faltantes -> "es obligatorio"
 *  - todos=false (actualizar): solo los campos presentes; exige al menos uno
 * Los campos que no estén en la lista (edad, estado, id...) se ignoran:
 * los datos calculados o de control nunca se toman del cliente.
 */
function asignarCampos(entidad, datos, campos, { todos }) {
  const detalles = [];
  const presentes = campos.filter((campo) => datos[campo] !== undefined);
  if (!todos && presentes.length === 0) {
    throw new ErrorValidacion(
      `Debe enviar al menos uno de estos campos: ${campos.join(', ')}`,
      campos.map((campo) => ({ campo, mensaje: 'no se envió' }))
    );
  }
  for (const campo of todos ? campos : presentes) {
    try {
      entidad[campo] = datos[campo];
    } catch (error) {
      if (error instanceof ErrorValidacion) detalles.push(...error.detalles);
      else throw error;
    }
  }
  if (detalles.length) throw ErrorValidacion.desdeDetalles(detalles);
}

function cuerpoObjeto(cuerpo) {
  return cuerpo && typeof cuerpo === 'object' && !Array.isArray(cuerpo) ? cuerpo : {};
}

module.exports = { Validar, asignarCampos, cuerpoObjeto, TIPOS_TELEFONO };
