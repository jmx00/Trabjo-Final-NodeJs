const express = require('express');
const authController = require('../controllers/auth-controller');
const authenticate = require('../middleware/authenticate');
const asyncHandler = require('../utils/async-handler');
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
  const code = typeof req.query.codigo === 'string' ? req.query.codigo : '';
  const safeCode = code.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
  const message = req.query.error
    ? `<p>Error: ${String(req.query.error).replace(/[&<>"']/g, '')}</p>`
    : `<p>Código de un solo uso (vence en 5 minutos): <code>${safeCode}</code></p>`;
  res.type('html').send(`<!doctype html><html lang="es"><meta charset="utf-8"><title>Inicio de sesión</title><body><h1>Resultado OAuth</h1>${message}<p>Cambia este código por un JWT en POST /api/auth/oauth/token.</p></body></html>`);
});

router.get('/perfil', authenticate, asyncHandler(authController.profile));

module.exports = router;
