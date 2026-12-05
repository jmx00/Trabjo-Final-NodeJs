const test = require('node:test');
const assert = require('node:assert/strict');
const { hashPassword, verifyPassword, hashToken } = require('../src/utils/crypto');
const Account = require('../src/models/account');

test('passwords are salted and only the original password verifies', async () => {
  const firstHash = await hashPassword('Correcta123');
  const secondHash = await hashPassword('Correcta123');
  assert.notEqual(firstHash, secondHash);
  assert.equal(await verifyPassword('Correcta123', firstHash), true);
  assert.equal(await verifyPassword('Incorrecta123', firstHash), false);
  assert.equal(await verifyPassword('Correcta123', null), false);
});

test('one-time token hashes are deterministic without storing the token', () => {
  assert.equal(hashToken('codigo-prueba'), hashToken('codigo-prueba'));
  assert.notEqual(hashToken('codigo-prueba'), 'codigo-prueba');
});

test('account exposes only public fields and validates mutable values', () => {
  const account = new Account({
    id: '7',
    email: 'aprendiz@example.com',
    name: 'Aprendiz',
    verified: false
  });
  assert.deepEqual(account.toJSON(), {
    id: '7',
    correo: 'aprendiz@example.com',
    nombre: 'Aprendiz',
    verificada: false
  });
  assert.equal(account.passwordHash, undefined);
  assert.throws(() => { account.email = 'correo-inválido'; }, /Datos inválidos/);
  assert.throws(() => { account.verified = 'true'; }, /booleana/);
});
