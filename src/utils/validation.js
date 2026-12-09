const { HttpError } = require('../errors');

function fail(field, rule) {
  throw new HttpError(400, 'Datos inválidos', [`${field}: ${rule}`]);
}
function text(value, field, max = 120) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    fail(field, `obligatorio, máximo ${max} caracteres`);
  }
  return value.trim();
}
function id(value, field = 'id') {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) fail(field, 'debe ser un entero positivo');
  return parsed;
}
function date(value, field = 'fechaNacimiento') {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) fail(field, 'debe ser una fecha real');
    const year = String(value.getFullYear()).padStart(4, '0');
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    value = `${year}-${month}-${day}`;
  }
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) fail(field, 'use el formato AAAA-MM-DD');
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) fail(field, 'debe ser una fecha real');
  if (parsed > new Date(new Date().toISOString().slice(0, 10))) fail(field, 'no puede ser futura');
  return value;
}
function phone(value) {
  if (typeof value !== 'string' || !/^\+?\d{7,15}$/.test(value.trim())) {
    fail('numero', 'debe tener entre 7 y 15 dígitos, con + inicial opcional');
  }
  return value.trim();
}
function phoneType(value) {
  const allowed = ['Celular', 'Fijo', 'Trabajo', 'Otro'];
  if (!allowed.includes(value)) fail('tipo', `debe ser uno de: ${allowed.join(', ')}`);
  return value;
}
function webUrl(value, field = 'url') {
  if (typeof value !== 'string' || value.trim().length > 2048 ||
      !/^https?:\/\/\S+$/i.test(value.trim())) {
    fail(field, 'debe comenzar por http:// o https:// y no superar 2048 caracteres');
  }
  try { new URL(value.trim()); } catch { fail(field, 'debe ser una dirección web válida'); }
  return value.trim();
}
function age(dateString) {
  const birth = new Date(`${dateString}T00:00:00.000Z`);
  const today = new Date();
  let years = today.getUTCFullYear() - birth.getUTCFullYear();
  if (today.getUTCMonth() < birth.getUTCMonth() ||
      (today.getUTCMonth() === birth.getUTCMonth() && today.getUTCDate() < birth.getUTCDate())) years--;
  return years;
}
module.exports = { text, id, date, phone, phoneType, webUrl, age };
