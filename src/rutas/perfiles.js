'use strict';

const { Router } = require('express');
const m = require('../modelo');
const { reglas, validar, idDe, idsDe } = require('../validar');
const { ErrorHttp, http, asincrono } = require('../errores');

const { sql } = m;
const router = Router();
const LLAVE = ['redSocialId', 'usuarioId'];

// Perfil (llave compuesta red + persona) de una persona activa
async function perfilO404(redSocialId, usuarioId) {
  const [f] = await sql`
    SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red
    FROM personal_management.perfil_social p
    JOIN personal_management.usuario u ON u.id = p.usuario_id AND u.estado = 1
    JOIN personal_management.red_social r ON r.id = p.red_social_id
    WHERE p.red_social_id = ${redSocialId} AND p.usuario_id = ${usuarioId}`;
  if (!f) throw http.noEncontrado(`No existe un perfil de la persona ${usuarioId} en la red social ${redSocialId}`);
  return m.perfil(f);
}

router.get('/', asincrono(async (req, res) => {
  const filas = await sql`
    SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red
    FROM personal_management.perfil_social p
    JOIN personal_management.usuario u ON u.id = p.usuario_id AND u.estado = 1
    JOIN personal_management.red_social r ON r.id = p.red_social_id
    ORDER BY p.usuario_id, r.nombre`;
  res.json(filas.map(m.perfil));
}));

router.get('/usuario/:usuarioId', asincrono(async (req, res) => {
  const p = await m.personaO404(idDe(req, 'usuarioId'));
  const filas = await sql`
    SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red
    FROM personal_management.perfil_social p
    JOIN personal_management.red_social r ON r.id = p.red_social_id
    WHERE p.usuario_id = ${p.id} ORDER BY r.nombre`;
  res.json(filas.map(m.perfil));
}));

router.get('/:redSocialId/:usuarioId', asincrono(async (req, res) => {
  const { redSocialId, usuarioId } = idsDe(req, LLAVE);
  res.json(await perfilO404(redSocialId, usuarioId));
}));

router.post('/', asincrono(async (req, res) => {
  const p = validar(req.body, {
    redSocialId: reglas.id('redSocialId'),
    usuarioId: reglas.id('usuarioId'),
    urlPerfil: reglas.url('urlPerfil'),
  });
  await m.exigirPersona(p.usuarioId);
  const [red] = await sql`SELECT 1 FROM personal_management.red_social WHERE id = ${p.redSocialId}`;
  if (!red) {
    throw new ErrorHttp(400, `La red social con id ${p.redSocialId} no existe`, [
      { campo: 'redSocialId', mensaje: 'no corresponde a una red social registrada' },
    ]);
  }
  const [existe] = await sql`
    SELECT 1 FROM personal_management.perfil_social
    WHERE red_social_id = ${p.redSocialId} AND usuario_id = ${p.usuarioId}`;
  if (existe) throw http.conflicto('La persona ya tiene un perfil en esa red social');
  await sql`
    INSERT INTO personal_management.perfil_social (red_social_id, usuario_id, url_perfil)
    VALUES (${p.redSocialId}, ${p.usuarioId}, ${p.urlPerfil})`;
  res.status(201).json(await perfilO404(p.redSocialId, p.usuarioId));
}));

router.put('/:redSocialId/:usuarioId', asincrono(async (req, res) => {
  const { redSocialId, usuarioId } = idsDe(req, LLAVE);
  await perfilO404(redSocialId, usuarioId);
  const { urlPerfil } = validar(req.body, { urlPerfil: reglas.url('urlPerfil') });
  await sql`
    UPDATE personal_management.perfil_social SET url_perfil = ${urlPerfil}
    WHERE red_social_id = ${redSocialId} AND usuario_id = ${usuarioId}`;
  res.json(await perfilO404(redSocialId, usuarioId));
}));

router.delete('/:redSocialId/:usuarioId', asincrono(async (req, res) => {
  const { redSocialId, usuarioId } = idsDe(req, LLAVE);
  await perfilO404(redSocialId, usuarioId);
  await sql`
    DELETE FROM personal_management.perfil_social
    WHERE red_social_id = ${redSocialId} AND usuario_id = ${usuarioId}`;
  res.json({ mensaje: `Perfil de la persona ${usuarioId} en la red social ${redSocialId} eliminado` });
}));

module.exports = router;
