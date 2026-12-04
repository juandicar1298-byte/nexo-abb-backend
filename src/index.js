'use strict';

const express = require('express');
const cors = require('cors');
const config = require('./config');

try {
  config.validar();
} catch (error) {
  console.error(`[error] ${error.message}`);
  process.exit(1);
}

const { requiereToken } = require('./auth');
const { personasCompletas } = require('./gestion');
const { generarPdf } = require('./pdf');
const { ErrorHttp, asincrono, manejadorErrores, rutaNoEncontrada } = require('./errores');

function partesFecha(fecha) {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: config.zonaHoraria, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(fecha);
  return Object.fromEntries(partes.map((p) => [p.type, p.value]));
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
const origen = config.cors === '*' ? '*' : config.cors.split(',').map((o) => o.trim()).filter(Boolean);
// Content-Disposition expuesto para que el navegador lea el nombre del archivo
app.use(cors({ origin: origen, exposedHeaders: ['Content-Disposition'] }));

app.get('/', (req, res) => res.json({
  servicio: config.servicio,
  estado: 'activo',
  mensaje: 'Microservicio de reportes funcionando',
  fecha: new Date().toISOString(),
}));

/** GET /api/reportes/personas -> PDF (los datos siempre vienen de srv-gestion). */
app.get('/api/reportes/personas', requiereToken, asincrono(async (req, res) => {
  const personas = await personasCompletas(req.token);
  const ahora = new Date();
  const f = partesFecha(ahora);

  let contenido;
  try {
    contenido = await generarPdf({
      titulo: 'Reporte de personal registrado',
      generadoEn: `${f.day}/${f.month}/${f.year} ${f.hour}:${f.minute}:${f.second}`,
      zonaHoraria: config.zonaHoraria,
      solicitante: req.cuenta.correo,
      personas,
    });
  } catch (error) {
    console.error('[pdf] fallo al generar', error);
    throw new ErrorHttp(500, 'No se pudo generar el reporte PDF');
  }

  res.status(200).set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="reporte_personas_${f.year}-${f.month}-${f.day}.pdf"`,
    'Content-Length': contenido.length,
    'Cache-Control': 'no-store',
  });
  res.end(contenido);
}));

app.use(rutaNoEncontrada);
app.use(manejadorErrores);

app.listen(config.puerto, () => console.log(`${config.servicio} escuchando en el puerto ${config.puerto}`));
process.on('unhandledRejection', (razon) => console.error('[error] promesa rechazada sin manejar', razon));
process.on('SIGTERM', () => process.exit(0));
process.on('SIGINT', () => process.exit(0));
