const test = require('node:test');
const assert = require('node:assert/strict');
const { types } = require('pg');
const validation = require('../src/utils/validation');
const Person = require('../src/models/person');
const Phone = require('../src/models/phone');
const SocialProfile = require('../src/models/social-profile');

test('accepts supported phone formats and rejects invalid digit counts', () => {
  assert.equal(validation.phone('+573001234567'), '+573001234567');
  assert.equal(validation.phone('3001234'), '3001234');
  assert.throws(() => validation.phone('123456'), /Datos inválidos/);
  assert.throws(() => validation.phone('300-123-4567'), /Datos inválidos/);
});

test('accepts real non-future dates and rejects impossible or future dates', () => {
  assert.equal(validation.date('2000-02-29'), '2000-02-29');
  assert.throws(() => validation.date('2001-02-29'), /Datos inválidos/);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  assert.throws(() => validation.date(tomorrow), /Datos inválidos/);
});

test('normalizes PostgreSQL Date values without changing their calendar date', () => {
  const postgresDate = types.getTypeParser(1082, 'text')('2000-02-29');
  assert.equal(validation.date(postgresDate), '2000-02-29');
  assert.throws(() => validation.date(new Date(Number.NaN)), /Datos inválidos/);
});

test('calculates age before or after the birthday in the current year', () => {
  const today = new Date();
  const year = today.getUTCFullYear() - 20;
  const birthdayTomorrow = new Date(Date.UTC(year, today.getUTCMonth(), today.getUTCDate() + 1));
  const birthdayYesterday = new Date(Date.UTC(year, today.getUTCMonth(), today.getUTCDate() - 1));
  assert.equal(validation.age(birthdayTomorrow.toISOString().slice(0, 10)), 19);
  assert.equal(validation.age(birthdayYesterday.toISOString().slice(0, 10)), 20);
});

test('requires a valid web scheme for profile URLs', () => {
  assert.equal(validation.webUrl('https://example.com/persona'), 'https://example.com/persona');
  assert.throws(() => validation.webUrl('ftp://example.com'), /Datos inválidos/);
});

test('domain models keep data behind validating accessors', () => {
  const person = new Person({
    id: 1,
    nombres: 'Ana',
    apellidos: 'Pérez',
    fecha_nacimiento: '1995-05-15',
    ciudad: 'Bogotá'
  });
  assert.throws(() => { person.ciudad = ''; }, /Datos inválidos/);
  const phone = new Phone({ usuarioId: 1, numero: '3001234567', tipo: 'Celular', activo: true });
  assert.throws(() => { phone.numero = '123'; }, /Datos inválidos/);
  const profile = new SocialProfile({
    redSocialId: 1,
    usuarioId: 1,
    urlPerfil: 'https://example.com'
  });
  assert.throws(() => { profile.urlPerfil = 'ftp://example.com'; }, /Datos inválidos/);
});
