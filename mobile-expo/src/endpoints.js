export const services = [
  { id: 'auth', name: 'Autenticación', url: 'https://srv-autenticacion-btn9.onrender.com' },
  { id: 'management', name: 'Gestión', url: 'https://srv-gestion-50n8.onrender.com' },
  { id: 'reports', name: 'Reportes', url: 'https://srv-reportes-596i.onrender.com' }
];

const auth = (method, path, body = '', options = {}) => ({
  service: 'auth', method, path, body, ...options
});
const management = (method, path, body = '') => ({
  service: 'management', method, path, body, protected: true
});
const reports = (method, path, body = '') => ({
  service: 'reports', method, path, body, protected: true
});

export const endpoints = [
  { ...auth('GET', '/', '', { title: 'Estado del servicio', protected: false }), service: 'auth' },
  auth('POST', '/api/auth/registro', '{\n  "correo": "tu-correo@ejemplo.com",\n  "password": "TuClaveSegura123!",\n  "nombre": "Tu nombre"\n}', { title: 'Crear cuenta', protected: false }),
  auth('POST', '/api/auth/verificar', '{\n  "correo": "tu-correo@ejemplo.com",\n  "codigo": "123456"\n}', { title: 'Verificar correo', protected: false }),
  auth('POST', '/api/auth/reenviar-verificacion', '{\n  "correo": "tu-correo@ejemplo.com"\n}', { title: 'Reenviar verificación', protected: false }),
  auth('POST', '/api/auth/login', '{\n  "correo": "tu-correo@ejemplo.com",\n  "password": "TuClaveSegura123!"\n}', { title: 'Iniciar sesión', protected: false }),
  auth('GET', '/api/auth/google', '', { title: 'Iniciar con Google', protected: false, browser: true }),
  auth('GET', '/api/auth/google/callback?code=CODIGO&state=ESTADO', '', { title: 'Callback Google (pruebas)', protected: false }),
  auth('GET', '/api/auth/facebook', '', { title: 'Iniciar con Facebook', protected: false, browser: true }),
  auth('GET', '/api/auth/facebook/callback?code=CODIGO&state=ESTADO', '', { title: 'Callback Facebook (pruebas)', protected: false }),
  auth('POST', '/api/auth/oauth/token', '{\n  "codigo": "CODIGO_TEMPORAL_RECIBIDO_EN_EL_CALLBACK"\n}', { title: 'Canjear código OAuth', protected: false }),
  auth('GET', '/api/auth/oauth/resultado', '', { title: 'Resultado OAuth', protected: false }),
  auth('GET', '/api/auth/perfil', '', { title: 'Consultar mi perfil', protected: true }),

  { ...management('GET', '/', ''), title: 'Estado del servicio', path: '/', protected: false },
  management('GET', '/api/usuarios'),
  management('GET', '/api/usuarios/1'),
  management('POST', '/api/usuarios', '{\n  "nombres": "Ana",\n  "apellidos": "Ejemplo",\n  "fechaNacimiento": "1998-06-15",\n  "ciudad": "Bogotá"\n}'),
  management('PUT', '/api/usuarios/1', '{\n  "nombres": "Ana",\n  "apellidos": "Ejemplo",\n  "fechaNacimiento": "1998-06-15",\n  "ciudad": "Bogotá"\n}'),
  management('DELETE', '/api/usuarios/1'),
  management('GET', '/api/usuarios/reporte'),
  management('GET', '/api/telefonos'),
  management('GET', '/api/telefonos/usuario/1'),
  management('POST', '/api/telefonos', '{\n  "usuarioId": 1,\n  "numero": "3001234567",\n  "tipo": "Celular",\n  "activo": true\n}'),
  management('PUT', '/api/telefonos/1', '{\n  "usuarioId": 1,\n  "numero": "3001234567",\n  "tipo": "Celular",\n  "activo": true\n}'),
  management('DELETE', '/api/telefonos/1'),
  management('GET', '/api/redes-sociales'),
  management('POST', '/api/redes-sociales', '{\n  "nombre": "LinkedIn"\n}'),
  management('PUT', '/api/redes-sociales/1', '{\n  "nombre": "LinkedIn"\n}'),
  management('DELETE', '/api/redes-sociales/1'),
  management('GET', '/api/perfiles-sociales'),
  management('GET', '/api/perfiles-sociales/usuario/1'),
  management('POST', '/api/perfiles-sociales', '{\n  "redSocialId": 1,\n  "usuarioId": 1,\n  "urlPerfil": "https://linkedin.com/in/ejemplo"\n}'),
  management('PUT', '/api/perfiles-sociales/1/1', '{\n  "urlPerfil": "https://linkedin.com/in/ejemplo"\n}'),
  management('DELETE', '/api/perfiles-sociales/1/1'),

  { ...reports('GET', '/', ''), title: 'Estado del servicio', path: '/', protected: false },
  reports('GET', '/api/reportes/personas')
].map((endpoint) => ({
  title: endpoint.title || `${endpoint.method} ${endpoint.path}`,
  ...endpoint
}));
