const test = require('node:test');
const assert = require('node:assert/strict');

process.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:5432/test';
process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-local-tests';
const app = require('../src/app');
const server = app.listen(0);
const baseUrl = `http://127.0.0.1:${server.address().port}`;

test('health endpoint confirms authentication service is active', async () => {
  const response = await fetch(`${baseUrl}/`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { servicio: 'autenticacion', estado: 'activo' });
});

test('protected profile returns the standard 401 JSON without a token', async () => {
  const response = await fetch(`${baseUrl}/api/auth/perfil`);
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), {
    error: 'Se requiere un token Bearer válido',
    detalles: []
  });
});

test('registration validates input before touching the database', async () => {
  const response = await fetch(`${baseUrl}/api/auth/registro`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ correo: 'no-es-correo', password: 'no' })
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    error: 'Datos inválidos',
    detalles: ['correo: formato inválido']
  });
});

test.after(() => new Promise((resolve) => server.close(resolve)));
