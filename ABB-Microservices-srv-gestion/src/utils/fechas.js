'use strict';

const entorno = require('../config/entorno');

const REGEX_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Fecha de hoy (AAAA-MM-DD) en la zona horaria configurada (Colombia por defecto). */
function hoyISO() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: entorno.zonaHoraria,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/** true si el texto AAAA-MM-DD es una fecha que existe en el calendario. */
function esFechaReal(texto) {
  const partes = REGEX_FECHA.exec(texto);
  if (!partes) return false;
  const [anio, mes, dia] = partes.slice(1).map(Number);
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia;
}

/** Edad cumplida a hoy, calculada en el servidor. */
function calcularEdad(fechaNacimientoISO) {
  if (!esFechaReal(fechaNacimientoISO)) return null;
  const [anioN, mesN, diaN] = fechaNacimientoISO.split('-').map(Number);
  const [anioH, mesH, diaH] = hoyISO().split('-').map(Number);
  let edad = anioH - anioN;
  if (mesH < mesN || (mesH === mesN && diaH < diaN)) edad -= 1;
  return edad;
}

module.exports = { hoyISO, esFechaReal, calcularEdad };
