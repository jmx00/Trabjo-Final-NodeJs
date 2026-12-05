const { HttpError } = require('../errors');

function validateEmail(value) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'Datos inválidos', ['correo: formato inválido']);
  }
  return email;
}

function validatePassword(value) {
  if (typeof value !== 'string' || value.length < 8 ||
      !/[a-z]/.test(value) || !/[A-Z]/.test(value) || !/[0-9]/.test(value)) {
    throw new HttpError(400, 'Datos inválidos', [
      'password: mínimo 8 caracteres, una mayúscula, una minúscula y un número'
    ]);
  }
  return value;
}

function requiredText(value, field, max = 120) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    throw new HttpError(400, 'Datos inválidos', [`${field}: obligatorio, máximo ${max} caracteres`]);
  }
  return value.trim();
}

module.exports = { validateEmail, validatePassword, requiredText };
