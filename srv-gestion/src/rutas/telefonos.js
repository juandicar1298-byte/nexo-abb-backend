'use strict';

const { Router } = require('express');
const m = require('../modelo');
const { reglas, validar, idDe } = require('../validar');
const { http, asincrono } = require('../errores');

const { sql } = m;
const router = Router();

const esquema = {
  numero: reglas.telefono('numero'),
  tipo: reglas.tipoTelefono('tipo'),
  activo: reglas.booleano('activo'),
  usuarioId: reglas.id('usuarioId'),
};

// Solo teléfonos de personas activas
async function telefonoO404(id) {
  const [f] = await sql`
    SELECT t.id, t.numero, t.tipo, t.estado, t.usuario_id
    FROM personal_management.telefono t
    JOIN personal_management.usuario u ON u.id = t.usuario_id AND u.estado = 1
    WHERE t.id = ${id}`;
  if (!f) throw http.noEncontrado(`No existe un teléfono con id ${id}`);
  return m.telefono(f);
}

/** La persona debe existir y no puede tener ese número dos veces. */
async function revisar(t, excluirId = 0) {
  await m.exigirPersona(t.usuarioId);
  const [repetido] = await sql`
    SELECT 1 FROM personal_management.telefono
    WHERE usuario_id = ${t.usuarioId} AND numero = ${t.numero} AND id <> ${excluirId} LIMIT 1`;
  if (repetido) throw http.conflicto('La persona ya tiene registrado ese número de teléfono');
}

router.get('/', asincrono(async (req, res) => {
  const filas = await sql`
    SELECT t.id, t.numero, t.tipo, t.estado, t.usuario_id
    FROM personal_management.telefono t
    JOIN personal_management.usuario u ON u.id = t.usuario_id AND u.estado = 1
    ORDER BY t.usuario_id, t.id`;
  res.json(filas.map(m.telefono));
}));

router.get('/usuario/:usuarioId', asincrono(async (req, res) => {
  const p = await m.personaO404(idDe(req, 'usuarioId'));
  const filas = await sql`
    SELECT id, numero, tipo, estado, usuario_id FROM personal_management.telefono
    WHERE usuario_id = ${p.id} ORDER BY id`;
  res.json(filas.map(m.telefono));
}));

router.get('/:id', asincrono(async (req, res) => res.json(await telefonoO404(idDe(req)))));

router.post('/', asincrono(async (req, res) => {
  const cuerpo = req.body && typeof req.body === 'object' ? req.body : {};
  const t = validar({ ...cuerpo, activo: cuerpo.activo ?? true }, esquema);
  await revisar(t);
  const [f] = await sql`
    INSERT INTO personal_management.telefono (numero, tipo, estado, usuario_id)
    VALUES (${t.numero}, ${t.tipo}, ${t.activo ? 1 : 0}, ${t.usuarioId})
    RETURNING id, numero, tipo, estado, usuario_id`;
  res.status(201).json(m.telefono(f));
}));

router.put('/:id', asincrono(async (req, res) => {
  const id = idDe(req);
  const t = { ...(await telefonoO404(id)), ...validar(req.body, esquema, { parcial: true }) };
  await revisar(t, id);
  const [f] = await sql`
    UPDATE personal_management.telefono
    SET numero = ${t.numero}, tipo = ${t.tipo}, estado = ${t.activo ? 1 : 0}, usuario_id = ${t.usuarioId}
    WHERE id = ${id}
    RETURNING id, numero, tipo, estado, usuario_id`;
  res.json(m.telefono(f));
}));

router.delete('/:id', asincrono(async (req, res) => {
  const id = idDe(req);
  await telefonoO404(id);
  await sql`DELETE FROM personal_management.telefono WHERE id = ${id}`;
  res.json({ mensaje: `Teléfono con id ${id} eliminado` });
}));

module.exports = router;
