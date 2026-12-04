'use strict';

const { zonaHoraria } = require('./config');
const { ErrorHttp, http } = require('./errores');

const TIPOS_TELEFONO = ['Celular', 'Fijo', 'Trabajo', 'Otro'];
const ID_MAXIMO = 2147483647;
const vacio = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

/** Fecha de hoy (AAAA-MM-DD) en la zona horaria configurada. */
function hoyISO() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: zonaHoraria, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

function esFechaReal(texto) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
  if (!m) return false;
  const [a, mes, d] = m.slice(1).map(Number);
  const f = new Date(Date.UTC(a, mes - 1, d));
  return f.getUTCFullYear() === a && f.getUTCMonth() === mes - 1 && f.getUTCDate() === d;
}

function calcularEdad(fechaISO) {
  if (!esFechaReal(fechaISO || '')) return null;
  const [aN, mN, dN] = fechaISO.split('-').map(Number);
  const [aH, mH, dH] = hoyISO().split('-').map(Number);
  return aH - aN - (mH < mN || (mH === mN && dH < dN) ? 1 : 0);
}

const reglas = {
  texto(valor, campo, max, min = 1) {
    if (vacio(valor)) throw http.invalido(campo, 'es obligatorio');
    if (typeof valor !== 'string') throw http.invalido(campo, 'debe ser texto');
    const limpio = valor.trim().replace(/\s+/g, ' ');
    if (limpio.length < min) throw http.invalido(campo, `debe tener al menos ${min} caracteres`);
    if (limpio.length > max) throw http.invalido(campo, `no puede superar ${max} caracteres`);
    return limpio;
  },

  fechaPasada(valor, campo) {
    if (vacio(valor)) throw http.invalido(campo, 'es obligatoria');
    if (typeof valor !== 'string' || !esFechaReal(valor.trim())) throw http.invalido(campo, 'debe ser una fecha real con formato AAAA-MM-DD');
    const fecha = valor.trim();
    if (fecha < '1900-01-01') throw http.invalido(campo, 'no puede ser anterior a 1900-01-01');
    if (fecha > hoyISO()) throw http.invalido(campo, 'no puede estar en el futuro');
    return fecha;
  },

  telefono(valor, campo = 'numero') {
    if (vacio(valor)) throw http.invalido(campo, 'es obligatorio');
    if (typeof valor !== 'string' && typeof valor !== 'number') throw http.invalido(campo, 'debe ser texto');
    const numero = String(valor).trim();
    if (!/^\+?\d{7,15}$/.test(numero)) throw http.invalido(campo, 'debe tener entre 7 y 15 dígitos (se permite + al inicio)');
    return numero;
  },

  tipoTelefono(valor, campo = 'tipo') {
    if (vacio(valor)) throw http.invalido(campo, 'es obligatorio');
    const tipo = TIPOS_TELEFONO.find((t) => t.toLowerCase() === String(valor).trim().toLowerCase());
    if (!tipo) throw http.invalido(campo, `debe ser uno de: ${TIPOS_TELEFONO.join(', ')}`);
    return tipo;
  },

  url(valor, campo, max = 255) {
    if (vacio(valor)) throw http.invalido(campo, 'es obligatoria');
    if (typeof valor !== 'string') throw http.invalido(campo, 'debe ser texto');
    const url = valor.trim();
    if (!/^https?:\/\//i.test(url)) throw http.invalido(campo, 'debe comenzar con http:// o https://');
    if (url.length > max) throw http.invalido(campo, `no puede superar ${max} caracteres`);
    try {
      if (!new URL(url).hostname || /\s/.test(url)) throw new Error('sin host');
    } catch {
      throw http.invalido(campo, 'no es una dirección web válida');
    }
    return url;
  },

  id(valor, campo = 'id') {
    const texto = typeof valor === 'number' ? String(valor) : typeof valor === 'string' ? valor.trim() : '';
    if (!/^\d+$/.test(texto) || Number(texto) < 1 || Number(texto) > ID_MAXIMO) throw http.invalido(campo, 'debe ser un número entero positivo');
    return Number(texto);
  },

  booleano(valor, campo) {
    if ([true, 1, 'true', '1'].includes(valor)) return true;
    if ([false, 0, 'false', '0'].includes(valor)) return false;
    throw http.invalido(campo, 'debe ser true o false');
  },
};

/**
 * Valida los campos de `datos` según `esquema` ({ campo: (valor) => normalizado }).
 * Creación (parcial=false): todos son obligatorios. Edición (parcial=true): solo los
 * enviados, y al menos uno. Junta todos los errores en un solo 400.
 */
function validarCuerpo(datos, esquema, { parcial = false } = {}) {
  const b = datos && typeof datos === 'object' && !Array.isArray(datos) ? datos : {};
  const campos = Object.keys(esquema);
  const aValidar = parcial ? campos.filter((c) => b[c] !== undefined) : campos;
  if (parcial && aValidar.length === 0) {
    throw new ErrorHttp(400, `Debe enviar al menos uno de estos campos: ${campos.join(', ')}`,
      campos.map((campo) => ({ campo, mensaje: 'no se envió' })));
  }
  const resultado = {};
  const detalles = [];
  for (const campo of aValidar) {
    try {
      resultado[campo] = esquema[campo](b[campo]);
    } catch (error) {
      if (error instanceof ErrorHttp && error.estado === 400) detalles.push(...error.detalles);
      else throw error;
    }
  }
  if (detalles.length) {
    throw new ErrorHttp(400, `Datos inválidos en: ${[...new Set(detalles.map((d) => d.campo))].join(', ')}`, detalles);
  }
  return resultado;
}

/** Valida varios parámetros de ruta a la vez (ej. llave compuesta). */
function validarIds(params, nombres) {
  return validarCuerpo(params, Object.fromEntries(nombres.map((n) => [n, (v) => reglas.id(v, n)])));
}

module.exports = { reglas, validarCuerpo, validarIds, calcularEdad, TIPOS_TELEFONO };
