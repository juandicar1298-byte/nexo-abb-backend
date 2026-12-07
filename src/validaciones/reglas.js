'use strict';

const { zonaHoraria } = require('../config/config');
const { ErrorHttp, http } = require('../utils/errores');

const TIPOS_TELEFONO = ['Celular', 'Fijo', 'Trabajo', 'Otro'];
const vacio = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

/** Hoy (AAAA-MM-DD) en la zona horaria del negocio, no en la del servidor. */
const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: zonaHoraria, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

function fechaExiste(texto) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto || '');
  if (!m) return false;
  const [a, mes, d] = m.slice(1).map(Number);
  const f = new Date(Date.UTC(a, mes - 1, d));
  return f.getUTCFullYear() === a && f.getUTCMonth() === mes - 1 && f.getUTCDate() === d;
}

function edad(fecha) {
  if (!fechaExiste(fecha)) return null;
  const [a, m, d] = fecha.split('-').map(Number);
  const [ah, mh, dh] = hoy().split('-').map(Number);
  return ah - a - (mh < m || (mh === m && dh < d) ? 1 : 0);
}

const reglas = {
  texto: (campo, max) => (v) => {
    if (vacio(v)) throw http.campo(campo, 'es obligatorio');
    if (typeof v !== 'string') throw http.campo(campo, 'debe ser texto');
    const t = v.trim().replace(/\s+/g, ' ');
    if (t.length > max) throw http.campo(campo, `no puede superar ${max} caracteres`);
    return t;
  },

  fechaNacimiento: (campo) => (v) => {
    if (vacio(v)) throw http.campo(campo, 'es obligatoria');
    const f = typeof v === 'string' ? v.trim() : '';
    if (!fechaExiste(f)) throw http.campo(campo, 'debe ser una fecha real con formato AAAA-MM-DD');
    if (f < '1900-01-01') throw http.campo(campo, 'no puede ser anterior a 1900-01-01');
    if (f > hoy()) throw http.campo(campo, 'no puede estar en el futuro');
    return f;
  },

  telefono: (campo) => (v) => {
    if (vacio(v)) throw http.campo(campo, 'es obligatorio');
    if (typeof v !== 'string' && typeof v !== 'number') throw http.campo(campo, 'debe ser texto');
    const n = String(v).trim();
    if (!/^\+?\d{7,15}$/.test(n)) throw http.campo(campo, 'debe tener entre 7 y 15 dígitos (se permite + al inicio)');
    return n;
  },

  tipoTelefono: (campo) => (v) => {
    if (vacio(v)) throw http.campo(campo, 'es obligatorio');
    const tipo = TIPOS_TELEFONO.find((t) => t.toLowerCase() === String(v).trim().toLowerCase());
    if (!tipo) throw http.campo(campo, `debe ser uno de: ${TIPOS_TELEFONO.join(', ')}`);
    return tipo;
  },

  url: (campo, max = 255) => (v) => {
    if (vacio(v)) throw http.campo(campo, 'es obligatoria');
    if (typeof v !== 'string') throw http.campo(campo, 'debe ser texto');
    const u = v.trim();
    if (!/^https?:\/\//i.test(u)) throw http.campo(campo, 'debe comenzar con http:// o https://');
    if (u.length > max) throw http.campo(campo, `no puede superar ${max} caracteres`);
    let host = '';
    try { host = new URL(u).hostname; } catch { /* inválida */ }
    if (!host || /\s/.test(u)) throw http.campo(campo, 'no es una dirección web válida');
    return u;
  },

  id: (campo) => (v) => {
    const t = typeof v === 'number' ? String(v) : typeof v === 'string' ? v.trim() : '';
    if (!/^\d{1,10}$/.test(t) || Number(t) < 1 || Number(t) > 2147483647) throw http.campo(campo, 'debe ser un número entero positivo');
    return Number(t);
  },

  booleano: (campo) => (v) => {
    if ([true, 1, 'true', '1'].includes(v)) return true;
    if ([false, 0, 'false', '0'].includes(v)) return false;
    throw http.campo(campo, 'debe ser true o false');
  },
};

/**
 * Valida un objeto con { campo: regla }.
 * Crear: todos los campos son obligatorios. Editar (parcial): solo los que lleguen, mínimo uno.
 * Todos los errores salen juntos en un solo 400.
 */
function validar(cuerpo, esquema, { parcial = false } = {}) {
  const datos = cuerpo && typeof cuerpo === 'object' && !Array.isArray(cuerpo) ? cuerpo : {};
  const campos = Object.keys(esquema);
  const revisar = parcial ? campos.filter((c) => datos[c] !== undefined) : campos;
  if (parcial && !revisar.length) {
    throw new ErrorHttp(400, `Debe enviar al menos uno de estos campos: ${campos.join(', ')}`,
      campos.map((campo) => ({ campo, mensaje: 'no se envió' })));
  }
  const limpio = {};
  const detalles = [];
  for (const campo of revisar) {
    try {
      limpio[campo] = esquema[campo](datos[campo]);
    } catch (error) {
      if (error instanceof ErrorHttp && error.estado === 400) detalles.push(...error.detalles);
      else throw error;
    }
  }
  if (detalles.length) {
    throw new ErrorHttp(400, `Datos inválidos en: ${[...new Set(detalles.map((d) => d.campo))].join(', ')}`, detalles);
  }
  return limpio;
}

/**
 * Asigna datos a una entidad del dominio usando sus setters (que validan cada campo).
 * Crear: todos los campos son obligatorios. Editar (parcial): solo los que lleguen, mínimo uno.
 * Los errores de todos los campos se juntan en un solo 400.
 */
function asignar(entidad, cuerpo, campos, { parcial = false } = {}) {
  const datos = cuerpo && typeof cuerpo === 'object' && !Array.isArray(cuerpo) ? cuerpo : {};
  const revisar = parcial ? campos.filter((c) => datos[c] !== undefined) : campos;
  if (parcial && !revisar.length) {
    throw new ErrorHttp(400, `Debe enviar al menos uno de estos campos: ${campos.join(', ')}`,
      campos.map((campo) => ({ campo, mensaje: 'no se envió' })));
  }
  const detalles = [];
  for (const campo of revisar) {
    try {
      // eslint-disable-next-line no-param-reassign
      entidad[campo] = datos[campo];
    } catch (error) {
      if (error instanceof ErrorHttp && error.estado === 400) detalles.push(...error.detalles);
      else throw error;
    }
  }
  if (detalles.length) {
    throw new ErrorHttp(400, `Datos inválidos en: ${[...new Set(detalles.map((d) => d.campo))].join(', ')}`, detalles);
  }
  return entidad;
}

/** Parámetros de ruta numéricos: idDe(params, 'id') o idsDe(params, ['redSocialId', 'usuarioId']). */
const idDe = (params, nombre = 'id') => reglas.id(nombre)(params[nombre]);
const idsDe = (params, nombres) => validar(params, Object.fromEntries(nombres.map((n) => [n, reglas.id(n)])));

module.exports = { reglas, validar, asignar, idDe, idsDe, edad, TIPOS_TELEFONO };
