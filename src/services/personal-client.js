const config = require('../config');
const { HttpError } = require('../errors');

async function getPeople(token) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), config.personalServiceTimeoutMs);
  try {
    const response = await fetch(`${config.personalServiceUrl}/api/usuarios/reporte`, {
      headers: { authorization: `Bearer ${token}` },
      signal: controller.signal
    });
    if (response.status === 401) throw new HttpError(401, 'La sesión no es válida para consultar personal');
    if (!response.ok) throw new HttpError(502, 'El servicio de gestión de personal no pudo entregar los datos');
    const body = await response.json();
    if (!Array.isArray(body.usuarios)) throw new HttpError(502, 'El servicio de gestión devolvió datos incompletos');
    return body.usuarios;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (error.name === 'AbortError') {
      throw new HttpError(503, 'El servicio de gestión de personal tardó demasiado en responder');
    }
    console.error('Fallo al consultar gestión de personal:', error.message);
    throw new HttpError(503, 'No fue posible conectar con el servicio de gestión de personal');
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { getPeople };
