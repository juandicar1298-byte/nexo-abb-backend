'use strict';

const entorno = require('../config/entorno');
const logger = require('../utils/logger');
const GestionCliente = require('../clientes/GestionCliente');
const GeneradorReportePdf = require('./GeneradorReportePdf');
const PersonaReporte = require('../models/PersonaReporte');
const { fechaISO, fechaHoraLegible } = require('../utils/fechas');
const { ErrorAplicacion } = require('../utils/errores');

const TITULO = 'Reporte de personal registrado';

/**
 * Patrón Facade: una sola llamada, generarReporte(), oculta los pasos
 * internos: consultar srv-gestion por HTTPS, organizar los datos y dibujar
 * el PDF. El controlador no conoce ni el cliente HTTP ni PDFKit.
 */
class ReporteFacade {
  constructor({ gestionCliente = new GestionCliente(), generador = new GeneradorReportePdf() } = {}) {
    this.gestion = gestionCliente;
    this.generador = generador;
  }

  async generarReporte({ token, solicitante }) {
    // 1. Datos (errores 401 / 502 / 503 suben tal cual: nunca se genera un PDF incompleto)
    const datos = await this.gestion.obtenerPersonasCompletas(token);

    // 2. Organización
    const personas = datos.map((persona) => PersonaReporte.desdeApi(persona));
    const ahora = new Date();

    // 3. Dibujo del PDF
    let contenido;
    try {
      contenido = await this.generador.generar({
        titulo: TITULO,
        generadoEn: fechaHoraLegible(ahora),
        zonaHoraria: entorno.zonaHoraria,
        solicitante,
        personas,
      });
    } catch (error) {
      logger.error('Fallo al generar el PDF', error);
      throw new ErrorAplicacion('No se pudo generar el reporte PDF', 500);
    }

    return {
      contenido,
      nombreArchivo: `reporte_personas_${fechaISO(ahora)}.pdf`,
      totalPersonas: personas.length,
    };
  }
}

module.exports = new ReporteFacade();
module.exports.ReporteFacade = ReporteFacade;
