-- Datos de ejemplo FICTICIOS para probar los dos esquemas.
-- Correr después de 01_authentication.sql y 02_personal_management.sql.
-- Idempotente: si los datos ya existen, no se duplican (ON CONFLICT / NOT EXISTS).
-- Las personas, teléfonos y correos son inventados; los dominios usan example.com.

BEGIN;

-- ---------------- authentication ----------------
-- Cuentas de ejemplo. El hash es de una contraseña aleatoria que nadie conoce:
-- sirven para ver la estructura, no para iniciar sesión. La cuenta de prueba real
-- se crea con POST /api/auth/registro y NO se escribe en el repositorio.

INSERT INTO authentication.cuenta (correo, nombre, password_hash, verificada) VALUES
  ('laura.gomez@example.com', 'Laura Gómez',
   'scrypt$16384$8$1$839a6ad50b6363257cf7ed9f6141cbd6$1edce193d8fd7530be489b91f7a2a46b4912ec2a67b5f0de74e082874e85726e30ac54555a21699e7f900d3e3921869179078477a40ea9789148124359669780',
   TRUE),
  ('andres.pardo@example.com', 'Andrés Pardo', NULL, TRUE),      -- solo entra con Google
  ('sin.verificar@example.com', 'Cuenta Sin Verificar',
   'scrypt$16384$8$1$839a6ad50b6363257cf7ed9f6141cbd6$1edce193d8fd7530be489b91f7a2a46b4912ec2a67b5f0de74e082874e85726e30ac54555a21699e7f900d3e3921869179078477a40ea9789148124359669780',
   FALSE)
ON CONFLICT (correo) DO NOTHING;

-- Identidad de Google vinculada a la cuenta de Andrés (el id del proveedor es inventado)
INSERT INTO authentication.identidad_oauth (cuenta_id, proveedor, proveedor_usuario_id, correo)
SELECT id, 'google', '100000000000000000001', correo
FROM authentication.cuenta WHERE correo = 'andres.pardo@example.com'
ON CONFLICT (proveedor, proveedor_usuario_id) DO NOTHING;

-- Código de verificación pendiente para la cuenta sin verificar.
-- Se guarda solo la huella HMAC-SHA256 (64 hex), nunca el código en claro; este valor es de relleno.
INSERT INTO authentication.codigo_verificacion (cuenta_id, codigo_hash, expira_en)
SELECT c.id, repeat('0', 64), NOW() + INTERVAL '15 minutes'
FROM authentication.cuenta c
WHERE c.correo = 'sin.verificar@example.com'
  AND NOT EXISTS (SELECT 1 FROM authentication.codigo_verificacion v WHERE v.cuenta_id = c.id);

-- ---------------- personal_management ----------------

INSERT INTO personal_management.red_social (nombre, url) VALUES
  ('Facebook',  'https://www.facebook.com'),
  ('Instagram', 'https://www.instagram.com'),
  ('LinkedIn',  'https://www.linkedin.com'),
  ('TikTok',    'https://www.tiktok.com'),
  ('X',         'https://x.com')
ON CONFLICT (nombre) DO NOTHING;

-- Personas (USUARIO). La 4.ª queda con borrado lógico (estado = 0) para probar que no se lista.
INSERT INTO personal_management.usuario (nombre, apellido, fecha_nacimiento, ciudad, estado)
SELECT v.nombre, v.apellido, v.fecha::date, v.ciudad, v.estado
FROM (VALUES
  ('Camila',    'Restrepo Díaz', '1998-03-14', 'Medellín',     1),
  ('Julián',    'Ortiz Herrera', '1985-11-02', 'Bogotá',       1),
  ('Valentina', 'Mora Salazar',  '2001-07-25', 'Cali',         1),
  ('Mateo',     'Suárez Lince',  '1979-01-30', 'Barranquilla', 0)
) AS v(nombre, apellido, fecha, ciudad, estado)
WHERE NOT EXISTS (
  SELECT 1 FROM personal_management.usuario u
  WHERE u.nombre = v.nombre AND u.apellido = v.apellido AND u.fecha_nacimiento = v.fecha::date
);

-- Teléfonos (números de ejemplo, no reales)
INSERT INTO personal_management.telefono (numero, tipo, estado, usuario_id)
SELECT v.numero, v.tipo, v.estado, u.id
FROM (VALUES
  ('Camila',    'Restrepo Díaz', '+573000000001', 'Celular', 1),
  ('Camila',    'Restrepo Díaz', '6040000001',    'Fijo',    1),
  ('Julián',    'Ortiz Herrera', '+573000000002', 'Celular', 1),
  ('Julián',    'Ortiz Herrera', '6010000002',    'Trabajo', 0),
  ('Valentina', 'Mora Salazar',  '+573000000003', 'Celular', 1)
) AS v(nombre, apellido, numero, tipo, estado)
JOIN personal_management.usuario u ON u.nombre = v.nombre AND u.apellido = v.apellido
WHERE NOT EXISTS (
  SELECT 1 FROM personal_management.telefono t WHERE t.usuario_id = u.id AND t.numero = v.numero
);

-- Perfiles sociales (PERFIL_SOCIAL: clave primaria red + persona)
INSERT INTO personal_management.perfil_social (red_social_id, usuario_id, url_perfil)
SELECT r.id, u.id, v.url
FROM (VALUES
  ('Camila',    'Restrepo Díaz', 'Instagram', 'https://www.instagram.com/camila.restrepo.demo'),
  ('Camila',    'Restrepo Díaz', 'LinkedIn',  'https://www.linkedin.com/in/camila-restrepo-demo'),
  ('Julián',    'Ortiz Herrera', 'X',         'https://x.com/julian_ortiz_demo'),
  ('Valentina', 'Mora Salazar',  'TikTok',    'https://www.tiktok.com/@valentina.mora.demo')
) AS v(nombre, apellido, red, url)
JOIN personal_management.usuario u ON u.nombre = v.nombre AND u.apellido = v.apellido
JOIN personal_management.red_social r ON r.nombre = v.red
ON CONFLICT (red_social_id, usuario_id) DO NOTHING;

COMMIT;
