'use strict';

const entorno = require('../config/entorno');
const logger = require('../utils/logger');
const { ClienteHttp, ConTiempoLimite, ConReintentos, ConMedicionTiempo } = require('./ClienteHttp');
const {
  ErrorNoAutorizado,
  ErrorServicioExterno,
  ErrorServicioNoDisponible,
} = require('../utils/errores');

const ESTADOS_NO_DISPONIBLE = new Set([502, 503, 504]);

/**
 * Cliente del microservicio de gestión de personal. Este servicio NUNCA
 * se conecta a la base de datos: obtiene los datos por HTTPS reenviando
 * el token del usuario.
 */
class GestionCliente {
  constructor({ urlBase = entorno.gestion.url, http } = {}) {
    this.urlBase = urlBase;
    // Composición de decoradores: medición( reintentos( tiempoLímite( fetch ) ) )
    this.http =
      http ||
      new ConMedicionTiempo(
        new ConReintentos(
          new ConTiempoLimite(new ClienteHttp(), entorno.gestion.timeoutMs),
          entorno.gestion.reintentos
        )
      );
  }

  /** Personas activas con teléfonos y perfiles (GET /api/usuarios/completo). */
  async obtenerPersonasCompletas(token) {
    const url = `${this.urlBase}/api/usuarios/completo`;
    let respuesta;
    try {
      respuesta = await this.http.get(url, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
    } catch (error) {
      logger.error('srv-gestion no respondió', error?.message);
      throw new ErrorServicioNoDisponible(
        'El servicio de gestión de personal no responde. Intenta de nuevo en unos minutos'
      );
    }

    if (respuesta.status === 401) {
      throw new ErrorNoAutorizado('El servicio de gestión rechazó el token; inicia sesión de nuevo');
    }
    if (ESTADOS_NO_DISPONIBLE.has(respuesta.status)) {
      throw new ErrorServicioNoDisponible(
        'El servicio de gestión de personal no está disponible. Intenta de nuevo en unos minutos'
      );
    }
    if (!respuesta.ok) {
      throw new ErrorServicioExterno(
        `El servicio de gestión de personal respondió con un error (${respuesta.status})`
      );
    }

    let cuerpo;
    try {
      cuerpo = await respuesta.json();
    } catch (error) {
      logger.error('Respuesta de srv-gestion no es JSON', error?.message);
      throw new ErrorServicioExterno('El servicio de gestión de personal devolvió una respuesta inválida');
    }
    if (!Array.isArray(cuerpo)) {
      throw new ErrorServicioExterno('El servicio de gestión de personal devolvió un formato inesperado');
    }
    return cuerpo;
  }
}

module.exports = GestionCliente;
