'use strict';

const VinculacionServicio = require('./VinculacionServicio');
const VerificacionServicio = require('./VerificacionServicio');
const CuentaServicio = require('./CuentaServicio');
const SesionServicio = require('./SesionServicio');
const OAuthServicio = require('./OAuthServicio');
const FabricaEstrategias = require('../estrategias/fabricaEstrategias');

// Una instancia de cada servicio, con sus dependencias conectadas
const vinculacion = new VinculacionServicio();
const fabrica = new FabricaEstrategias({ vinculacion });
const verificacion = new VerificacionServicio();
const cuentas = new CuentaServicio({ verificacion });
const sesiones = new SesionServicio({ fabrica });
const oauth = new OAuthServicio({ fabrica, sesiones });

module.exports = { fabrica, verificacion, cuentas, sesiones, oauth };
