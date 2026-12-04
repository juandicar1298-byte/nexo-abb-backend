'use strict';

const postgres = require('postgres');
const { db } = require('./config');

const opciones = {
  ssl: db.ssl === 'disable' ? false : db.ssl,
  max: db.max,
  idle_timeout: 20,
  connect_timeout: 15,
  prepare: db.prepare,
  onnotice: () => {},
};

/** Pool único de conexiones a PostgreSQL (Supabase). */
const sql = db.url
  ? postgres(db.url, opciones)
  : postgres({ ...opciones, host: db.host, port: db.puerto, database: db.nombre, username: db.usuario, password: db.password });

module.exports = sql;
