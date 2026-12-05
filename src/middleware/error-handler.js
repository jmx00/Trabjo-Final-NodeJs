const { HttpError } = require('../errors');
function notFound(req, res, next) {
  next(new HttpError(404, 'Ruta no encontrada'));
}
function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const isInvalidJson = error.type === 'entity.parse.failed';
  const status = error instanceof HttpError ? error.status : isInvalidJson ? 400 : 500;
  if (status >= 500) console.error(error);
  res.status(status).json({
    error: error instanceof HttpError ? error.message : isInvalidJson ? 'JSON inválido' : 'Error interno del servidor',
    detalles: error instanceof HttpError ? error.details : []
  });
}
module.exports = { notFound, errorHandler };
