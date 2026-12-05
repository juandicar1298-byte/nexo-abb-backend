'use strict';

const config = require('./config');
const db = require('./datos');
const cripto = require('./cripto');
const { enviarCodigo } = require('./correo');
const { ErrorHttp, http } = require('./errores');

/** Lo que la API muestra de una cuenta: nunca el hash. */
function vistaCuenta(c, proveedores = []) {
  return {
    id: c.id,
    correo: c.correo,
    nombre: c.nombre,
    verificada: Boolean(c.verificada),
    metodosIngreso: [...(c.password_hash ? ['correo'] : []), ...proveedores],
    creadoEn: c.creado_en ?? null,
  };
}

async function sesion(cuenta) {
  return {
    token: cripto.firmarJwt(cuenta),
    tipo: 'Bearer',
    expiraEn: config.jwt.expiraEn,
    cuenta: vistaCuenta(cuenta, await db.identidades.proveedores(cuenta.id)),
  };
}

const errorCodigo = (mensaje) => new ErrorHttp(400, mensaje, [{ campo: 'codigo', mensaje }]);

/** Genera un código nuevo (anula los anteriores), lo guarda como huella y lo envía. */
async function nuevoCodigo(cuenta) {
  const { minutos } = config.verificacion;
  const codigo = cripto.codigoSeisDigitos();
  const expiraEn = new Date(Date.now() + minutos * 60_000);
  await db.sql.begin(async (tx) => {
    await db.codigos.anularPendientes(cuenta.id, tx);
    await db.codigos.crear({ cuentaId: cuenta.id, huella: cripto.huella(codigo), expiraEn }, tx);
  });
  await enviarCodigo({ correo: cuenta.correo, nombre: cuenta.nombre, codigo, minutos });
  return expiraEn;
}

async function registrar({ correo, password, nombre }) {
  if (await db.cuentas.porCorreo(correo)) throw http.conflicto('Ya existe una cuenta registrada con ese correo');
  let cuenta;
  try {
    cuenta = await db.cuentas.crear({ correo, nombre, passwordHash: await cripto.hashPassword(password) });
  } catch (error) {
    if (error.code === '23505') throw http.conflicto('Ya existe una cuenta registrada con ese correo');
    throw error;
  }

  let correoEnviado = true;
  try {
    await nuevoCodigo(cuenta);
  } catch (error) {
    if (!(error instanceof ErrorHttp)) console.error('[registro] no se pudo crear el código', error);
    correoEnviado = false;
  }
  return {
    mensaje: correoEnviado
      ? 'Cuenta creada. Enviamos un código de verificación a tu correo'
      : 'Cuenta creada, pero no se pudo enviar el correo de verificación. Solicita el reenvío en POST /api/auth/reenviar-verificacion',
    correoEnviado,
    cuenta: vistaCuenta(cuenta),
  };
}

async function verificar({ correo, codigo }) {
  const maximo = config.verificacion.intentos;
  const cuenta = await db.cuentas.porCorreo(correo);
  if (!cuenta) throw errorCodigo('El código de verificación no es válido');
  if (cuenta.verificada) throw errorCodigo('La cuenta ya fue verificada; el código ya no es válido');

  const pendiente = await db.codigos.ultimoPendiente(cuenta.id);
  if (!pendiente) throw errorCodigo('No hay un código pendiente para esta cuenta. Solicita uno nuevo');
  if (pendiente.expirado) throw errorCodigo('El código ha expirado. Solicita uno nuevo');

  const intentos = await db.codigos.sumarIntento(pendiente.id, maximo);
  if (intentos === null) throw errorCodigo(`Se superó el máximo de ${maximo} intentos. Solicita un nuevo código`);

  if (!cripto.mismasHuellas(cripto.huella(codigo), pendiente.codigo_hash)) {
    const quedan = maximo - intentos;
    throw errorCodigo(quedan > 0
      ? `Código incorrecto. Te quedan ${quedan} intento(s)`
      : 'Código incorrecto. Se agotaron los intentos; solicita un nuevo código');
  }

  await db.sql.begin(async (tx) => {
    if (!(await db.codigos.usar(pendiente.id, tx))) throw errorCodigo('El código ya fue utilizado');
    await db.cuentas.verificar(cuenta.id, tx);
  });
  return { mensaje: 'Cuenta verificada correctamente. Ya puedes iniciar sesión' };
}

const AVISO_REENVIO = 'Si la cuenta existe y está pendiente de verificación, se envió un nuevo código al correo';

async function reenviar({ correo }) {
  const cuenta = await db.cuentas.porCorreo(correo);
  if (!cuenta) return { mensaje: AVISO_REENVIO };
  if (cuenta.verificada) return { mensaje: 'La cuenta ya está verificada; puedes iniciar sesión' };
  const expiraEn = await nuevoCodigo(cuenta);
  return { mensaje: AVISO_REENVIO, expiraEn };
}

async function login({ correo, password }) {
  const cuenta = await db.cuentas.porCorreo(correo);
  const valida = await cripto.compararPassword(password, cuenta?.password_hash);
  if (!cuenta || !valida) throw http.noAutorizado('Correo o contraseña incorrectos');
  if (!cuenta.verificada) throw http.prohibido('La cuenta aún no ha sido verificada. Revisa tu correo o solicita un nuevo código');
  return sesion(cuenta);
}

async function perfil(id) {
  const cuenta = await db.cuentas.porId(id);
  if (!cuenta) throw http.noEncontrado('La cuenta no existe');
  return vistaCuenta(cuenta, await db.identidades.proveedores(id));
}

/** Código de un solo uso que la app cambia por el JWT después de Google/Facebook. */
async function codigoParaApp(cuentaId) {
  const codigo = cripto.aleatorio(32);
  const expiraEn = new Date(Date.now() + config.oauth.minutosCodigo * 60_000);
  await db.intercambios.crear({ cuentaId, huella: cripto.huella(codigo), expiraEn });
  return codigo;
}

async function canjear({ codigo }) {
  const cuentaId = await db.intercambios.consumir(cripto.huella(codigo));
  const cuenta = cuentaId ? await db.cuentas.porId(cuentaId) : null;
  if (!cuenta) throw http.noAutorizado('El código no es válido, ya fue usado o expiró');
  return sesion(cuenta);
}

module.exports = { registrar, verificar, reenviar, login, perfil, codigoParaApp, canjear };
