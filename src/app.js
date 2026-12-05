const express = require('express');
const cors = require('cors');
const config = require('./config');
const authenticate = require('./middleware/authenticate');
const reportRoutes = require('./routes/report-routes');
const { notFound, errorHandler } = require('./middleware/error-handler');

const app = express();
const origins = config.corsOrigins === '*'
  ? '*'
  : config.corsOrigins.split(',').map((origin) => origin.trim());
app.use(cors({ origin: origins }));
app.use(express.json({ limit: '32kb' }));
app.get('/', (req, res) => res.json({ servicio: 'reportes', estado: 'activo' }));
app.use('/api/reportes', authenticate, reportRoutes);
app.use(notFound);
app.use(errorHandler);
module.exports = app;
