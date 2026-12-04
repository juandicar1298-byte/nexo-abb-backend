'use strict';

const { EmisorEventos, EVENTOS } = require('./EmisorEventos');
const verificacionServicio = require('../services/VerificacionServicio');
const logger = require('../utils/logger');

const SUSCRIPTOR_CORREO = 'enviarCorreoVerificacion';

/** Registra los observadores de los eventos de dominio. Se llama al crear la app. */
function registrarSuscriptores() {
  const emisor = EmisorEventos.obtener();

  emisor.suscribir(EVENTOS.CUENTA_REGISTRADA, SUSCRIPTOR_CORREO, async ({ cuenta }) =>
    verificacionServicio.generarYEnviarCodigo(cuenta)
  );

  emisor.suscribir(EVENTOS.CUENTA_REGISTRADA, 'auditoria', async ({ cuenta }) => {
    logger.info(`Auditoría: cuenta registrada id=${cuenta.id}`);
  });
}

module.exports = { registrarSuscriptores, SUSCRIPTOR_CORREO };
