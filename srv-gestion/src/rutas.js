'use strict';

const { Router } = require('express');
const repo = require('./repositorio');
const { requiereToken } = require('./auth');
const { reglas, validarCuerpo, validarIds } = require('./validacion');
const { ErrorHttp, http, asincrono } = require('./errores');

const router = Router();
// Todas las rutas exigen un JWT válido (correo, Google o Facebook)
router.use(requiereToken);

const idDe = (req, nombre = 'id') => reglas.id(req.params[nombre], nombre);

const esquemaPersona = {
  nombre: (v) => reglas.texto(v, 'nombre', 60),
  apellido: (v) => reglas.texto(v, 'apellido', 60),
  fechaNacimiento: (v) => reglas.fechaPasada(v, 'fechaNacimiento'),
  ciudad: (v) => reglas.texto(v, 'ciudad', 60),
};

const esquemaTelefono = {
  numero: (v) => reglas.telefono(v, 'numero'),
  tipo: (v) => reglas.tipoTelefono(v, 'tipo'),
  activo: (v) => reglas.booleano(v, 'activo'),
  usuarioId: (v) => reglas.id(v, 'usuarioId'),
};

const esquemaRed = {
  nombre: (v) => reglas.texto(v, 'nombre', 45),
  url: (v) => reglas.url(v, 'url'),
};

async function personaActiva(usuarioId) {
  const persona = await repo.personas.porId(usuarioId);
  if (!persona) throw http.noEncontrado(`No existe una persona con id ${usuarioId}`);
  return persona;
}

/** La persona referenciada en el cuerpo debe existir (400, no 404: es un dato inválido). */
async function exigirPersonaReferenciada(usuarioId) {
  if (!(await repo.personas.porId(usuarioId))) {
    throw new ErrorHttp(400, `La persona con id ${usuarioId} no existe`, [
      { campo: 'usuarioId', mensaje: 'no corresponde a una persona registrada' },
    ]);
  }
}

/* ---------------- Personas ---------------- */

router.get('/usuarios', asincrono(async (req, res) => res.json(await repo.personas.listar())));

/** Personas con sus teléfonos y perfiles (lo usa srv-reportes). */
router.get('/usuarios/completo', asincrono(async (req, res) => {
  const [personas, telefonos, perfiles] = await Promise.all([repo.personas.listar(), repo.telefonos.listar(), repo.perfiles.listar()]);
  const agrupar = (lista) => lista.reduce((m, x) => m.set(x.usuarioId, [...(m.get(x.usuarioId) || []), x]), new Map());
  const tel = agrupar(telefonos);
  const per = agrupar(perfiles);
  res.json(personas.map((p) => ({ ...p, telefonos: tel.get(p.id) || [], perfilesSociales: per.get(p.id) || [] })));
}));

router.get('/usuarios/:id', asincrono(async (req, res) => {
  const persona = await personaActiva(idDe(req));
  const [telefonos, perfilesSociales] = await Promise.all([repo.telefonos.dePersona(persona.id), repo.perfiles.dePersona(persona.id)]);
  res.json({ ...persona, telefonos, perfilesSociales });
}));

router.post('/usuarios', asincrono(async (req, res) => {
  res.status(201).json(await repo.personas.crear(validarCuerpo(req.body, esquemaPersona)));
}));

router.put('/usuarios/:id', asincrono(async (req, res) => {
  const id = idDe(req);
  const actual = await personaActiva(id);
  const cambios = validarCuerpo(req.body, esquemaPersona, { parcial: true });
  const actualizada = await repo.personas.actualizar(id, { ...actual, ...cambios });
  if (!actualizada) throw http.noEncontrado(`No existe una persona con id ${id}`);
  res.json(actualizada);
}));

router.delete('/usuarios/:id', asincrono(async (req, res) => {
  const id = idDe(req);
  if (!(await repo.personas.eliminar(id))) throw http.noEncontrado(`No existe una persona con id ${id}`);
  res.json({ mensaje: `Persona con id ${id} eliminada (borrado lógico)` });
}));

/* ---------------- Teléfonos ---------------- */

async function validarTelefonoUnico(t, excluirId = 0) {
  await exigirPersonaReferenciada(t.usuarioId);
  if (await repo.telefonos.numeroRepetido(t.usuarioId, t.numero, excluirId)) {
    throw http.conflicto('La persona ya tiene registrado ese número de teléfono');
  }
}

async function telefonoExistente(id) {
  const telefono = await repo.telefonos.porId(id);
  if (!telefono) throw http.noEncontrado(`No existe un teléfono con id ${id}`);
  return telefono;
}

router.get('/telefonos', asincrono(async (req, res) => res.json(await repo.telefonos.listar())));

router.get('/telefonos/usuario/:usuarioId', asincrono(async (req, res) => {
  const persona = await personaActiva(idDe(req, 'usuarioId'));
  res.json(await repo.telefonos.dePersona(persona.id));
}));

router.get('/telefonos/:id', asincrono(async (req, res) => res.json(await telefonoExistente(idDe(req)))));

router.post('/telefonos', asincrono(async (req, res) => {
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  const telefono = validarCuerpo({ ...b, activo: b.activo ?? true }, esquemaTelefono);
  await validarTelefonoUnico(telefono);
  res.status(201).json(await repo.telefonos.crear(telefono));
}));

router.put('/telefonos/:id', asincrono(async (req, res) => {
  const id = idDe(req);
  const actual = await telefonoExistente(id);
  const telefono = { ...actual, ...validarCuerpo(req.body, esquemaTelefono, { parcial: true }) };
  await validarTelefonoUnico(telefono, id);
  res.json(await repo.telefonos.actualizar(id, telefono));
}));

router.delete('/telefonos/:id', asincrono(async (req, res) => {
  const id = idDe(req);
  await telefonoExistente(id);
  await repo.telefonos.eliminar(id);
  res.json({ mensaje: `Teléfono con id ${id} eliminado` });
}));

/* ---------------- Redes sociales ---------------- */

async function redExistente(id) {
  const red = await repo.redes.porId(id);
  if (!red) throw http.noEncontrado(`No existe una red social con id ${id}`);
  return red;
}

async function validarNombreRed(nombre, excluirId = 0) {
  if (await repo.redes.nombreRepetido(nombre, excluirId)) throw http.conflicto(`Ya existe una red social llamada '${nombre}'`);
}

router.get('/redes-sociales', asincrono(async (req, res) => res.json(await repo.redes.listar())));

router.get('/redes-sociales/:id', asincrono(async (req, res) => res.json(await redExistente(idDe(req)))));

router.post('/redes-sociales', asincrono(async (req, res) => {
  const red = validarCuerpo(req.body, esquemaRed);
  await validarNombreRed(red.nombre);
  res.status(201).json(await repo.redes.crear(red));
}));

router.put('/redes-sociales/:id', asincrono(async (req, res) => {
  const id = idDe(req);
  const red = { ...(await redExistente(id)), ...validarCuerpo(req.body, esquemaRed, { parcial: true }) };
  await validarNombreRed(red.nombre, id);
  res.json(await repo.redes.actualizar(id, red));
}));

router.delete('/redes-sociales/:id', asincrono(async (req, res) => {
  const id = idDe(req);
  await redExistente(id);
  const total = await repo.redes.totalPerfiles(id);
  if (total > 0) throw http.conflicto(`No se puede eliminar la red social: tiene ${total} perfil(es) asociado(s)`);
  await repo.redes.eliminar(id);
  res.json({ mensaje: `Red social con id ${id} eliminada` });
}));

/* ---------------- Perfiles sociales ---------------- */

async function perfilExistente(redSocialId, usuarioId) {
  const perfil = await repo.perfiles.buscar(redSocialId, usuarioId);
  if (!perfil) throw http.noEncontrado(`No existe un perfil de la persona ${usuarioId} en la red social ${redSocialId}`);
  return perfil;
}

router.get('/perfiles-sociales', asincrono(async (req, res) => res.json(await repo.perfiles.listar())));

router.get('/perfiles-sociales/usuario/:usuarioId', asincrono(async (req, res) => {
  const persona = await personaActiva(idDe(req, 'usuarioId'));
  res.json(await repo.perfiles.dePersona(persona.id));
}));

router.get('/perfiles-sociales/:redSocialId/:usuarioId', asincrono(async (req, res) => {
  const { redSocialId, usuarioId } = validarIds(req.params, ['redSocialId', 'usuarioId']);
  res.json(await perfilExistente(redSocialId, usuarioId));
}));

router.post('/perfiles-sociales', asincrono(async (req, res) => {
  const perfil = validarCuerpo(req.body, {
    redSocialId: (v) => reglas.id(v, 'redSocialId'),
    usuarioId: (v) => reglas.id(v, 'usuarioId'),
    urlPerfil: (v) => reglas.url(v, 'urlPerfil'),
  });
  await exigirPersonaReferenciada(perfil.usuarioId);
  if (!(await repo.redes.porId(perfil.redSocialId))) {
    throw new ErrorHttp(400, `La red social con id ${perfil.redSocialId} no existe`, [
      { campo: 'redSocialId', mensaje: 'no corresponde a una red social registrada' },
    ]);
  }
  if (await repo.perfiles.existe(perfil.redSocialId, perfil.usuarioId)) {
    throw http.conflicto('La persona ya tiene un perfil en esa red social');
  }
  res.status(201).json(await repo.perfiles.crear(perfil));
}));

router.put('/perfiles-sociales/:redSocialId/:usuarioId', asincrono(async (req, res) => {
  const { redSocialId, usuarioId } = validarIds(req.params, ['redSocialId', 'usuarioId']);
  await perfilExistente(redSocialId, usuarioId);
  const { urlPerfil } = validarCuerpo(req.body, { urlPerfil: (v) => reglas.url(v, 'urlPerfil') }, { parcial: true });
  res.json(await repo.perfiles.actualizar(redSocialId, usuarioId, urlPerfil));
}));

router.delete('/perfiles-sociales/:redSocialId/:usuarioId', asincrono(async (req, res) => {
  const { redSocialId, usuarioId } = validarIds(req.params, ['redSocialId', 'usuarioId']);
  await perfilExistente(redSocialId, usuarioId);
  await repo.perfiles.eliminar(redSocialId, usuarioId);
  res.json({ mensaje: `Perfil de la persona ${usuarioId} en la red social ${redSocialId} eliminado` });
}));

module.exports = router;
