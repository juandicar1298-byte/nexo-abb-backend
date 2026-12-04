'use strict';

const sql = require('./db');
const { calcularEdad } = require('./validacion');

/* Conversión fila -> JSON de la API */

const aPersona = (f) => ({
  id: f.id,
  nombre: f.nombre,
  apellido: f.apellido,
  nombreCompleto: `${f.nombre} ${f.apellido}`,
  fechaNacimiento: f.fecha_nacimiento,
  edad: calcularEdad(f.fecha_nacimiento),
  ciudad: f.ciudad,
});

const aTelefono = (f) => ({
  id: f.id, numero: f.numero, tipo: f.tipo, activo: Number(f.estado) === 1, usuarioId: f.usuario_id,
});

const aRed = (f) => ({ id: f.id, nombre: f.nombre, url: f.url });

const aPerfil = (f) => ({
  redSocialId: f.red_social_id, usuarioId: f.usuario_id, redSocial: f.red_social_nombre ?? null, urlPerfil: f.url_perfil,
});

/* Personas (personal_management.usuario, borrado lógico con estado = 0) */

const personas = {
  async listar() {
    const filas = await sql`
      SELECT id, nombre, apellido, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento, ciudad
      FROM personal_management.usuario WHERE estado = 1
      ORDER BY apellido, nombre, id`;
    return filas.map(aPersona);
  },

  async porId(id) {
    const [f] = await sql`
      SELECT id, nombre, apellido, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento, ciudad
      FROM personal_management.usuario WHERE id = ${id} AND estado = 1`;
    return f ? aPersona(f) : null;
  },

  async crear(p) {
    const [f] = await sql`
      INSERT INTO personal_management.usuario (nombre, apellido, fecha_nacimiento, ciudad)
      VALUES (${p.nombre}, ${p.apellido}, ${p.fechaNacimiento}::date, ${p.ciudad})
      RETURNING id, nombre, apellido, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento, ciudad`;
    return aPersona(f);
  },

  async actualizar(id, p) {
    const [f] = await sql`
      UPDATE personal_management.usuario
      SET nombre = ${p.nombre}, apellido = ${p.apellido}, fecha_nacimiento = ${p.fechaNacimiento}::date,
          ciudad = ${p.ciudad}, actualizado_en = NOW()
      WHERE id = ${id} AND estado = 1
      RETURNING id, nombre, apellido, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento, ciudad`;
    return f ? aPersona(f) : null;
  },

  async eliminar(id) {
    const filas = await sql`
      UPDATE personal_management.usuario SET estado = 0, actualizado_en = NOW()
      WHERE id = ${id} AND estado = 1 RETURNING id`;
    return filas.length === 1;
  },
};

/* Teléfonos (estado 1/0 <-> activo true/false) */

const telefonos = {
  async listar() {
    const filas = await sql`
      SELECT t.id, t.numero, t.tipo, t.estado, t.usuario_id
      FROM personal_management.telefono t
      JOIN personal_management.usuario u ON u.id = t.usuario_id AND u.estado = 1
      ORDER BY t.usuario_id, t.id`;
    return filas.map(aTelefono);
  },

  async dePersona(usuarioId) {
    const filas = await sql`
      SELECT id, numero, tipo, estado, usuario_id FROM personal_management.telefono
      WHERE usuario_id = ${usuarioId} ORDER BY id`;
    return filas.map(aTelefono);
  },

  async porId(id) {
    const [f] = await sql`
      SELECT t.id, t.numero, t.tipo, t.estado, t.usuario_id
      FROM personal_management.telefono t
      JOIN personal_management.usuario u ON u.id = t.usuario_id AND u.estado = 1
      WHERE t.id = ${id}`;
    return f ? aTelefono(f) : null;
  },

  async numeroRepetido(usuarioId, numero, excluirId = 0) {
    const [f] = await sql`
      SELECT 1 FROM personal_management.telefono
      WHERE usuario_id = ${usuarioId} AND numero = ${numero} AND id <> ${excluirId} LIMIT 1`;
    return Boolean(f);
  },

  async crear(t) {
    const [f] = await sql`
      INSERT INTO personal_management.telefono (numero, tipo, estado, usuario_id)
      VALUES (${t.numero}, ${t.tipo}, ${t.activo ? 1 : 0}, ${t.usuarioId})
      RETURNING id, numero, tipo, estado, usuario_id`;
    return aTelefono(f);
  },

  async actualizar(id, t) {
    const [f] = await sql`
      UPDATE personal_management.telefono
      SET numero = ${t.numero}, tipo = ${t.tipo}, estado = ${t.activo ? 1 : 0}, usuario_id = ${t.usuarioId}
      WHERE id = ${id}
      RETURNING id, numero, tipo, estado, usuario_id`;
    return f ? aTelefono(f) : null;
  },

  async eliminar(id) {
    const filas = await sql`DELETE FROM personal_management.telefono WHERE id = ${id} RETURNING id`;
    return filas.length === 1;
  },
};

/* Redes sociales */

const redes = {
  async listar() {
    return (await sql`SELECT id, nombre, url FROM personal_management.red_social ORDER BY nombre`).map(aRed);
  },

  async porId(id) {
    const [f] = await sql`SELECT id, nombre, url FROM personal_management.red_social WHERE id = ${id}`;
    return f ? aRed(f) : null;
  },

  async nombreRepetido(nombre, excluirId = 0) {
    const [f] = await sql`
      SELECT 1 FROM personal_management.red_social
      WHERE LOWER(nombre) = LOWER(${nombre}) AND id <> ${excluirId} LIMIT 1`;
    return Boolean(f);
  },

  async totalPerfiles(id) {
    const [f] = await sql`SELECT COUNT(*)::int AS total FROM personal_management.perfil_social WHERE red_social_id = ${id}`;
    return f.total;
  },

  async crear(r) {
    const [f] = await sql`
      INSERT INTO personal_management.red_social (nombre, url) VALUES (${r.nombre}, ${r.url})
      RETURNING id, nombre, url`;
    return aRed(f);
  },

  async actualizar(id, r) {
    const [f] = await sql`
      UPDATE personal_management.red_social SET nombre = ${r.nombre}, url = ${r.url}
      WHERE id = ${id} RETURNING id, nombre, url`;
    return f ? aRed(f) : null;
  },

  async eliminar(id) {
    const filas = await sql`DELETE FROM personal_management.red_social WHERE id = ${id} RETURNING id`;
    return filas.length === 1;
  },
};

/* Perfiles sociales (llave compuesta red_social_id + usuario_id) */

const perfiles = {
  async listar() {
    const filas = await sql`
      SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red_social_nombre
      FROM personal_management.perfil_social p
      JOIN personal_management.usuario u ON u.id = p.usuario_id AND u.estado = 1
      JOIN personal_management.red_social r ON r.id = p.red_social_id
      ORDER BY p.usuario_id, r.nombre`;
    return filas.map(aPerfil);
  },

  async dePersona(usuarioId) {
    const filas = await sql`
      SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red_social_nombre
      FROM personal_management.perfil_social p
      JOIN personal_management.red_social r ON r.id = p.red_social_id
      WHERE p.usuario_id = ${usuarioId}
      ORDER BY r.nombre`;
    return filas.map(aPerfil);
  },

  async buscar(redSocialId, usuarioId) {
    const [f] = await sql`
      SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red_social_nombre
      FROM personal_management.perfil_social p
      JOIN personal_management.usuario u ON u.id = p.usuario_id AND u.estado = 1
      JOIN personal_management.red_social r ON r.id = p.red_social_id
      WHERE p.red_social_id = ${redSocialId} AND p.usuario_id = ${usuarioId}`;
    return f ? aPerfil(f) : null;
  },

  async existe(redSocialId, usuarioId) {
    const [f] = await sql`
      SELECT 1 FROM personal_management.perfil_social
      WHERE red_social_id = ${redSocialId} AND usuario_id = ${usuarioId}`;
    return Boolean(f);
  },

  async crear(p) {
    await sql`
      INSERT INTO personal_management.perfil_social (red_social_id, usuario_id, url_perfil)
      VALUES (${p.redSocialId}, ${p.usuarioId}, ${p.urlPerfil})`;
    return perfiles.buscar(p.redSocialId, p.usuarioId);
  },

  async actualizar(redSocialId, usuarioId, urlPerfil) {
    await sql`
      UPDATE personal_management.perfil_social SET url_perfil = ${urlPerfil}
      WHERE red_social_id = ${redSocialId} AND usuario_id = ${usuarioId}`;
    return perfiles.buscar(redSocialId, usuarioId);
  },

  async eliminar(redSocialId, usuarioId) {
    const filas = await sql`
      DELETE FROM personal_management.perfil_social
      WHERE red_social_id = ${redSocialId} AND usuario_id = ${usuarioId}
      RETURNING red_social_id`;
    return filas.length === 1;
  },
};

module.exports = { personas, telefonos, redes, perfiles };
