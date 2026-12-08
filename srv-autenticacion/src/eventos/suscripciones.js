'use strict';

const { eventos, EVENTOS } = require('./PublicadorEventos');
const correo = require('../servicios/CorreoServicio');

/** Conecta los oyentes con los eventos. Se llama una vez al crear la app. */
function registrarSuscripciones() {
  eventos.suscribir(EVENTOS.VERIFICACION_SOLICITADA, ({ cuenta, codigo, minutos }) => correo.enviarCodigo({
    correo: cuenta.correo, nombre: cuenta.nombre, codigo, minutos,
  }));
}

module.exports = { registrarSuscripciones };
