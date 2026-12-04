'use strict';

const entorno = require('../config/entorno');

function partesFecha(fecha) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: entorno.zonaHoraria,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(fecha);
  return Object.fromEntries(partes.map((p) => [p.type, p.value]));
}

/** AAAA-MM-DD en la zona horaria configurada (para el nombre del archivo). */
function fechaISO(fecha = new Date()) {
  const p = partesFecha(fecha);
  return `${p.year}-${p.month}-${p.day}`;
}

/** DD/MM/AAAA HH:MM:SS en la zona horaria configurada. */
function fechaHoraLegible(fecha = new Date()) {
  const p = partesFecha(fecha);
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}:${p.second}`;
}

/** AAAA-MM-DD -> DD/MM/AAAA */
function fechaCorta(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : 'Sin dato';
}

module.exports = { fechaISO, fechaHoraLegible, fechaCorta };
