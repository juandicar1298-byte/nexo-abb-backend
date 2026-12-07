-- Alinea la base de Supabase "backend-final" (creada por una versión anterior del backend)
-- con schema.sql, sin perder datos: renombra columnas y tablas, agrega las que faltan
-- y convierte telefono.activo (boolean) en telefono.estado (0/1).
-- Se corre UNA sola vez, en Supabase → SQL Editor. Todo va en una transacción:
-- si algo falla, no se cambia nada.

BEGIN;

-- ---------------- authentication ----------------

ALTER TABLE authentication.cuenta RENAME COLUMN creada_en TO creado_en;
ALTER TABLE authentication.cuenta RENAME COLUMN actualizada_en TO actualizado_en;

ALTER TABLE authentication.codigo_verificacion RENAME COLUMN anulado TO invalidado;
ALTER TABLE authentication.codigo_verificacion ADD COLUMN usado_en TIMESTAMPTZ;
UPDATE authentication.codigo_verificacion SET usado_en = creado_en WHERE usado;
ALTER TABLE authentication.codigo_verificacion DROP COLUMN usado;
CREATE INDEX IF NOT EXISTS codigo_verificacion_cuenta_idx ON authentication.codigo_verificacion (cuenta_id);

ALTER TABLE authentication.oauth_state RENAME TO estado_oauth;

ALTER TABLE authentication.codigo_oauth RENAME TO codigo_intercambio;
ALTER TABLE authentication.codigo_intercambio ADD COLUMN usado_en TIMESTAMPTZ;
UPDATE authentication.codigo_intercambio SET usado_en = creado_en WHERE usado;
ALTER TABLE authentication.codigo_intercambio DROP COLUMN usado;

ALTER TABLE authentication.identidad_oauth RENAME COLUMN creada_en TO creado_en;
ALTER TABLE authentication.identidad_oauth ADD COLUMN correo VARCHAR(254);

-- ---------------- personal_management ----------------

ALTER TABLE personal_management.usuario RENAME COLUMN nombres TO nombre;
ALTER TABLE personal_management.usuario RENAME COLUMN apellidos TO apellido;

ALTER TABLE personal_management.telefono
  ADD COLUMN estado SMALLINT NOT NULL DEFAULT 1 CHECK (estado IN (0, 1));
UPDATE personal_management.telefono SET estado = CASE WHEN activo THEN 1 ELSE 0 END;
ALTER TABLE personal_management.telefono DROP COLUMN activo;

ALTER TABLE personal_management.red_social ADD COLUMN url VARCHAR(255);
UPDATE personal_management.red_social SET url = CASE nombre
  WHEN 'Facebook'  THEN 'https://www.facebook.com'
  WHEN 'Instagram' THEN 'https://www.instagram.com'
  WHEN 'LinkedIn'  THEN 'https://www.linkedin.com'
  WHEN 'TikTok'    THEN 'https://www.tiktok.com'
  WHEN 'X'         THEN 'https://x.com'
  ELSE 'https://www.' || lower(regexp_replace(nombre, '\s', '', 'g')) || '.com'
END;
ALTER TABLE personal_management.red_social ALTER COLUMN url SET NOT NULL;

COMMIT;
