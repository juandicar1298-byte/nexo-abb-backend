'use strict';

const { ErrorHttp, http } = require('../utils/errores');

const vacio = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const reglas = {
  correo(v) {
    if (vacio(v)) throw http.campo('correo', 'es obligatorio');
    if (typeof v !== 'string') throw http.campo('correo', 'debe ser texto');
    const correo = v.trim().toLowerCase();
    if (correo.length > 254 || !CORREO.test(correo)) throw http.campo('correo', 'no es un correo electrónico válido');
    return correo;
  },

  nombre(v) {
    if (vacio(v)) throw http.campo('nombre', 'es obligatorio');
    if (typeof v !== 'string') throw http.campo('nombre', 'debe ser texto');
    const nombre = v.trim().replace(/\s+/g, ' ');
    if (nombre.length < 2) throw http.campo('nombre', 'debe tener al menos 2 caracteres');
    if (nombre.length > 100) throw http.campo('nombre', 'no puede superar 100 caracteres');
    return nombre;
  },

  /** Contraseña de registro: 8 a 72 caracteres, mayúscula, minúscula y número. */
  passwordNueva(v) {
    if (vacio(v)) throw http.campo('password', 'es obligatoria');
    if (typeof v !== 'string') throw http.campo('password', 'debe ser texto');
    const faltan = [];
    if (v.length < 8) faltan.push('al menos 8 caracteres');
    if (!/[A-Z]/.test(v)) faltan.push('una mayúscula');
    if (!/[a-z]/.test(v)) faltan.push('una minúscula');
    if (!/\d/.test(v)) faltan.push('un número');
    if (faltan.length) throw http.campo('password', `debe tener ${faltan.join(', ')}`);
    if (v.length > 72) throw http.campo('password', 'no puede superar 72 caracteres');
    return v;
  },

  /** Contraseña de login: solo se exige que venga. */
  password(v) {
    if (vacio(v)) throw http.campo('password', 'es obligatoria');
    if (typeof v !== 'string' || v.length > 200) throw http.campo('password', 'no es válida');
    return v;
  },

  codigoVerificacion(v) {
    const codigo = typeof v === 'number' ? String(v).padStart(6, '0') : typeof v === 'string' ? v.trim() : '';
    if (!codigo) throw http.campo('codigo', 'es obligatorio');
    if (!/^\d{6}$/.test(codigo)) throw http.campo('codigo', 'debe tener 6 dígitos');
    return codigo;
  },

  /** Código de un solo uso de OAuth (base64url). */
  codigoOAuth(v) {
    const codigo = typeof v === 'string' ? v.trim() : '';
    if (!codigo) throw http.campo('codigo', 'es obligatorio');
    if (!/^[A-Za-z0-9_-]{20,100}$/.test(codigo)) throw http.campo('codigo', 'no tiene un formato válido');
    return codigo;
  },
};

/**
 * Aplica { campo: regla } sobre el cuerpo y junta todos los errores en un solo 400.
 * Devuelve los valores ya limpios.
 */
function validar(cuerpo, esquema) {
  const datos = cuerpo && typeof cuerpo === 'object' && !Array.isArray(cuerpo) ? cuerpo : {};
  const limpio = {};
  const detalles = [];
  for (const [campo, regla] of Object.entries(esquema)) {
    try {
      limpio[campo] = regla(datos[campo]);
    } catch (error) {
      if (error instanceof ErrorHttp && error.estado === 400) detalles.push(...error.detalles);
      else throw error;
    }
  }
  if (detalles.length) {
    throw new ErrorHttp(400, `Datos inválidos en: ${[...new Set(detalles.map((d) => d.campo))].join(', ')}`, detalles);
  }
  return limpio;
}

module.exports = { reglas, validar };
