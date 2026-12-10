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
const oauthReturnOrigins = (process.env.OAUTH_RETURN_ORIGINS ||
  'http://localhost:8081,http://127.0.0.1:8081,http://localhost:8083,http://127.0.0.1:8083')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const oauthAppScheme = process.env.OAUTH_APP_SCHEME || 'backendpersonal';
if (!Number.isFinite(verificationCodeTtlMinutes) || verificationCodeTtlMinutes < 1 ||
    !Number.isFinite(oauthCodeTtlSeconds) || oauthCodeTtlSeconds < 1) {
  throw new Error('Los vencimientos de códigos deben ser números positivos');
}
if (!/^[a-z][a-z0-9+.-]*$/i.test(oauthAppScheme)) {
  throw new Error('OAUTH_APP_SCHEME debe ser un esquema URI válido');
}
for (const origin of oauthReturnOrigins) {
  let parsedOrigin;
  try {
    parsedOrigin = new URL(origin);
  } catch {
    throw new Error('OAUTH_RETURN_ORIGINS debe contener orígenes HTTP(S) válidos');
  }
  if (!['http:', 'https:'].includes(parsedOrigin.protocol) ||
      parsedOrigin.origin !== origin || parsedOrigin.pathname !== '/' ||
      parsedOrigin.search || parsedOrigin.hash) {
    throw new Error('OAUTH_RETURN_ORIGINS debe contener solo orígenes HTTP(S), sin rutas');
  }
}

module.exports = {
  port: Number(process.env.PORT || 3001),
  databaseUrl: process.env.DATABASE_URL,
  databaseSsl: process.env.DATABASE_SSL !== 'false',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  corsOrigins: process.env.CORS_ORIGINS || '*',
  appRedirectUrl: process.env.APP_REDIRECT_URL || 'http://localhost:3001/api/auth/oauth/resultado',
  oauthReturnOrigins,
  oauthAppScheme,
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
