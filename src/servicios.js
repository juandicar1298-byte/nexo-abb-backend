'use strict';

const emailjs = require('@emailjs/nodejs');
const config = require('./config');
const repo = require('./repositorio');
const seg = require('./seguridad');
const { http, ErrorHttp } = require('./errores');

/** Representación pública de una cuenta: sin hash ni secretos. */
function cuentaPublica(fila, proveedores = []) {
  return {
    id: fila.id,
    correo: fila.correo,
    nombre: fila.nombre,
    verificada: Boolean(fila.verificada),
    metodosIngreso: [...(fila.password_hash ? ['correo'] : []), ...proveedores],
    creadoEn: fila.creado_en ?? null,
  };
}

async function emitirSesion(fila) {
  const proveedores = await repo.identidades.proveedores(fila.id);
  return {
    token: seg.firmarToken({ id: fila.id, correo: fila.correo }),
    tipo: 'Bearer',
    expiraEn: config.jwt.expiraEn,
    cuenta: cuentaPublica(fila, proveedores),
  };
}

/* ---------------- Correo de verificación (EmailJS) ---------------- */

async function enviarCorreo({ correo, nombre, codigo, minutos }) {
  const { serviceId, templateId, publicKey, privateKey } = config.emailjs;
  if (!serviceId || !templateId || !publicKey || !privateKey) {
    throw http.noDisponible('El envío de correos no está configurado en el servidor');
  }
  try {
    await emailjs.send(
      serviceId,
      templateId,
      { to_email: correo, to_name: nombre, codigo, minutos: String(minutos), app_nombre: 'Gestión de Personal' },
      { publicKey, privateKey }
    );
  } catch (error) {
    console.error('[emailjs] no se pudo enviar el correo', error?.status, error?.text || error?.message);
    throw http.externo('No se pudo enviar el correo de verificación. Solicita el reenvío en unos minutos');
  }
}

/** Crea un código de 6 dígitos (invalida el anterior) y lo envía por correo. */
async function generarYEnviarCodigo(cuenta) {
  const { minutos } = config.verificacion;
  const codigo = seg.codigoNumerico(6);
  const expiraEn = new Date(Date.now() + minutos * 60_000);
  await repo.sql.begin(async (tx) => {
    await repo.codigosVerificacion.invalidarPendientes(cuenta.id, tx);
    await repo.codigosVerificacion.crear({ cuentaId: cuenta.id, codigoHash: seg.hmac(codigo), expiraEn }, tx);
  });
  await enviarCorreo({ correo: cuenta.correo, nombre: cuenta.nombre, codigo, minutos });
  return expiraEn;
}

/* ---------------- Casos de uso ---------------- */

async function registrar({ correo, password, nombre }) {
  if (await repo.cuentas.porCorreo(correo)) throw http.conflicto('Ya existe una cuenta registrada con ese correo');
  const cuenta = await repo.cuentas.crear({ correo, nombre, passwordHash: await seg.hashPassword(password) });

  let correoEnviado = true;
  try {
    await generarYEnviarCodigo(cuenta);
  } catch (error) {
    if (!(error instanceof ErrorHttp)) console.error('[registro] fallo al generar el código', error);
    correoEnviado = false;
  }
  return {
    mensaje: correoEnviado
      ? 'Cuenta creada. Enviamos un código de verificación a tu correo'
      : 'Cuenta creada, pero no se pudo enviar el correo de verificación. Solicita el reenvío en POST /api/auth/reenviar-verificacion',
    correoEnviado,
    cuenta: cuentaPublica(cuenta),
  };
}

function errorCodigo(mensaje) {
  return new ErrorHttp(400, mensaje, [{ campo: 'codigo', mensaje }]);
}

async function verificar({ correo, codigo }) {
  const { intentosMaximos } = config.verificacion;
  const cuenta = await repo.cuentas.porCorreo(correo);
  if (!cuenta) throw errorCodigo('El código de verificación no es válido');
  if (cuenta.verificada) throw errorCodigo('La cuenta ya fue verificada; el código ya no es válido');

  const pendiente = await repo.codigosVerificacion.pendiente(cuenta.id);
  if (!pendiente) throw errorCodigo('No hay un código pendiente para esta cuenta. Solicita uno nuevo');
  if (pendiente.expirado) throw errorCodigo('El código ha expirado. Solicita uno nuevo');

  const intentos = await repo.codigosVerificacion.sumarIntento(pendiente.id, intentosMaximos);
  if (intentos === null) throw errorCodigo(`Se superó el máximo de ${intentosMaximos} intentos. Solicita un nuevo código`);

  if (!seg.hashesIguales(seg.hmac(codigo), pendiente.codigo_hash)) {
    const restantes = intentosMaximos - intentos;
    throw errorCodigo(restantes > 0
      ? `Código incorrecto. Te quedan ${restantes} intento(s)`
      : 'Código incorrecto. Se agotaron los intentos; solicita un nuevo código');
  }

  await repo.sql.begin(async (tx) => {
    if (!(await repo.codigosVerificacion.marcarUsado(pendiente.id, tx))) throw errorCodigo('El código ya fue utilizado');
    await repo.cuentas.marcarVerificada(cuenta.id, tx);
  });
  return { mensaje: 'Cuenta verificada correctamente. Ya puedes iniciar sesión' };
}

const MENSAJE_REENVIO = 'Si la cuenta existe y está pendiente de verificación, se envió un nuevo código al correo';

async function reenviarVerificacion(correo) {
  const cuenta = await repo.cuentas.porCorreo(correo);
  if (!cuenta) return { mensaje: MENSAJE_REENVIO };
  if (cuenta.verificada) return { mensaje: 'La cuenta ya está verificada; puedes iniciar sesión' };
  const expiraEn = await generarYEnviarCodigo(cuenta);
  return { mensaje: MENSAJE_REENVIO, expiraEn };
}

async function login({ correo, password }) {
  const cuenta = await repo.cuentas.porCorreo(correo);
  const coincide = await seg.verificarPassword(password, cuenta?.password_hash);
  if (!cuenta || !cuenta.password_hash || !coincide) throw http.noAutorizado('Correo o contraseña incorrectos');
  if (!cuenta.verificada) {
    throw http.prohibido('La cuenta aún no ha sido verificada. Revisa tu correo o solicita un nuevo código');
  }
  return emitirSesion(cuenta);
}

async function perfil(cuentaId) {
  const cuenta = await repo.cuentas.porId(cuentaId);
  if (!cuenta) throw http.noEncontrado('La cuenta no existe');
  return cuentaPublica(cuenta, await repo.identidades.proveedores(cuenta.id));
}

/* ---------------- Código de un solo uso de OAuth ---------------- */

async function crearCodigoIntercambio(cuentaId) {
  const codigo = seg.tokenAleatorio(32);
  const expiraEn = new Date(Date.now() + config.oauth.minutosCodigo * 60_000);
  await repo.codigosIntercambio.crear({ cuentaId, codigoHash: seg.hmac(codigo), expiraEn });
  return codigo;
}

async function canjearCodigo(codigo) {
  const cuentaId = await repo.codigosIntercambio.consumir(seg.hmac(codigo));
  const cuenta = cuentaId ? await repo.cuentas.porId(cuentaId) : null;
  if (!cuenta) throw http.noAutorizado('El código no es válido, ya fue usado o expiró');
  return emitirSesion(cuenta);
}

module.exports = {
  registrar, verificar, reenviarVerificacion, login, perfil, crearCodigoIntercambio, canjearCodigo,
};
