require('dotenv').config();
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET es obligatorio y debe tener al menos 32 caracteres');
}
if (!process.env.PERSONAL_SERVICE_URL) throw new Error('Falta la variable PERSONAL_SERVICE_URL');
const personalServiceUrl = new URL(process.env.PERSONAL_SERVICE_URL);
if (personalServiceUrl.protocol !== 'https:' &&
    !['localhost', '127.0.0.1'].includes(personalServiceUrl.hostname)) {
  throw new Error('PERSONAL_SERVICE_URL debe usar HTTPS fuera del entorno local');
}
module.exports = {
  port: Number(process.env.PORT || 3002),
  jwtSecret: process.env.JWT_SECRET,
  personalServiceUrl: personalServiceUrl.toString().replace(/\/$/, ''),
  personalServiceTimeoutMs: Number(process.env.PERSONAL_SERVICE_TIMEOUT_MS || 90000),
  corsOrigins: process.env.CORS_ORIGINS || '*'
};
