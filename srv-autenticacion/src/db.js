'use strict';

const postgres = require('postgres');
const config = require('./config');

// Supabase exige SSL; en local (localhost) no hace falta
const local = /@(localhost|127\.0\.0\.1)[:/]/.test(config.baseDatos);

const sql = postgres(config.baseDatos, {
  ssl: local ? false : 'require',
  max: Number(process.env.DB_POOL_MAX) || 5,
  idle_timeout: 30,
  connect_timeout: 15,
  prepare: false, // compatible con el pooler de Supabase
  onnotice: () => {},
});

module.exports = sql;
