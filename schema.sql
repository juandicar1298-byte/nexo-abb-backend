-- Esquema de la base de datos (Supabase / PostgreSQL).
-- Es idempotente: se puede correr sobre una base existente sin borrar datos.

CREATE SCHEMA IF NOT EXISTS authentication;
CREATE SCHEMA IF NOT EXISTS personal_management;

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

-- ---------------- personal_management ----------------

CREATE TABLE IF NOT EXISTS personal_management.usuario (
  id               SERIAL PRIMARY KEY,
  nombre           VARCHAR(60) NOT NULL,
  apellido         VARCHAR(60) NOT NULL,
  fecha_nacimiento DATE NOT NULL,
  ciudad           VARCHAR(60) NOT NULL,
  estado           SMALLINT NOT NULL DEFAULT 1 CHECK (estado IN (0, 1)),
  creado_en        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actualizado_en   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS personal_management.telefono (
  id         SERIAL PRIMARY KEY,
  numero     VARCHAR(16) NOT NULL,
  tipo       VARCHAR(10) NOT NULL CHECK (tipo IN ('Celular', 'Fijo', 'Trabajo', 'Otro')),
  estado     SMALLINT NOT NULL DEFAULT 1 CHECK (estado IN (0, 1)),
  usuario_id INTEGER NOT NULL REFERENCES personal_management.usuario(id)
);

CREATE TABLE IF NOT EXISTS personal_management.red_social (
  id     SERIAL PRIMARY KEY,
  nombre VARCHAR(45) NOT NULL UNIQUE,
  url    VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS personal_management.perfil_social (
  red_social_id INTEGER NOT NULL REFERENCES personal_management.red_social(id),
  usuario_id    INTEGER NOT NULL REFERENCES personal_management.usuario(id),
  url_perfil    VARCHAR(255) NOT NULL,
  PRIMARY KEY (red_social_id, usuario_id)
);
