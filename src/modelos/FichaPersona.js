'use strict';

const { fechaLarga } = require('../utils/fechas');

const texto = (v, porDefecto = 'Sin dato') => (typeof v === 'string' && v.trim() ? v.trim() : porDefecto);

/**
 * Persona lista para el PDF. Normaliza lo que entrega srv-gestion (aunque llegue un dato raro)
 * y lo expone solo de lectura: campos privados con getters, sin setters.
 */
class FichaPersona {
  #nombre;
  #nacimiento;
  #edad;
  #ciudad;
  #telefonos;
  #perfiles;

  constructor(p = {}) {
    const nombre = texto(p.nombreCompleto, '') || [p.nombre, p.apellido].map((x) => texto(x, '')).filter(Boolean).join(' ');
    this.#nombre = nombre || 'Sin nombre';
    this.#nacimiento = fechaLarga(p.fechaNacimiento);
    this.#edad = Number.isInteger(p.edad) ? `${p.edad} años` : 'Sin dato';
    this.#ciudad = texto(p.ciudad);
    this.#telefonos = (Array.isArray(p.telefonos) ? p.telefonos : []).map((t) => Object.freeze({
      numero: texto(String(t?.numero ?? '')), tipo: texto(t?.tipo), activo: t?.activo === true,
    }));
    this.#perfiles = (Array.isArray(p.perfilesSociales) ? p.perfilesSociales : []).map((s) => Object.freeze({
      red: texto(s?.redSocial), url: texto(s?.urlPerfil),
    }));
  }

  get nombre() { return this.#nombre; }
  get nacimiento() { return this.#nacimiento; }
  get edad() { return this.#edad; }
  get ciudad() { return this.#ciudad; }
  get telefonos() { return [...this.#telefonos]; }
  get perfiles() { return [...this.#perfiles]; }
  get tieneTelefonoActivo() { return this.#telefonos.some((t) => t.activo); }
}

module.exports = FichaPersona;
