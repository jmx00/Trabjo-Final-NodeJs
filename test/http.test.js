const test = require('node:test');
const assert = require('node:assert/strict');

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-local-tests';
process.env.PERSONAL_SERVICE_URL = 'https://gestion.example';
const app = require('../src/app');
const server = app.listen(0);
const baseUrl = `http://127.0.0.1:${server.address().port}`;

test('health endpoint confirms reporting service is active', async () => {
  const response = await fetch(`${baseUrl}/`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { servicio: 'reportes', estado: 'activo' });
});

test('protected PDF endpoint returns the standard 401 JSON without a token', async () => {
  const response = await fetch(`${baseUrl}/api/reportes/personas`);
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), {
    error: 'Se requiere un token Bearer válido',
    detalles: []
  });
});

test.after(() => new Promise((resolve) => server.close(resolve)));
