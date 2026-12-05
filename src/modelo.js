'use strict';

const sql = require('./db');
const { edad } = require('./validar');
const { ErrorHttp, http } = require('./errores');

/* Fila de la base -> JSON de la API */

const persona = (f) => ({
  id: f.id,
  nombre: f.nombre,
  apellido: f.apellido,
  nombreCompleto: `${f.nombre} ${f.apellido}`,
  fechaNacimiento: f.fecha,
  edad: edad(f.fecha),
  ciudad: f.ciudad,
});

const telefono = (f) => ({ id: f.id, numero: f.numero, tipo: f.tipo, activo: Number(f.estado) === 1, usuarioId: f.usuario_id });

const red = (f) => ({ id: f.id, nombre: f.nombre, url: f.url });

const perfil = (f) => ({ redSocialId: f.red_social_id, usuarioId: f.usuario_id, redSocial: f.red ?? null, urlPerfil: f.url_perfil });

/** Persona activa (estado = 1) o null. */
async function buscarPersona(id) {
  const [f] = await sql`
    SELECT id, nombre, apellido, to_char(fecha_nacimiento, 'YYYY-MM-DD') AS fecha, ciudad
    FROM personal_management.usuario WHERE id = ${id} AND estado = 1`;
  return f ? persona(f) : null;
}

/** Para rutas /usuarios/:id: si no existe es 404. */
async function personaO404(id) {
  const p = await buscarPersona(id);
  if (!p) throw http.noEncontrado(`No existe una persona con id ${id}`);
  return p;
}

/** Para un usuarioId que viene en el cuerpo: si no existe es un dato inválido (400). */
async function exigirPersona(usuarioId) {
  if (!(await buscarPersona(usuarioId))) {
    throw new ErrorHttp(400, `La persona con id ${usuarioId} no existe`, [
      { campo: 'usuarioId', mensaje: 'no corresponde a una persona registrada' },
    ]);
  }
}

module.exports = { sql, persona, telefono, red, perfil, buscarPersona, personaO404, exigirPersona };
