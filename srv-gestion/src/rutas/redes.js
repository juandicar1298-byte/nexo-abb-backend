'use strict';

const { Router } = require('express');
const m = require('../modelo');
const { reglas, validar, idDe } = require('../validar');
const { http, asincrono } = require('../errores');

const { sql } = m;
const router = Router();

const esquema = { nombre: reglas.texto('nombre', 45), url: reglas.url('url') };

async function redO404(id) {
  const [f] = await sql`SELECT id, nombre, url FROM personal_management.red_social WHERE id = ${id}`;
  if (!f) throw http.noEncontrado(`No existe una red social con id ${id}`);
  return m.red(f);
}

async function nombreLibre(nombre, excluirId = 0) {
  const [f] = await sql`
    SELECT 1 FROM personal_management.red_social
    WHERE LOWER(nombre) = LOWER(${nombre}) AND id <> ${excluirId} LIMIT 1`;
  if (f) throw http.conflicto(`Ya existe una red social llamada '${nombre}'`);
}

router.get('/', asincrono(async (req, res) => {
  res.json((await sql`SELECT id, nombre, url FROM personal_management.red_social ORDER BY nombre`).map(m.red));
}));

router.get('/:id', asincrono(async (req, res) => res.json(await redO404(idDe(req)))));

router.post('/', asincrono(async (req, res) => {
  const r = validar(req.body, esquema);
  await nombreLibre(r.nombre);
  const [f] = await sql`
    INSERT INTO personal_management.red_social (nombre, url) VALUES (${r.nombre}, ${r.url}) RETURNING id, nombre, url`;
  res.status(201).json(m.red(f));
}));

router.put('/:id', asincrono(async (req, res) => {
  const id = idDe(req);
  const r = { ...(await redO404(id)), ...validar(req.body, esquema, { parcial: true }) };
  await nombreLibre(r.nombre, id);
  const [f] = await sql`
    UPDATE personal_management.red_social SET nombre = ${r.nombre}, url = ${r.url}
    WHERE id = ${id} RETURNING id, nombre, url`;
  res.json(m.red(f));
}));

/** No se borra una red que todavía tiene perfiles. */
router.delete('/:id', asincrono(async (req, res) => {
  const id = idDe(req);
  await redO404(id);
  const [{ total }] = await sql`SELECT COUNT(*)::int AS total FROM personal_management.perfil_social WHERE red_social_id = ${id}`;
  if (total > 0) throw http.conflicto(`No se puede eliminar la red social: tiene ${total} perfil(es) asociado(s)`);
  await sql`DELETE FROM personal_management.red_social WHERE id = ${id}`;
  res.json({ mensaje: `Red social con id ${id} eliminada` });
}));

module.exports = router;
