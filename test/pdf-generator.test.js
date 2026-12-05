const test = require('node:test');
const assert = require('node:assert/strict');
const { generatePdf } = require('../src/services/pdf-generator');

test('creates a downloadable PDF when there are no active people', async () => {
  const pdf = await generatePdf({ people: [], email: 'aprendiz@example.com' });
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  assert.ok(pdf.length > 1000);
});

test('creates a PDF with Spanish personal, telephone, and social profile data', async () => {
  const pdf = await generatePdf({
    email: 'aprendiz@example.com',
    people: [{
      nombres: 'María José',
      apellidos: 'Muñoz Peña',
      fechaNacimiento: '1998-04-15',
      edad: 28,
      ciudad: 'Bogotá',
      telefonos: [{ numero: '+573001234567', tipo: 'Celular', activo: true }],
      perfilesSociales: [{ redSocial: 'LinkedIn', urlPerfil: 'https://example.com/maria' }]
    }]
  });
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  assert.ok(pdf.length > 1000);
});
