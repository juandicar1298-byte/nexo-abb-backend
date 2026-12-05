'use strict';

const { Router } = require('express');
const m = require('../modelo');
const { reglas, validar, idDe } = require('../validar');
const { http, asincrono } = require('../errores');

const { sql } = m;
const router = Router();

const esquema = {
  nombre: reglas.texto('nombre', 60),
  apellido: reglas.texto('apellido', 60),
  fechaNacimiento: reglas.fechaNacimiento('fechaNacimiento'),
  ciudad: reglas.texto('ciudad', 60),
};


async function activas() {
  const filas = await sql`
    SELECT id, nombre, apellido, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha, ciudad
    FROM personal_management.usuario WHERE estado = 1 ORDER BY apellido, nombre, id`;
  return filas.map(m.persona);
}

router.get('/', asincrono(async (req, res) => res.json(await activas())));

/** Personas con teléfonos y perfiles en una sola respuesta (la usa srv-reportes). */
router.get('/completo', asincrono(async (req, res) => {
  const [personas, telefonos, perfiles] = await Promise.all([
    activas(),
    sql`SELECT id, numero, tipo, estado, usuario_id FROM personal_management.telefono ORDER BY usuario_id, id`,
    sql`
      SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red
      FROM personal_management.perfil_social p
      JOIN personal_management.red_social r ON r.id = p.red_social_id
      ORDER BY p.usuario_id, r.nombre`,
  ]);
  const porPersona = (filas, convertir) => filas.reduce((mapa, f) => {
    if (!mapa.has(f.usuario_id)) mapa.set(f.usuario_id, []);
    mapa.get(f.usuario_id).push(convertir(f));
    return mapa;
  }, new Map());
  const tel = porPersona(telefonos, m.telefono);
  const per = porPersona(perfiles, m.perfil);
  res.json(personas.map((p) => ({ ...p, telefonos: tel.get(p.id) || [], perfilesSociales: per.get(p.id) || [] })));
}));

router.get('/:id', asincrono(async (req, res) => {
  const p = await m.personaO404(idDe(req));
  const [telefonos, perfiles] = await Promise.all([
    sql`SELECT id, numero, tipo, estado, usuario_id FROM personal_management.telefono WHERE usuario_id = ${p.id} ORDER BY id`,
    sql`
      SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red
      FROM personal_management.perfil_social p
      JOIN personal_management.red_social r ON r.id = p.red_social_id
      WHERE p.usuario_id = ${p.id} ORDER BY r.nombre`,
  ]);
  res.json({ ...p, telefonos: telefonos.map(m.telefono), perfilesSociales: perfiles.map(m.perfil) });
}));

router.post('/', asincrono(async (req, res) => {
  const d = validar(req.body, esquema);
  const [f] = await sql`
    INSERT INTO personal_management.usuario (nombre, apellido, fecha_nacimiento, ciudad)
    VALUES (${d.nombre}, ${d.apellido}, ${d.fechaNacimiento}::date, ${d.ciudad})
    RETURNING id, nombre, apellido, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha, ciudad`;
  res.status(201).json(m.persona(f));
}));

router.put('/:id', asincrono(async (req, res) => {
  const id = idDe(req);
  const d = { ...(await m.personaO404(id)), ...validar(req.body, esquema, { parcial: true }) };
  const [f] = await sql`
    UPDATE personal_management.usuario
    SET nombre = ${d.nombre}, apellido = ${d.apellido}, fecha_nacimiento = ${d.fechaNacimiento}::date,
        ciudad = ${d.ciudad}, actualizado_en = NOW()
    WHERE id = ${id} AND estado = 1
    RETURNING id, nombre, apellido, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha, ciudad`;
  if (!f) throw http.noEncontrado(`No existe una persona con id ${id}`);
  res.json(m.persona(f));
}));

/** Borrado lógico: estado = 0. Sus teléfonos y perfiles quedan ocultos con ella. */
router.delete('/:id', asincrono(async (req, res) => {
  const id = idDe(req);
  const filas = await sql`
    UPDATE personal_management.usuario SET estado = 0, actualizado_en = NOW()
    WHERE id = ${id} AND estado = 1 RETURNING id`;
  if (!filas.length) throw http.noEncontrado(`No existe una persona con id ${id}`);
  res.json({ mensaje: `Persona con id ${id} eliminada (borrado lógico)` });
}));

module.exports = router;
