const emailjs = require('@emailjs/nodejs');
const config = require('../config');
const { HttpError } = require('../errors');

async function sendVerification({ email, name, code }) {
  const { serviceId, templateId, publicKey, privateKey } = config.emailJs;
  if (!serviceId || !templateId || !publicKey || !privateKey) {
    throw new HttpError(503, 'El envío de correo no está configurado; solicita el reenvío más tarde');
  }
  try {
    await emailjs.send(serviceId, templateId, {
      to_email: email,
      to_name: name,
      verification_code: code
    }, { publicKey, privateKey });
  } catch (error) {
    console.error('EmailJS no pudo enviar la verificación:', error.message);
    throw new HttpError(502, 'No se pudo enviar el correo; puedes solicitar un reenvío');
  }
}

module.exports = { sendVerification };
