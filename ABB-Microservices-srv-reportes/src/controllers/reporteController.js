'use strict';

const reporteFacade = require('../services/ReporteFacade');

/** GET /api/reportes/personas -> descarga del PDF */
async function descargarReportePersonas(req, res, next) {
  try {
    const { contenido, nombreArchivo } = await reporteFacade.generarReporte({
      token: req.token,
      solicitante: req.cuenta.correo,
    });
    res.status(200);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${nombreArchivo}"`,
      'Content-Length': contenido.length,
      'Cache-Control': 'no-store',
    });
    res.end(contenido);
  } catch (error) {
    next(error);
  }
}

module.exports = { descargarReportePersonas };
