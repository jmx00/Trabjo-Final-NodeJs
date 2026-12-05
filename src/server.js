const app = require('./app');
const config = require('./config');
const server = app.listen(config.port, () => {
  console.log(`Servicio de reportes activo en el puerto ${config.port}`);
});

function shutdown(signal) {
  console.log(`Recibida señal ${signal}; cerrando reportes`);
  server.close(() => process.exit(0));
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
