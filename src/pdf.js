'use strict';

const PDFDocument = require('pdfkit');

const COLOR = { tinta: '#111214', texto: '#16181D', suave: '#6B7079', borde: '#E3E5E9', fondo: '#F4F5F7', acento: '#2F5BEA' };
const MARGEN = 48;

const texto = (v, porDefecto = 'Sin dato') => (typeof v === 'string' && v.trim() ? v.trim() : porDefecto);

function fechaCorta(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : 'Sin dato';
}

/** Normaliza lo que llega de srv-gestion para que un dato raro no rompa el PDF. */
function normalizar(p) {
  return {
    nombre: texto(p?.nombreCompleto, '') || [p?.nombre, p?.apellido].filter((x) => texto(x, '')).join(' ') || 'Sin nombre',
    fechaNacimiento: fechaCorta(p?.fechaNacimiento),
    edad: Number.isInteger(p?.edad) ? `${p.edad} años` : 'Sin dato',
    ciudad: texto(p?.ciudad),
    telefonos: (Array.isArray(p?.telefonos) ? p.telefonos : []).map((t) => ({
      numero: texto(t?.numero), tipo: texto(t?.tipo), activo: t?.activo === true,
    })),
    perfiles: (Array.isArray(p?.perfilesSociales) ? p.perfilesSociales : []).map((x) => ({
      red: texto(x?.redSocial), url: texto(x?.urlPerfil),
    })),
  };
}

/**
 * Genera el PDF del personal: encabezado, resumen y una ficha por persona
 * con sus teléfonos y perfiles sociales. Devuelve un Buffer.
 */
function generarPdf({ titulo, generadoEn, zonaHoraria, solicitante, personas }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: MARGEN, bufferPages: true, info: { Title: titulo, Author: 'srv-reportes' } });
    const partes = [];
    doc.on('data', (p) => partes.push(p));
    doc.on('end', () => resolve(Buffer.concat(partes)));
    doc.on('error', reject);

    const lista = personas.map(normalizar);
    const ancho = doc.page.width - MARGEN * 2;
    const limite = () => doc.page.height - MARGEN - 30;
    const asegurar = (alto) => { if (doc.y + alto > limite()) doc.addPage(); };

    // Encabezado
    doc.rect(0, 0, doc.page.width, 110).fill(COLOR.tinta);
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(20).text(titulo, MARGEN, 36, { width: ancho });
    doc.font('Helvetica').fontSize(10).fillColor('#C9CCD2')
      .text(`Generado: ${generadoEn} (${zonaHoraria})   ·   Solicitado por: ${solicitante}`, MARGEN, 66, { width: ancho });

    // Resumen
    const conTelefono = lista.filter((p) => p.telefonos.some((t) => t.activo)).length;
    const totalPerfiles = lista.reduce((n, p) => n + p.perfiles.length, 0);
    const resumen = [['Personas', lista.length], ['Con teléfono activo', conTelefono], ['Perfiles sociales', totalPerfiles]];
    const anchoCaja = (ancho - 20) / 3;
    resumen.forEach(([etiqueta, valor], i) => {
      const x = MARGEN + i * (anchoCaja + 10);
      doc.roundedRect(x, 130, anchoCaja, 58, 10).fill(COLOR.fondo);
      doc.fillColor(COLOR.tinta).font('Helvetica-Bold').fontSize(20).text(String(valor), x + 14, 140, { width: anchoCaja - 28 });
      doc.fillColor(COLOR.suave).font('Helvetica').fontSize(9).text(etiqueta, x + 14, 166, { width: anchoCaja - 28 });
    });
    doc.y = 212;

    if (lista.length === 0) {
      doc.fillColor(COLOR.suave).font('Helvetica').fontSize(12).text('No hay personas registradas.', MARGEN, doc.y, { width: ancho, align: 'center' });
    }

    // Una ficha por persona
    lista.forEach((p, i) => {
      const alto = 70 + Math.max(p.telefonos.length, 1) * 14 + Math.max(p.perfiles.length, 1) * 14;
      asegurar(Math.min(alto, 260));
      const y0 = doc.y;
      doc.fillColor(COLOR.acento).font('Helvetica-Bold').fontSize(9).text(String(i + 1).padStart(2, '0'), MARGEN, y0);
      doc.fillColor(COLOR.texto).font('Helvetica-Bold').fontSize(13).text(p.nombre, MARGEN + 24, y0 - 2, { width: ancho - 24 });
      doc.fillColor(COLOR.suave).font('Helvetica').fontSize(9)
        .text(`Nacimiento: ${p.fechaNacimiento}   ·   Edad: ${p.edad}   ·   Ciudad: ${p.ciudad}`, MARGEN + 24, doc.y + 2, { width: ancho - 24 });

      doc.moveDown(0.6);
      doc.fillColor(COLOR.tinta).font('Helvetica-Bold').fontSize(9).text('Teléfonos', MARGEN + 24);
      doc.font('Helvetica').fontSize(9).fillColor(COLOR.texto);
      if (!p.telefonos.length) doc.fillColor(COLOR.suave).text('Sin teléfonos registrados', MARGEN + 36);
      p.telefonos.forEach((t) => {
        asegurar(14);
        doc.fillColor(COLOR.texto).text(`${t.numero}  ·  ${t.tipo}  ·  ${t.activo ? 'Activo' : 'Inactivo'}`, MARGEN + 36, doc.y, { width: ancho - 36 });
      });

      doc.moveDown(0.4);
      doc.fillColor(COLOR.tinta).font('Helvetica-Bold').fontSize(9).text('Perfiles sociales', MARGEN + 24);
      doc.font('Helvetica').fontSize(9);
      if (!p.perfiles.length) doc.fillColor(COLOR.suave).text('Sin perfiles registrados', MARGEN + 36);
      p.perfiles.forEach((x) => {
        asegurar(14);
        doc.fillColor(COLOR.texto).text(`${x.red}: `, MARGEN + 36, doc.y, { continued: true, width: ancho - 36 })
          .fillColor(COLOR.acento).text(x.url, { link: /^https?:\/\//.test(x.url) ? x.url : undefined, underline: false });
      });

      doc.moveDown(0.8);
      asegurar(10);
      doc.moveTo(MARGEN, doc.y).lineTo(MARGEN + ancho, doc.y).lineWidth(0.6).strokeColor(COLOR.borde).stroke();
      doc.moveDown(0.8);
    });

    // Pie con número de página
    const rango = doc.bufferedPageRange();
    for (let i = rango.start; i < rango.start + rango.count; i += 1) {
      doc.switchToPage(i);
      // Sin margen inferior para que el pie no cree una página nueva
      doc.page.margins.bottom = 0;
      doc.fillColor(COLOR.suave).font('Helvetica').fontSize(8)
        .text(`Página ${i + 1} de ${rango.count}`, MARGEN, doc.page.height - MARGEN, { width: ancho, align: 'right', lineBreak: false });
    }
    doc.end();
  });
}

module.exports = { generarPdf };
