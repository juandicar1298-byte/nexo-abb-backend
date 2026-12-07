'use strict';

const ServicioReportes = require('../servicios/ServicioReportes');

const reportes = new ServicioReportes();

module.exports = {
  /** PDF con todo el personal. Si algo falla responde JSON (manejador central), nunca un PDF a medias. */
  async personas(req, res) {
    const { pdf, nombreArchivo } = await reportes.generarReporte({ token: req.token, solicitante: req.cuenta.correo });
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${nombreArchivo}"`,
      'Content-Length': pdf.length,
      'Cache-Control': 'no-store',
    });
    res.send(pdf);
  },
};
