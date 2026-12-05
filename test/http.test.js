const test = require('node:test');
const assert = require('node:assert/strict');

process.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:5432/test';
process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-local-tests';
const app = require('../src/app');
const server = app.listen(0);
const baseUrl = `http://127.0.0.1:${server.address().port}`;

test('health endpoint confirms management service is active', async () => {
  const response = await fetch(`${baseUrl}/`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { servicio: 'gestion', estado: 'activo' });
});

test('protected resources return the standard 401 JSON without a token', async () => {
  const response = await fetch(`${baseUrl}/api/usuarios`);
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), {
    error: 'Se requiere un token Bearer válido',
    detalles: []
  });
});

test('malformed JSON produces a client error in the standard format', async () => {
  const response = await fetch(`${baseUrl}/api/usuarios`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer invalid' },
    body: '{'
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'JSON inválido', detalles: [] });
});

test.after(() => new Promise((resolve) => server.close(resolve)));
