'use strict';

const PDFDocument = require('pdfkit');

const C = { oscuro: '#15171C', texto: '#22252B', gris: '#6E737D', linea: '#E2E4E8', fondo: '#F3F4F6', azul: '#2F5BEA', verde: '#1E8E5A', rojo: '#C2412D' };
const M = 50; // margen

/**
 * Dibuja el PDF del personal con pdfkit: encabezado (título, fecha y hora, cuenta que lo pidió),
 * resumen con el total, una ficha por persona y 'Página X de Y'. Recibe objetos FichaPersona.
 * Devuelve un Buffer; si pdfkit falla, la promesa se rechaza (nunca un PDF a medias).
 */
function crearPdf({ titulo, generado, zona, solicitante, fichas }) {
  return new Promise((resolve, reject) => {
    try {
    const doc = new PDFDocument({ size: 'A4', margin: M, bufferPages: true, info: { Title: titulo, Author: 'srv-reportes' } });
    const trozos = [];
    doc.on('data', (t) => trozos.push(t));
    doc.on('end', () => resolve(Buffer.concat(trozos)));
    doc.on('error', reject);

    const lista = fichas;
    const ancho = doc.page.width - M * 2;
    const espacio = (alto) => {
      if (doc.y + alto > doc.page.height - M - 20) doc.addPage();
    };

    // Encabezado
    doc.rect(0, 0, doc.page.width, 104).fill(C.oscuro);
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(21).text(titulo, M, 34, { width: ancho });
    doc.fillColor('#B9BDC6').font('Helvetica').fontSize(9.5)
      .text(`Generado el ${generado} (${zona})  ·  Solicitado por ${solicitante}`, M, 66, { width: ancho });

    // Resumen
    const cifras = [
      ['Total de personas', lista.length],
      ['Con teléfono activo', lista.filter((p) => p.tieneTelefonoActivo).length],
      ['Perfiles sociales', lista.reduce((n, p) => n + p.perfiles.length, 0)],
    ];
    const caja = (ancho - 24) / 3;
    cifras.forEach(([etiqueta, valor], i) => {
      const x = M + i * (caja + 12);
      doc.roundedRect(x, 124, caja, 60, 8).fill(C.fondo);
      doc.fillColor(C.oscuro).font('Helvetica-Bold').fontSize(22).text(String(valor), x + 14, 134, { width: caja - 28 });
      doc.fillColor(C.gris).font('Helvetica').fontSize(9).text(etiqueta, x + 14, 162, { width: caja - 28 });
    });
    doc.x = M;
    doc.y = 206;

    if (!lista.length) {
      doc.fillColor(C.gris).font('Helvetica').fontSize(12).text('No hay personas registradas.', M, doc.y + 20, { width: ancho, align: 'center' });
    }

    // Fichas
    const sangria = M + 26;
    lista.forEach((p, i) => {
      espacio(90);
      const y = doc.y;
      doc.circle(M + 9, y + 7, 9).fill(C.azul);
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8).text(String(i + 1), M, y + 3.5, { width: 18, align: 'center' });
      doc.fillColor(C.texto).font('Helvetica-Bold').fontSize(13).text(p.nombre, sangria, y, { width: ancho - 26 });
      doc.fillColor(C.gris).font('Helvetica').fontSize(9)
        .text(`Nacimiento: ${p.nacimiento}   ·   Edad: ${p.edad}   ·   Ciudad: ${p.ciudad}`, sangria, doc.y + 2, { width: ancho - 26 });

      doc.moveDown(0.7);
      doc.fillColor(C.oscuro).font('Helvetica-Bold').fontSize(9).text('TELÉFONOS', sangria, doc.y, { characterSpacing: 0.6 });
      doc.moveDown(0.2);
      if (!p.telefonos.length) doc.fillColor(C.gris).font('Helvetica').fontSize(9).text('Sin registros', sangria + 10);
      p.telefonos.forEach((t) => {
        espacio(14);
        doc.font('Helvetica').fontSize(9).fillColor(C.texto)
          .text(`${t.numero}   ${t.tipo}   `, sangria + 10, doc.y, { continued: true })
          .fillColor(t.activo ? C.verde : C.rojo).text(t.activo ? 'Activo' : 'Inactivo');
      });

      doc.moveDown(0.5);
      espacio(28);
      doc.fillColor(C.oscuro).font('Helvetica-Bold').fontSize(9).text('PERFILES SOCIALES', sangria, doc.y, { characterSpacing: 0.6 });
      doc.moveDown(0.2);
      if (!p.perfiles.length) doc.fillColor(C.gris).font('Helvetica').fontSize(9).text('Sin registros', sangria + 10);
      p.perfiles.forEach((s) => {
        espacio(14);
        const enlace = /^https?:\/\//i.test(s.url) ? s.url : null;
        doc.font('Helvetica').fontSize(9).fillColor(C.texto)
          .text(`${s.red}: `, sangria + 10, doc.y, { continued: true, width: ancho - 36 })
          .fillColor(C.azul).text(s.url, { link: enlace, underline: false });
      });

      doc.moveDown(0.9);
      espacio(12);
      doc.moveTo(M, doc.y).lineTo(M + ancho, doc.y).lineWidth(0.6).strokeColor(C.linea).stroke();
      doc.moveDown(0.9);
    });

    // Pie de página: sin margen inferior para que el texto no abra una página vacía
    const { start, count } = doc.bufferedPageRange();
    for (let i = start; i < start + count; i += 1) {
      doc.switchToPage(i);
      doc.page.margins.bottom = 0;
      doc.fillColor(C.gris).font('Helvetica').fontSize(8)
        .text(`Página ${i + 1} de ${count}`, M, doc.page.height - 34, { width: ancho, align: 'right', lineBreak: false });
    }
    doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

module.exports = { crearPdf };
