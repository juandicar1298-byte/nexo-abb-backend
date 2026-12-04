'use strict';

const { ErrorValidacion, ErrorConflicto } = require('../utils/errores');

/**
 * Patrón Chain of Responsibility: validaciones de negocio encadenadas que
 * se ejecutan ANTES de una operación de escritura. Cada eslabón revisa una
 * regla y, si se cumple, pasa el contexto al siguiente; si no, corta la
 * cadena lanzando el error HTTP correspondiente (400 o 409).
 *
 * Ejemplo (crear perfil social):
 *   UsuarioActivo -> RedSocialExiste -> PerfilNoDuplicado
 */
class ManejadorValidacion {
  #siguiente = null;

  enlazar(siguiente) {
    this.#siguiente = siguiente;
    return siguiente;
  }

  async manejar(contexto) {
    if (this.#siguiente) return this.#siguiente.manejar(contexto);
    return contexto;
  }
}

/** Construye la cadena en el orden recibido y devuelve el primer eslabón. */
function construirCadena(...manejadores) {
  manejadores.reduce((anterior, actual) => anterior.enlazar(actual));
  return manejadores[0];
}

class ValidarUsuarioActivo extends ManejadorValidacion {
  constructor(usuarioRepositorio) {
    super();
    this.usuarios = usuarioRepositorio;
  }

  async manejar(contexto) {
    if (contexto.usuarioId !== undefined) {
      const usuario = await this.usuarios.buscarActivoPorId(contexto.usuarioId);
      if (!usuario) {
        throw new ErrorValidacion(`La persona con id ${contexto.usuarioId} no existe`, [
          { campo: 'usuarioId', mensaje: 'no corresponde a una persona registrada' },
        ]);
      }
      contexto.usuario = usuario;
    }
    return super.manejar(contexto);
  }
}

class ValidarRedSocialExiste extends ManejadorValidacion {
  constructor(redSocialRepositorio) {
    super();
    this.redes = redSocialRepositorio;
  }

  async manejar(contexto) {
    const red = await this.redes.buscarPorId(contexto.redSocialId);
    if (!red) {
      throw new ErrorValidacion(`La red social con id ${contexto.redSocialId} no existe`, [
        { campo: 'redSocialId', mensaje: 'no corresponde a una red social registrada' },
      ]);
    }
    contexto.redSocial = red;
    return super.manejar(contexto);
  }
}

class ValidarPerfilNoDuplicado extends ManejadorValidacion {
  constructor(perfilRepositorio) {
    super();
    this.perfiles = perfilRepositorio;
  }

  async manejar(contexto) {
    if (await this.perfiles.existe(contexto.redSocialId, contexto.usuarioId)) {
      throw new ErrorConflicto('La persona ya tiene un perfil en esa red social');
    }
    return super.manejar(contexto);
  }
}

class ValidarTelefonoNoDuplicado extends ManejadorValidacion {
  constructor(telefonoRepositorio) {
    super();
    this.telefonos = telefonoRepositorio;
  }

  async manejar(contexto) {
    if (await this.telefonos.existeNumero(contexto.usuarioId, contexto.numero, contexto.excluirId)) {
      throw new ErrorConflicto('La persona ya tiene registrado ese número de teléfono');
    }
    return super.manejar(contexto);
  }
}

class ValidarNombreRedUnico extends ManejadorValidacion {
  constructor(redSocialRepositorio) {
    super();
    this.redes = redSocialRepositorio;
  }

  async manejar(contexto) {
    if (await this.redes.existeNombre(contexto.nombre, contexto.excluirId)) {
      throw new ErrorConflicto(`Ya existe una red social llamada '${contexto.nombre}'`);
    }
    return super.manejar(contexto);
  }
}

class ValidarRedSinPerfiles extends ManejadorValidacion {
  constructor(redSocialRepositorio) {
    super();
    this.redes = redSocialRepositorio;
  }

  async manejar(contexto) {
    const total = await this.redes.contarPerfiles(contexto.redSocialId);
    if (total > 0) {
      throw new ErrorConflicto(
        `No se puede eliminar la red social: tiene ${total} perfil(es) asociado(s)`
      );
    }
    return super.manejar(contexto);
  }
}

module.exports = {
  ManejadorValidacion,
  construirCadena,
  ValidarUsuarioActivo,
  ValidarRedSocialExiste,
  ValidarPerfilNoDuplicado,
  ValidarTelefonoNoDuplicado,
  ValidarNombreRedUnico,
  ValidarRedSinPerfiles,
};
