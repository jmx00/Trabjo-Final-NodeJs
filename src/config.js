require('dotenv').config();

const required = ['DATABASE_URL', 'JWT_SECRET'];
for (const name of required) {
  if (!process.env[name]) throw new Error(`Falta la variable de entorno ${name}`);
}

if (process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET debe tener al menos 32 caracteres');
}

const verificationCodeTtlMinutes = Number(process.env.VERIFICATION_CODE_TTL_MINUTES || 15);
const oauthCodeTtlSeconds = Number(process.env.OAUTH_CODE_TTL_SECONDS || 300);
if (!Number.isFinite(verificationCodeTtlMinutes) || verificationCodeTtlMinutes < 1 ||
    !Number.isFinite(oauthCodeTtlSeconds) || oauthCodeTtlSeconds < 1) {
  throw new Error('Los vencimientos de códigos deben ser números positivos');
}

module.exports = {
  port: Number(process.env.PORT || 3001),
  databaseUrl: process.env.DATABASE_URL,
  databaseSsl: process.env.DATABASE_SSL !== 'false',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  corsOrigins: process.env.CORS_ORIGINS || '*',
  appRedirectUrl: process.env.APP_REDIRECT_URL || 'http://localhost:3001/api/auth/oauth/resultado',
  oauthCodeTtlSeconds: Math.min(300, oauthCodeTtlSeconds),
  verificationCodeTtlMinutes: Math.min(15, verificationCodeTtlMinutes),
  emailJs: {
    serviceId: process.env.EMAILJS_SERVICE_ID,
    templateId: process.env.EMAILJS_TEMPLATE_ID,
    publicKey: process.env.EMAILJS_PUBLIC_KEY,
    privateKey: process.env.EMAILJS_PRIVATE_KEY
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackUrl: process.env.GOOGLE_CALLBACK_URL
  },
  facebook: {
    clientId: process.env.FACEBOOK_CLIENT_ID,
    clientSecret: process.env.FACEBOOK_CLIENT_SECRET,
    callbackUrl: process.env.FACEBOOK_CALLBACK_URL
  }
};
