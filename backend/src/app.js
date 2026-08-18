'use strict';

const express = require('express');
const cors = require('cors');

const env = require('./config/env');
const requestLogger = require('./middleware/requestLogger');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const healthRouter = require('./routes/health.routes');
const analysisRouter = require('./routes/analysis.routes');
const scanRouter = require('./routes/scan.routes');
const catalogRouter = require('./routes/catalog.routes');
const dsaRouter = require('./routes/dsa.routes');
const inventoryRouter = require('./routes/inventory.routes');

/**
 * Build the Express application.
 *
 * Kept as a factory so the app can be instantiated in tests without binding
 * to a port. The entry point (src/index.js) is the only place that listens.
 */
function createApp() {
  const app = express();

  // Trust the loopback proxy if we ever sit behind one in dev.
  app.set('trust proxy', 'loopback');

  // Built-in body parsing. JSON only is fine for v0.1.
  app.use(express.json({ limit: '1mb' }));

  // CORS — allow configured origins in development; same-origin in production.
  app.use(
    cors({
      origin: env.isProduction ? true : env.corsOrigins,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      credentials: false,
    }),
  );

  // Request logging.
  app.use(requestLogger);

  // Health probe (mounted at /api/health).
  app.use('/api', healthRouter);

  // Analysis endpoint (POST /api/analyze).
  app.use('/api', analysisRouter);

  // Scan endpoint (POST /api/scan).
  app.use('/api', scanRouter);

  // Algorithm catalog endpoints (GET /api/catalog/algorithms).
  app.use('/api', catalogRouter);

  // Inventory endpoints (GET /api/inventory, POST /api/inventory).
  app.use('/api', inventoryRouter);

  // DSA demonstration endpoint (GET /api/dsa/demo).
  app.use('/api', dsaRouter);

  // Root — tiny convenience response.
  app.get('/', (_req, res) => {
    res.status(200).json({
      service: env.service.name,
      version: env.service.version,
      message: 'SPARTAN API. See /api/health.',
    });
  });

  // 404 + error handlers must come last.
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
