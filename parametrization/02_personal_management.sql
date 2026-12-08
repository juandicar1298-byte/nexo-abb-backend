-- Esquema personal_management: lo usa SOLO srv-gestion (srv-reportes no tiene base propia).
-- PostgreSQL (Supabase). Idempotente: se puede correr varias veces sin borrar datos.
-- Supabase -> SQL Editor -> pegar y Run. No se usa el esquema public (lo expone la Data API).

CREATE SCHEMA IF NOT EXISTS personal_management;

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
