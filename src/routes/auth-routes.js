const express = require('express');
const authController = require('../controllers/auth-controller');
const authenticate = require('../middleware/authenticate');
const asyncHandler = require('../utils/async-handler');
const config = require('../config');
const router = express.Router();

router.post('/registro', asyncHandler(authController.register));
router.post('/verificar', asyncHandler(authController.verifyEmail));
router.post('/reenviar-verificacion', asyncHandler(authController.resendVerification));
router.post('/login', asyncHandler(authController.login));

for (const provider of ['google', 'facebook']) {
  router.get(`/${provider}`, (req, res, next) => {
    req.params.provider = provider;
    next();
  }, asyncHandler(authController.beginOAuth));
  router.get(`/${provider}/callback`, (req, res, next) => {
    req.params.provider = provider;
    next();
  }, asyncHandler(authController.completeOAuth));
}

router.post('/oauth/token', asyncHandler(authController.exchangeOAuthCode));

router.get('/oauth/resultado', (req, res) => {
  const code = typeof req.query.codigo === 'string' &&
    /^[A-Za-z0-9_-]{40,50}$/.test(req.query.codigo) ? req.query.codigo : '';
  const appOrigin = typeof req.query.app_origin === 'string' &&
    config.oauthReturnOrigins.includes(req.query.app_origin) ? req.query.app_origin : '';
  const error = typeof req.query.error === 'string' && req.query.error
    ? 'No se pudo completar el inicio de sesión. Regresa a la app e inténtalo otra vez.'
    : '';
  const message = JSON.stringify({
    type: 'backend-personal-oauth',
    codigo: error ? '' : code,
    error
  }).replace(/</g, '\\u003c');
  const targetOrigin = JSON.stringify(appOrigin).replace(/</g, '\\u003c');
  const canReturn = Boolean(appOrigin && (code || error));
  const handoffScript = canReturn
    ? `const message=${message};const targetOrigin=${targetOrigin};if(window.opener){window.opener.postMessage(message,targetOrigin);window.close();}`
    : '';
  res.set({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
  res.type('html').send(`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Inicio de sesión</title><body><main><h1>${error ? 'No se completó el inicio' : 'Inicio de sesión completado'}</h1><p>${error || 'Vuelve a la app; la sesión se iniciará automáticamente.'}</p></main><script>history.replaceState(null,'',location.pathname);${handoffScript}</script></body></html>`);
});

router.get('/perfil', authenticate, asyncHandler(authController.profile));

module.exports = router;
