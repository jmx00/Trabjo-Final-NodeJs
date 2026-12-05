const { Pool } = require('pg');
const config = require('./config');
const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: config.databaseSsl ? { rejectUnauthorized: false } : false,
  max: 5,
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000
});
pool.on('error', (error) => console.error('Error inesperado en el pool de gestión:', error.message));
module.exports = pool;
