const express = require('express');
const cors = require('cors');
const config = require('./config');
const authenticate = require('./middleware/authenticate');
const personalRoutes = require('./routes/personal-routes');
const { notFound, errorHandler } = require('./middleware/error-handler');

const app = express();
const origins = config.corsOrigins === '*'
  ? '*'
  : config.corsOrigins.split(',').map((origin) => origin.trim());
app.use(cors({ origin: origins }));
app.use(express.json({ limit: '32kb' }));
app.get('/', (req, res) => res.json({ servicio: 'gestion', estado: 'activo' }));
app.use('/api', authenticate, personalRoutes);
app.use(notFound);
app.use(errorHandler);
module.exports = app;
