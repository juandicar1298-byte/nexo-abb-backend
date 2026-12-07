'use strict';

const config = require('../config/config');
const ClienteGestion = require('../clientes/ClienteGestion');
const { conReintentos, conTiempos } = require('../clientes/decoradores');
const FichaPersona = require('../modelos/FichaPersona');
const { crearPdf } = require('../pdf/GeneradorPdfPersonal');
const { ahora } = require('../utils/fechas');

/**
 * Patrón Facade: generarReporte() oculta los pasos para obtener el PDF:
 *   1. pedir las personas a srv-gestion (cliente decorado con reintentos y tiempos),
 *   2. organizarlas como fichas (FichaPersona),
 *   3. dibujar el PDF con pdfkit y armar el nombre del archivo.
 * El controlador solo llama a este método.
 */
class ServicioReportes {
  constructor({
    gestion = conTiempos(conReintentos(
      new ClienteGestion({ url: config.gestion.url, timeoutMs: config.gestion.timeoutMs }),
      { reintentos: config.gestion.reintentos },
    )),
    zonaHoraria = config.zonaHoraria,
  } = {}) {
    this.gestion = gestion;
    this.zonaHoraria = zonaHoraria;
  }

  async generarReporte({ token, solicitante }) {
    const personas = await this.gestion.personasCompletas(token);
    const fichas = personas.map((p) => new FichaPersona(p));
    const { dia, texto } = ahora(this.zonaHoraria);
    const pdf = await crearPdf({ titulo: 'Reporte de personal', generado: texto, zona: this.zonaHoraria, solicitante, fichas });
    return { pdf, nombreArchivo: `reporte_personas_${dia}.pdf` };
  }
}

module.exports = ServicioReportes;
