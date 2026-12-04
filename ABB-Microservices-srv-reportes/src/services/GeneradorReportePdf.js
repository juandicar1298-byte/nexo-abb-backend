'use strict';

// Paquete npm para generar el PDF (instalado con: npm install pdfkit)
const PDFDocument = require('pdfkit');
const { fechaCorta } = require('../utils/fechas');

const COLOR = Object.freeze({
  primario: '#1F3A5F',
  texto: '#1F2328',
  suave: '#5B6470',
  claro: '#FFFFFF',
  fondoTabla: '#EEF2F7',
  linea: '#C9D1DB',
  activo: '#1B7F3B',
  inactivo: '#B42318',
});

const FUENTE = Object.freeze({
  normal: 'Helvetica',
  negrita: 'Helvetica-Bold',
  cursiva: 'Helvetica-Oblique',
});

const MARGENES = Object.freeze({ top: 50, bottom: 60, left: 50, right: 50 });
const SIN_REGISTROS = 'Sin registros';

/**
 * Dibuja un reporte sobre un documento PDFKit. Se crea una instancia por
 * cada PDF; controla los saltos de página para que nada quede cortado ni
 * superpuesto. Las fuentes estándar de PDF (WinAnsi) incluyen tildes y ñ.
 */
class LienzoReporte {
  constructor(doc) {
    this.doc = doc;
    this.x = MARGENES.left;
    this.ancho = doc.page.width - MARGENES.left - MARGENES.right;
  }

  get espacioRestante() {
    return this.doc.page.height - MARGENES.bottom - this.doc.y;
  }

  get altoUtilPagina() {
    return this.doc.page.height - MARGENES.top - MARGENES.bottom;
  }

  alturaTexto(texto, { fuente = FUENTE.normal, tamano = 10, ancho = this.ancho } = {}) {
    this.doc.font(fuente).fontSize(tamano);
    return this.doc.heightOfString(String(texto), { width: ancho });
  }

  nuevaPagina() {
    this.doc.addPage();
    this.doc.x = this.x;
    this.doc.y = MARGENES.top;
  }

  escribir(texto, { fuente = FUENTE.normal, tamano = 10, color = COLOR.texto, ancho = this.ancho, x = this.x, separacion = 0 } = {}) {
    this.doc.font(fuente).fontSize(tamano).fillColor(color).text(String(texto), x, this.doc.y, { width: ancho });
    this.doc.x = this.x;
    this.doc.y += separacion;
  }

  linea(color = COLOR.linea, grosor = 0.75) {
    const y = this.doc.y;
    this.doc.save().moveTo(this.x, y).lineTo(this.x + this.ancho, y).lineWidth(grosor).strokeColor(color).stroke().restore();
  }

  // ---------------------------------------------------------------- portada
  encabezado({ titulo, generadoEn, zonaHoraria, solicitante, totalPersonas }) {
    this.escribir(titulo, { fuente: FUENTE.negrita, tamano: 18, color: COLOR.primario, separacion: 2 });
    this.escribir('Sistema de gestión de personal', { tamano: 10, color: COLOR.suave, separacion: 10 });
    this.linea(COLOR.primario, 1.5);
    this.doc.y += 10;

    const datos = [
      ['Fecha y hora de generación:', `${generadoEn} (${zonaHoraria})`],
      ['Solicitado por:', solicitante],
      ['Total de personas:', String(totalPersonas)],
    ];
    const anchoEtiqueta = 160;
    for (const [etiqueta, valor] of datos) {
      const y = this.doc.y;
      const alto = Math.max(
        this.alturaTexto(etiqueta, { fuente: FUENTE.negrita, ancho: anchoEtiqueta }),
        this.alturaTexto(valor, { ancho: this.ancho - anchoEtiqueta })
      );
      this.doc.font(FUENTE.negrita).fontSize(10).fillColor(COLOR.texto).text(etiqueta, this.x, y, { width: anchoEtiqueta });
      this.doc.font(FUENTE.normal).fontSize(10).fillColor(COLOR.texto)
        .text(valor, this.x + anchoEtiqueta, y, { width: this.ancho - anchoEtiqueta });
      this.doc.x = this.x;
      this.doc.y = y + alto + 4;
    }
    this.doc.y += 6;
    this.linea();
    this.doc.y += 14;
  }

  sinPersonas() {
    this.escribir('No hay personas registradas en el sistema.', {
      fuente: FUENTE.cursiva,
      tamano: 12,
      color: COLOR.suave,
    });
  }

  // ---------------------------------------------------------------- tablas
  altoFila(celdas, anchos, fuente) {
    return Math.max(...celdas.map((t, i) => this.alturaTexto(t, { fuente, tamano: 9, ancho: anchos[i] - 12 }))) + 8;
  }

  fila(celdas, anchos, { fuente = FUENTE.normal, fondo = null, colores = [] } = {}) {
    const alto = this.altoFila(celdas, anchos, fuente);
    const y = this.doc.y;
    if (fondo) this.doc.save().rect(this.x, y, this.ancho, alto).fill(fondo).restore();
    this.doc.save().moveTo(this.x, y + alto).lineTo(this.x + this.ancho, y + alto)
      .lineWidth(0.5).strokeColor(COLOR.linea).stroke().restore();
    let x = this.x;
    celdas.forEach((texto, i) => {
      this.doc.font(fuente).fontSize(9).fillColor(colores[i] || COLOR.texto)
        .text(String(texto), x + 6, y + 4, { width: anchos[i] - 12 });
      x += anchos[i];
    });
    this.doc.x = this.x;
    this.doc.y = y + alto;
  }

  continuacion(nombrePersona) {
    this.escribir(`${nombrePersona} (continuación)`, {
      fuente: FUENTE.cursiva,
      tamano: 9,
      color: COLOR.suave,
      separacion: 4,
    });
  }

  subtitulo(texto) {
    this.escribir(texto, { fuente: FUENTE.negrita, tamano: 10, color: COLOR.primario, separacion: 3 });
  }

  /** Alto total que ocuparía una tabla (para decidir saltos de página). */
  altoTabla({ titulo, columnas, filas }) {
    const anchos = columnas.map((c) => c.proporcion * this.ancho);
    const altoSubtitulo = this.alturaTexto(titulo, { fuente: FUENTE.negrita }) + 3;
    if (filas.length === 0) {
      return altoSubtitulo + this.alturaTexto(SIN_REGISTROS, { fuente: FUENTE.cursiva, tamano: 9 }) + 6;
    }
    const cabecera = this.altoFila(columnas.map((c) => c.titulo), anchos, FUENTE.negrita);
    return altoSubtitulo + cabecera + filas.reduce((suma, f) => suma + this.altoFila(f.celdas, anchos), 0) + 8;
  }

  /** Tabla con cabecera que se repite si salta de página. */
  tabla({ titulo, columnas, filas, nombrePersona }) {
    const anchos = columnas.map((c) => c.proporcion * this.ancho);
    const titulos = columnas.map((c) => c.titulo);
    const altoSubtitulo = this.alturaTexto(titulo, { fuente: FUENTE.negrita }) + 3;

    if (filas.length === 0) {
      const altoVacio = altoSubtitulo + this.alturaTexto(SIN_REGISTROS, { fuente: FUENTE.cursiva, tamano: 9 }) + 6;
      if (altoVacio > this.espacioRestante) {
        this.nuevaPagina();
        this.continuacion(nombrePersona);
      }
      this.subtitulo(titulo);
      this.escribir(SIN_REGISTROS, { fuente: FUENTE.cursiva, tamano: 9, color: COLOR.suave, x: this.x + 6, ancho: this.ancho - 6, separacion: 6 });
      return;
    }

    // El subtítulo, la cabecera y la primera fila deben quedar juntos
    const altoInicio = altoSubtitulo + this.altoFila(titulos, anchos, FUENTE.negrita) + this.altoFila(filas[0].celdas, anchos);
    if (altoInicio > this.espacioRestante) {
      this.nuevaPagina();
      this.continuacion(nombrePersona);
    }
    this.subtitulo(titulo);
    this.fila(titulos, anchos, { fuente: FUENTE.negrita, fondo: COLOR.fondoTabla });

    for (const fila of filas) {
      if (this.altoFila(fila.celdas, anchos) > this.espacioRestante) {
        this.nuevaPagina();
        this.continuacion(nombrePersona);
        this.fila(titulos, anchos, { fuente: FUENTE.negrita, fondo: COLOR.fondoTabla });
      }
      this.fila(fila.celdas, anchos, { colores: fila.colores });
    }
    this.doc.y += 8;
  }

  // ---------------------------------------------------------------- persona
  barraNombre(texto) {
    const alto = this.alturaTexto(texto, { fuente: FUENTE.negrita, tamano: 11, ancho: this.ancho - 16 }) + 10;
    return {
      alto,
      dibujar: () => {
        const y = this.doc.y;
        this.doc.save().rect(this.x, y, this.ancho, alto).fill(COLOR.primario).restore();
        this.doc.font(FUENTE.negrita).fontSize(11).fillColor(COLOR.claro)
          .text(texto, this.x + 8, y + 5, { width: this.ancho - 16 });
        this.doc.x = this.x;
        this.doc.y = y + alto + 6;
      },
    };
  }

  datosBasicos(persona) {
    const columnas = [
      ['Fecha de nacimiento', fechaCorta(persona.fechaNacimiento)],
      ['Edad', persona.edad === null ? 'Sin dato' : `${persona.edad} años`],
      ['Ciudad', persona.ciudad],
    ];
    const anchoColumna = this.ancho / columnas.length;
    const alto = Math.max(
      ...columnas.map(([, valor]) => this.alturaTexto(valor, { ancho: anchoColumna - 8 }))
    ) + 14;
    return {
      alto,
      dibujar: () => {
        const y = this.doc.y;
        columnas.forEach(([etiqueta, valor], i) => {
          const x = this.x + i * anchoColumna;
          this.doc.font(FUENTE.negrita).fontSize(8).fillColor(COLOR.suave).text(etiqueta.toUpperCase(), x, y, { width: anchoColumna - 8 });
          this.doc.font(FUENTE.normal).fontSize(10).fillColor(COLOR.texto).text(valor, x, y + 11, { width: anchoColumna - 8 });
        });
        this.doc.x = this.x;
        this.doc.y = y + alto + 4;
      },
    };
  }

  persona(persona, numero) {
    const barra = this.barraNombre(`${numero}. ${persona.nombreCompleto}`);
    const datos = this.datosBasicos(persona);

    const telefonos = {
      titulo: 'Teléfonos',
      nombrePersona: persona.nombreCompleto,
      columnas: [
        { titulo: 'Número', proporcion: 0.4 },
        { titulo: 'Tipo', proporcion: 0.3 },
        { titulo: 'Estado', proporcion: 0.3 },
      ],
      filas: persona.telefonos.map((t) => ({
        celdas: [t.numero, t.tipo, t.activo ? 'Activo' : 'Inactivo'],
        colores: [null, null, t.activo ? COLOR.activo : COLOR.inactivo],
      })),
    };
    const perfiles = {
      titulo: 'Perfiles sociales',
      nombrePersona: persona.nombreCompleto,
      columnas: [
        { titulo: 'Red social', proporcion: 0.28 },
        { titulo: 'Dirección del perfil', proporcion: 0.72 },
      ],
      filas: persona.perfiles.map((p) => ({ celdas: [p.redSocial, p.urlPerfil] })),
    };

    // Si la ficha completa cabe en una página, no se parte: empieza en una nueva.
    // Si es más larga que una página, al menos el nombre y los datos van juntos.
    const altoEncabezado = barra.alto + 6 + datos.alto + 4;
    const altoTotal = altoEncabezado + this.altoTabla(telefonos) + this.altoTabla(perfiles);
    const cabeCompleta = altoTotal <= this.altoUtilPagina;
    if ((cabeCompleta && altoTotal > this.espacioRestante) || altoEncabezado + 60 > this.espacioRestante) {
      this.nuevaPagina();
    }
    barra.dibujar();
    datos.dibujar();
    this.tabla(telefonos);
    this.tabla(perfiles);

    this.doc.y += 10;
  }

  // ---------------------------------------------------------------- pie
  numerarPaginas(textoPie) {
    const rango = this.doc.bufferedPageRange();
    for (let i = rango.start; i < rango.start + rango.count; i += 1) {
      this.doc.switchToPage(i);
      // Se anula el margen inferior para escribir el pie sin crear páginas nuevas
      const margenInferior = this.doc.page.margins.bottom;
      this.doc.page.margins.bottom = 0;
      const y = this.doc.page.height - 42;
      this.doc.save().moveTo(this.x, y - 6).lineTo(this.x + this.ancho, y - 6)
        .lineWidth(0.5).strokeColor(COLOR.linea).stroke().restore();
      this.doc.font(FUENTE.normal).fontSize(8).fillColor(COLOR.suave);
      this.doc.text(textoPie, this.x, y, { width: this.ancho * 0.7, lineBreak: false });
      this.doc.text(`Página ${i - rango.start + 1} de ${rango.count}`, this.x + this.ancho * 0.7, y, {
        width: this.ancho * 0.3,
        align: 'right',
        lineBreak: false,
      });
      this.doc.page.margins.bottom = margenInferior;
    }
  }
}

/**
 * Genera el PDF completo en memoria y lo devuelve como Buffer. Si algo
 * falla, la promesa se rechaza y nunca se envía un PDF incompleto.
 * No se guardan archivos en el servidor.
 */
class GeneradorReportePdf {
  generar({ titulo, generadoEn, zonaHoraria, solicitante, personas }) {
    return new Promise((resolver, rechazar) => {
      try {
        const doc = new PDFDocument({
          size: 'LETTER',
          margins: MARGENES,
          bufferPages: true,
          info: {
            Title: titulo,
            Author: 'srv-reportes',
            Subject: 'Reporte de personal registrado',
          },
        });
        const partes = [];
        doc.on('data', (parte) => partes.push(parte));
        doc.on('end', () => resolver(Buffer.concat(partes)));
        doc.on('error', rechazar);

        const lienzo = new LienzoReporte(doc);
        lienzo.encabezado({ titulo, generadoEn, zonaHoraria, solicitante, totalPersonas: personas.length });
        if (personas.length === 0) lienzo.sinPersonas();
        personas.forEach((persona, i) => lienzo.persona(persona, i + 1));
        lienzo.numerarPaginas(`${titulo} · ${generadoEn}`);
        doc.end();
      } catch (error) {
        rechazar(error);
      }
    });
  }
}

module.exports = GeneradorReportePdf;
