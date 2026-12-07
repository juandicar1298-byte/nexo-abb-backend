'use strict';

/** Fecha y hora actuales en la zona horaria del negocio (no la del servidor). */
function ahora(zonaHoraria) {
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: zonaHoraria, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  return {
    dia: `${partes.year}-${partes.month}-${partes.day}`,
    texto: `${partes.day}/${partes.month}/${partes.year} ${partes.hour}:${partes.minute}`,
  };
}

/** AAAA-MM-DD -> DD/MM/AAAA */
function fechaLarga(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : 'Sin dato';
}

module.exports = { ahora, fechaLarga };
