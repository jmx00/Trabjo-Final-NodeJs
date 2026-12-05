const PDFDocument = require('pdfkit');

function formatDate(value) {
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00.000Z`);
  return new Intl.DateTimeFormat('es-CO', { dateStyle: 'long', timeZone: 'UTC' }).format(date);
}

function generatePdf({ people, email }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'LETTER',
      margins: { top: 48, bottom: 58, left: 48, right: 48 },
      bufferPages: true,
      info: { Title: 'Reporte de personal', Author: 'Microservicio de reportes' }
    });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('error', reject);
    doc.on('end', () => resolve(Buffer.concat(chunks)));

    try {
      const generatedAt = new Date();
      doc.font('Helvetica-Bold').fontSize(18).text('Reporte de personal', { align: 'center' });
      doc.moveDown(0.5).font('Helvetica').fontSize(10)
        .text(`Generado: ${new Intl.DateTimeFormat('es-CO', {
          dateStyle: 'long', timeStyle: 'medium', timeZone: 'America/Bogota'
        }).format(generatedAt)}`)
        .text(`Solicitado por: ${email}`)
        .text(`Total de personas activas: ${people.length}`);
      doc.moveDown();

      if (people.length === 0) {
        doc.font('Helvetica').fontSize(12).text('No hay personas activas registradas.');
      } else {
        people.forEach((person, index) => {
          doc.font('Helvetica-Bold').fontSize(12)
            .text(`${index + 1}. ${person.nombres} ${person.apellidos}`, { continued: false });
          doc.font('Helvetica').fontSize(10)
            .text(`Fecha de nacimiento: ${formatDate(person.fechaNacimiento)}`)
            .text(`Edad: ${person.edad} años`)
            .text(`Ciudad: ${person.ciudad}`);

          const phones = Array.isArray(person.telefonos) ? person.telefonos : [];
          doc.moveDown(0.25).font('Helvetica-Bold').text('Teléfonos:');
          if (phones.length === 0) {
            doc.font('Helvetica').text('Sin registros');
          } else {
            phones.forEach((phone) => {
              doc.font('Helvetica').text(
                `• ${phone.numero} | ${phone.tipo} | ${phone.activo ? 'Activo' : 'Inactivo'}`
              );
            });
          }

          const profiles = Array.isArray(person.perfilesSociales) ? person.perfilesSociales : [];
          doc.moveDown(0.25).font('Helvetica-Bold').text('Perfiles sociales:');
          if (profiles.length === 0) {
            doc.font('Helvetica').text('Sin registros');
          } else {
            profiles.forEach((profile) => {
              doc.font('Helvetica').text(`${profile.redSocial}: ${profile.urlPerfil}`, {
                width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
                lineBreak: true
              });
            });
          }
          if (index < people.length - 1) {
            doc.moveDown(0.65);
            if (doc.y <= doc.page.height - doc.page.margins.bottom - 20) {
              doc.moveTo(doc.page.margins.left, doc.y)
                .lineTo(doc.page.width - doc.page.margins.right, doc.y)
                .strokeColor('#cccccc').stroke();
              doc.moveDown(0.65);
            } else {
              doc.addPage();
            }
          }
        });
      }

      const range = doc.bufferedPageRange();
      for (let page = range.start; page < range.start + range.count; page++) {
        doc.switchToPage(page);
        doc.font('Helvetica').fontSize(9).fillColor('#555555')
          .text(`Página ${page + 1} de ${range.count}`, 48, doc.page.height - 38, {
            width: doc.page.width - 96,
            align: 'center',
            lineBreak: false
          });
      }
      doc.end();
    } catch (error) {
      doc.destroy(error);
      reject(error);
    }
  });
}

module.exports = { generatePdf };
