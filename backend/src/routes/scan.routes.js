'use strict';

const express = require('express');
const { scanController } = require('../controllers/scan.controller');

const router = express.Router();

/**
 * POST /api/scan
 *
 * Accepts structured cryptographic observations and returns the
 * AnalysisReport produced by the v0.1 local observation scanner.
 *
 * Errors:
 *   400 — invalid request body
 *   500 — unhandled (caught by central error handler)
 */
router.post('/scan', scanController);

module.exports = router;
