'use strict';

const express = require('express');
const cors = require('cors');
const config = require('./config');
const { conToken } = require('./token');
const { personasCompletas } = require('./gestion');
const { crearPdf } = require('./pdf');
const { asincrono, rutaNoEncontrada, manejadorErrores } = require('./errores');

/** Fecha y hora en la zona horaria del negocio. */
function ahora() {
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: config.zonaHoraria, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date()).map((p) => [p.type, p.value]));
  return { dia: `${partes.year}-${partes.month}-${partes.day}`, texto: `${partes.day}/${partes.month}/${partes.year} ${partes.hour}:${partes.minute}` };
}

function crearApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(cors({
    origin: config.cors === '*' ? '*' : config.cors.split(',').map((o) => o.trim()).filter(Boolean),
    exposedHeaders: ['Content-Disposition'], // la app lee el nombre del archivo
  }));

  app.get('/', (req, res) => res.json({
    servicio: config.servicio,
    estado: 'activo',
    mensaje: 'Microservicio de reportes funcionando',
    fecha: new Date().toISOString(),
  }));

  /** PDF con todo el personal. Si algo falla responde JSON, nunca un PDF a medias. */
  app.get('/api/reportes/personas', conToken, asincrono(async (req, res) => {
    const token = req.get('authorization').trim().split(/\s+/)[1];
    const personas = await personasCompletas(token);
    const { dia, texto } = ahora();
    const pdf = await crearPdf({
      titulo: 'Reporte de personal',
      generado: texto,
      zona: config.zonaHoraria,
      solicitante: req.cuenta.correo,
      personas,
    });
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="reporte_personas_${dia}.pdf"`,
      'Content-Length': pdf.length,
      'Cache-Control': 'no-store',
    });
    res.send(pdf);
  }));

  app.use(rutaNoEncontrada);
  app.use(manejadorErrores);
  return app;
}

module.exports = crearApp;
