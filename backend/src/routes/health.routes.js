'use strict';

const express = require('express');
const { service, nodeEnv } = require('../config/env');

const router = express.Router();

const startedAt = Date.now();

/**
 * GET /api/health
 *
 * Liveness/readiness probe. Always returns 200 unless the process is unhealthy.
 * Shape:
 *   {
 *     status: "ok",
 *     service: "spartan-backend",
 *     version: "0.1.0",
 *     uptime: <seconds>,
 *     env: "development" | "production" | ...,
 *     timestamp: <ISO string>
 *   }
 */
router.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: service.name,
    version: service.version,
    uptime: Math.round((Date.now() - startedAt) / 1000),
    env: nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
