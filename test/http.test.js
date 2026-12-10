const test = require('node:test');
const assert = require('node:assert/strict');

process.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:5432/test';
process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-local-tests';
process.env.OAUTH_RETURN_ORIGINS = 'https://app.example,http://localhost:8081';
process.env.GOOGLE_CLIENT_ID = 'test-client-id';
process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret';
process.env.GOOGLE_CALLBACK_URL = 'https://auth.example/api/auth/google/callback';
const app = require('../src/app');
const authService = require('../src/services/auth-service');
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

test('OAuth rejects unapproved app origins and native redirect URIs', async () => {
  const originResponse = await fetch(
    `${baseUrl}/api/auth/google?app_origin=https%3A%2F%2Fevil.example`
  );
  assert.equal(originResponse.status, 400);
  assert.match((await originResponse.json()).error, /no está autorizado/);

  const redirectResponse = await fetch(
    `${baseUrl}/api/auth/google?redirect_uri=https%3A%2F%2Fevil.example%2Fcallback`
  );
  assert.equal(redirectResponse.status, 400);
  assert.match((await redirectResponse.json()).error, /no está autorizado/);
});

test('OAuth redirects back to web and native apps using platform-specific parameters', () => {
  const webReturn = new URL(authService.buildOAuthRedirect(
    { appOrigin: 'https://app.example', redirectUri: null },
    'code',
    'one-time-code'
  ));
  assert.equal(webReturn.origin, 'https://app.example');
  assert.equal(webReturn.searchParams.get('oauth_code'), 'one-time-code');

  const nativeReturn = new URL(authService.buildOAuthRedirect(
    { appOrigin: null, redirectUri: 'backendpersonal://oauth' },
    'code',
    'one-time-code'
  ));
  assert.equal(nativeReturn.protocol, 'backendpersonal:');
  assert.equal(nativeReturn.searchParams.get('codigo'), 'one-time-code');
});

test('OAuth result returns the one-time code to an allowlisted opener without displaying it', async () => {
  const code = 'A'.repeat(43);
  const response = await fetch(
    `${baseUrl}/api/auth/oauth/resultado?codigo=${code}&app_origin=https%3A%2F%2Fapp.example`
  );
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.match(html, /postMessage/);
  assert.match(html, /https:\/\/app\.example/);
  assert.match(html, /history\.replaceState/);
  assert.doesNotMatch(html, /Código de un solo uso/);
  assert.doesNotMatch(html, new RegExp(`<code>${code}<\\/code>`));
});

test('OAuth result permits the default Expo web development origin', async () => {
  const response = await fetch(
    `${baseUrl}/api/auth/oauth/resultado?codigo=${'C'.repeat(43)}&app_origin=http%3A%2F%2Flocalhost%3A8081`
  );
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /postMessage/);
  assert.match(html, /http:\/\/localhost:8081/);
});

test('OAuth result does not send the code to an unapproved origin', async () => {
  const code = 'B'.repeat(43);
  const response = await fetch(
    `${baseUrl}/api/auth/oauth/resultado?codigo=${code}&app_origin=https%3A%2F%2Fevil.example`
  );
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.doesNotMatch(html, /postMessage/);
  assert.doesNotMatch(html, new RegExp(code));
  assert.doesNotMatch(html, /Código de un solo uso/);
});

test.after(() => new Promise((resolve) => server.close(resolve)));
