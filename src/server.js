const app = require('./app');
const pool = require('./db');
const config = require('./config');

const server = app.listen(config.port, () => {
  console.log(`Servicio de autenticación activo en el puerto ${config.port}`);
});

async function shutdown(signal) {
  console.log(`Recibida señal ${signal}; cerrando autenticación`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
