'use strict';

function texto(valor, porDefecto = 'Sin dato') {
  return typeof valor === 'string' && valor.trim() ? valor.trim() : porDefecto;
}

/**
 * Modelo de una persona tal como se imprime en el reporte. Convierte la
 * respuesta JSON de srv-gestion (persona + teléfonos + perfiles) a un
 * objeto inmutable con campos privados y datos ya saneados.
 */
class PersonaReporte {
  #nombreCompleto;
  #fechaNacimiento;
  #edad;
  #ciudad;
  #telefonos;
  #perfiles;

  constructor({ nombreCompleto, fechaNacimiento, edad, ciudad, telefonos, perfiles }) {
    this.#nombreCompleto = nombreCompleto;
    this.#fechaNacimiento = fechaNacimiento;
    this.#edad = edad;
    this.#ciudad = ciudad;
    this.#telefonos = Object.freeze(telefonos);
    this.#perfiles = Object.freeze(perfiles);
  }

  static desdeApi(persona) {
    const nombreCompleto =
      texto(persona?.nombreCompleto, '') ||
      [persona?.nombre, persona?.apellido].filter((p) => typeof p === 'string' && p.trim()).join(' ') ||
      'Sin nombre';
    const telefonos = (Array.isArray(persona?.telefonos) ? persona.telefonos : []).map((t) =>
      Object.freeze({
        numero: texto(t?.numero),
        tipo: texto(t?.tipo),
        activo: t?.activo === true,
      })
    );
    const perfiles = (Array.isArray(persona?.perfilesSociales) ? persona.perfilesSociales : []).map((p) =>
      Object.freeze({
        redSocial: texto(p?.redSocial),
        urlPerfil: texto(p?.urlPerfil),
      })
    );
    return new PersonaReporte({
      nombreCompleto,
      fechaNacimiento: typeof persona?.fechaNacimiento === 'string' ? persona.fechaNacimiento : null,
      edad: Number.isInteger(persona?.edad) ? persona.edad : null,
      ciudad: texto(persona?.ciudad),
      telefonos,
      perfiles,
    });
  }

  get nombreCompleto() {
    return this.#nombreCompleto;
  }

  get fechaNacimiento() {
    return this.#fechaNacimiento;
  }

  get edad() {
    return this.#edad;
  }

  get ciudad() {
    return this.#ciudad;
  }

  get telefonos() {
    return this.#telefonos;
  }

  get perfiles() {
    return this.#perfiles;
  }
}

module.exports = PersonaReporte;
