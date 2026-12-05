const { HttpError } = require('../errors');
function notFound(req, res, next) {
  next(new HttpError(404, 'Ruta no encontrada'));
}
function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const isInvalidJson = error.type === 'entity.parse.failed';
  let status = error instanceof HttpError ? error.status : isInvalidJson ? 400 : 500;
  let message = error instanceof HttpError ? error.message : isInvalidJson ? 'JSON inválido' : 'Error interno del servidor';
  let details = error instanceof HttpError ? error.details : [];
  if (error.code === '23505') {
    status = 409;
    message = 'Ya existe un registro con esos datos';
  } else if (error.code === '23503') {
    status = req.method === 'DELETE' ? 409 : 400;
    message = req.method === 'DELETE' ? 'El registro tiene datos relacionados' : 'La referencia indicada no existe';
  }
  if (status >= 500) console.error(error);
  res.status(status).json({ error: message, detalles: details });
}
module.exports = { notFound, errorHandler };
