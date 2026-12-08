-- Esquema authentication: lo usa SOLO srv-autenticacion.
-- PostgreSQL (Supabase). Idempotente: se puede correr varias veces sin borrar datos.
-- Supabase -> SQL Editor -> pegar y Run. No se usa el esquema public (lo expone la Data API).

CREATE SCHEMA IF NOT EXISTS authentication;

-- ---------------- authentication ----------------

CREATE TABLE IF NOT EXISTS authentication.cuenta (
  id              SERIAL PRIMARY KEY,
  correo          VARCHAR(254) NOT NULL UNIQUE,
  nombre          VARCHAR(100) NOT NULL,
  password_hash   TEXT,
  verificada      BOOLEAN NOT NULL DEFAULT FALSE,
  creado_en       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS authentication.codigo_verificacion (
  id          SERIAL PRIMARY KEY,
  cuenta_id   INTEGER NOT NULL REFERENCES authentication.cuenta(id) ON DELETE CASCADE,
  codigo_hash CHAR(64) NOT NULL,
  intentos    INTEGER NOT NULL DEFAULT 0,
  expira_en   TIMESTAMPTZ NOT NULL,
  usado_en    TIMESTAMPTZ,
  invalidado  BOOLEAN NOT NULL DEFAULT FALSE,
  creado_en   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS codigo_verificacion_cuenta_idx ON authentication.codigo_verificacion (cuenta_id);

CREATE TABLE IF NOT EXISTS authentication.estado_oauth (
  state_hash CHAR(64) PRIMARY KEY,
  proveedor  VARCHAR(20) NOT NULL,
  expira_en  TIMESTAMPTZ NOT NULL,
  creado_en  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS authentication.identidad_oauth (
  id                   SERIAL PRIMARY KEY,
  cuenta_id            INTEGER NOT NULL REFERENCES authentication.cuenta(id) ON DELETE CASCADE,
  proveedor            VARCHAR(20) NOT NULL,
  proveedor_usuario_id VARCHAR(255) NOT NULL,
  correo               VARCHAR(254),
  creado_en            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (proveedor, proveedor_usuario_id)
);

CREATE TABLE IF NOT EXISTS authentication.codigo_intercambio (
  id          SERIAL PRIMARY KEY,
  cuenta_id   INTEGER NOT NULL REFERENCES authentication.cuenta(id) ON DELETE CASCADE,
  codigo_hash CHAR(64) NOT NULL UNIQUE,
  expira_en   TIMESTAMPTZ NOT NULL,
  usado_en    TIMESTAMPTZ,
  creado_en   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
