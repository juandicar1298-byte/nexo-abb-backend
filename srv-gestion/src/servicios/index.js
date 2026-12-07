'use strict';

const PersonaServicio = require('./PersonaServicio');
const TelefonoServicio = require('./TelefonoServicio');
const RedSocialServicio = require('./RedSocialServicio');
const PerfilSocialServicio = require('./PerfilSocialServicio');

// Una instancia de cada servicio, con sus dependencias conectadas
const personas = new PersonaServicio();
const redes = new RedSocialServicio();
const telefonos = new TelefonoServicio({ personas });
const perfiles = new PerfilSocialServicio({ personas, redes });

module.exports = { personas, telefonos, redes, perfiles };
