const { createHmac, timingSafeEqual } = require('node:crypto');
const jwt = require('jsonwebtoken');
const config = require('../config');
const repository = require('../repositories/auth-repository');
const emailService = require('./email-service');
const { getStrategy } = require('./oauth-strategies');
const Account = require('../models/account');
const { HttpError } = require('../errors');
const { validateEmail, validatePassword, requiredText } = require('../utils/validation');
const { hashPassword, verifyPassword, randomToken, hashToken } = require('../utils/crypto');

function accountModel(row) {
  return new Account({
    id: row.id,
    email: row.email,
    name: row.name,
    verified: row.verified
  });
}

function issueJwt(row) {
  const account = accountModel(row);
  const token = jwt.sign(
    { email: account.email },
    config.jwtSecret,
    { algorithm: 'HS256', subject: String(account.id), expiresIn: config.jwtExpiresIn }
  );
  return { token, cuenta: account.toJSON() };
}

async function issueVerification(account) {
  const code = String(require('node:crypto').randomInt(0, 1000000)).padStart(6, '0');
  await repository.saveVerification({
    accountId: account.id,
    tokenHash: hashToken(code),
    expiresAt: new Date(Date.now() + config.verificationCodeTtlMinutes * 60 * 1000)
  });
  await emailService.sendVerification({ email: account.email, name: account.name, code });
}

async function register(body) {
  const email = validateEmail(body.correo);
  const password = validatePassword(body.password);
  const name = requiredText(body.nombre, 'nombre');
  let account;
  try {
    account = await repository.createAccount({
      email,
      passwordHash: await hashPassword(password),
      name
    });
  } catch (error) {
    if (error.code === '23505') throw new HttpError(409, 'El correo ya está registrado');
    throw error;
  }
  await issueVerification(account);
  return { cuenta: accountModel(account).toJSON(), mensaje: 'Cuenta creada; revisa tu correo para verificarla' };
}

async function resendVerification(body) {
  const email = validateEmail(body.correo);
  const account = await repository.findAccountByEmail(email);
  if (!account || account.verified) {
    return { mensaje: 'Si la cuenta existe y no está verificada, recibirás un correo' };
  }
  await issueVerification(account);
  return { mensaje: 'Si la cuenta existe y no está verificada, recibirás un correo' };
}

async function verifyEmail(body) {
  const email = validateEmail(body.correo);
  const code = typeof body.codigo === 'string' ? body.codigo.trim() : '';
  if (!/^\d{6}$/.test(code)) throw new HttpError(400, 'Datos inválidos', ['codigo: debe tener 6 dígitos']);
  const verified = await repository.verifyEmailCode({ email, tokenHash: hashToken(code) });
  if (!verified) throw new HttpError(400, 'Código inválido, vencido, usado o sin intentos disponibles');
  return { mensaje: 'Correo verificado' };
}

async function login(body) {
  const email = validateEmail(body.correo);
  if (typeof body.password !== 'string') throw new HttpError(400, 'Datos inválidos', ['password: obligatorio']);
  const account = await repository.findAccountByEmail(email);
  if (!account || !(await verifyPassword(body.password, account.password_hash))) {
    throw new HttpError(401, 'Correo o contraseña incorrectos');
  }
  if (!account.verified) throw new HttpError(403, 'Debes verificar tu correo antes de iniciar sesión');
  return issueJwt(account);
}

function validateOAuthAppOrigin(value) {
  let parsedOrigin;
  try {
    parsedOrigin = new URL(value);
  } catch {
    throw new HttpError(400, 'El origen de la aplicación no es válido');
  }
  if (!config.oauthReturnOrigins.includes(value) || parsedOrigin.origin !== value) {
    throw new HttpError(400, 'El origen de la aplicación no está autorizado para OAuth');
  }
  return value;
}

function validateNativeRedirectUri(value) {
  let redirectUri;
  try {
    redirectUri = new URL(value);
  } catch {
    throw new HttpError(400, 'El enlace de retorno de la aplicación no es válido');
  }
  if (redirectUri.protocol !== `${config.oauthAppScheme}:` ||
      redirectUri.hostname !== 'oauth' || redirectUri.pathname ||
      redirectUri.search || redirectUri.hash || redirectUri.username ||
      redirectUri.password || redirectUri.port) {
    throw new HttpError(400, 'El enlace de retorno de la aplicación no está autorizado');
  }
  return redirectUri.toString();
}

function createOAuthState({ nonce, appOrigin, redirectUri }) {
  const payload = Buffer.from(JSON.stringify({ nonce, appOrigin, redirectUri })).toString('base64url');
  const signature = createHmac('sha256', config.jwtSecret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function readOAuthState(state) {
  if (typeof state !== 'string') throw new HttpError(400, 'El estado OAuth es inválido o expiró');
  const separator = state.lastIndexOf('.');
  if (separator <= 0) throw new HttpError(400, 'El estado OAuth es inválido o expiró');
  const payload = state.slice(0, separator);
  const signature = state.slice(separator + 1);
  const expected = createHmac('sha256', config.jwtSecret).update(payload).digest();
  const actual = Buffer.from(signature, 'base64url');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    throw new HttpError(400, 'El estado OAuth es inválido o expiró');
  }
  let stateData;
  try {
    stateData = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    throw new HttpError(400, 'El estado OAuth es inválido o expiró');
  }
  if (!stateData || typeof stateData.nonce !== 'string' ||
      !/^[A-Za-z0-9_-]{40,50}$/.test(stateData.nonce)) {
    throw new HttpError(400, 'El estado OAuth es inválido o expiró');
  }
  return {
    nonce: stateData.nonce,
    appOrigin: stateData.appOrigin ? validateOAuthAppOrigin(stateData.appOrigin) : null,
    redirectUri: stateData.redirectUri ? validateNativeRedirectUri(stateData.redirectUri) : null
  };
}

async function beginOAuth(provider, query = {}) {
  const strategy = getStrategy(provider);
  const appOrigin = query.app_origin ? validateOAuthAppOrigin(query.app_origin) : null;
  const redirectUri = query.redirect_uri ? validateNativeRedirectUri(query.redirect_uri) : null;
  if (appOrigin && redirectUri) {
    throw new HttpError(400, 'El inicio de sesión no puede tener dos destinos de retorno');
  }
  const nonce = randomToken(32);
  const state = createOAuthState({ nonce, appOrigin, redirectUri });
  await repository.saveOAuthState({
    provider,
    stateHash: hashToken(nonce),
    expiresAt: new Date(Date.now() + 10 * 60 * 1000)
  });
  return strategy.authorizationUrl(state);
}

function buildOAuthRedirect(stateData, valueType, value) {
  const isWebApp = Boolean(stateData?.appOrigin && !stateData?.redirectUri);
  const destination = new URL(stateData?.redirectUri || stateData?.appOrigin || config.appRedirectUrl);
  const parameter = valueType === 'code'
    ? isWebApp ? 'oauth_code' : 'codigo'
    : isWebApp ? 'oauth_error' : 'error';
  destination.searchParams.set(parameter, value);
  return destination.toString();
}

function redirectWithError(message, stateData = null) {
  return buildOAuthRedirect(stateData, 'error', message);
}

async function completeOAuth(provider, query) {
  if (query.error) {
    let stateData = null;
    try {
      stateData = readOAuthState(query.state);
    } catch {
      stateData = null;
    }
    return redirectWithError('El inicio de sesión fue cancelado', stateData);
  }
  const { code, state } = query;
  if (typeof code !== 'string' || typeof state !== 'string') {
    return redirectWithError('Respuesta OAuth incompleta');
  }
  let stateData;
  try {
    stateData = readOAuthState(state);
  } catch {
    return redirectWithError('El estado OAuth es inválido o expiró');
  }
  const validState = await repository.consumeOAuthState({
    provider,
    stateHash: hashToken(stateData.nonce)
  });
  if (!validState) return redirectWithError('El estado OAuth es inválido o expiró', stateData);
  const strategy = getStrategy(provider);
  const profile = await strategy.profile(code);
  let account;
  try {
    account = await repository.linkOAuthAccount({
      provider,
      providerUserId: profile.id,
      email: validateEmail(profile.email),
      name: requiredText(profile.name, 'nombre')
    });
  } catch (error) {
    if (error.code !== '23505') throw error;
    account = await repository.findAccountByIdentity({ provider, providerUserId: profile.id });
    if (!account) throw new HttpError(409, 'La cuenta ya tiene una identidad vinculada con este proveedor');
  }
  const oneTimeCode = randomToken(32);
  await repository.saveOAuthCode({
    accountId: account.id,
    codeHash: hashToken(oneTimeCode),
    expiresAt: new Date(Date.now() + config.oauthCodeTtlSeconds * 1000)
  });
  return buildOAuthRedirect(stateData, 'code', oneTimeCode);
}

async function exchangeOAuthCode(body) {
  const code = typeof body.codigo === 'string' ? body.codigo : '';
  if (!code) throw new HttpError(400, 'codigo es obligatorio');
  const account = await repository.consumeOAuthCode(hashToken(code));
  if (!account) throw new HttpError(401, 'El código OAuth es inválido, ya se usó o expiró');
  return issueJwt(account);
}

module.exports = {
  register,
  resendVerification,
  verifyEmail,
  login,
  beginOAuth,
  completeOAuth,
  exchangeOAuthCode,
  buildOAuthRedirect,
  async profile(id) {
    const account = await repository.findAccountById(id);
    if (!account) throw new HttpError(404, 'Cuenta no encontrada');
    return accountModel(account).toJSON();
  }
};
