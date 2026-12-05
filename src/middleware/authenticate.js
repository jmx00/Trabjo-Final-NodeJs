const jwt = require('jsonwebtoken');
const config = require('../config');
const { HttpError } = require('../errors');
module.exports = function authenticate(req, res, next) {
  const match = (req.get('authorization') || '').match(/^Bearer\s+(.+)$/i);
  if (!match) return next(new HttpError(401, 'Se requiere un token Bearer válido'));
  try {
    req.account = jwt.verify(match[1], config.jwtSecret, { algorithms: ['HS256'] });
    next();
  } catch {
    next(new HttpError(401, 'El token es inválido o expiró'));
  }
};
