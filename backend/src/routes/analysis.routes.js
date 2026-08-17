'use strict';

const express = require('express');
const { analyzeController } = require('../controllers/analysis.controller');

const router = express.Router();

/**
 * POST /api/analyze
 *
 * Body:
 *   {
 *     target: string,
 *     items:  Array<{ algorithm, severity, message?, evidence?, recommendation? }>
 *   }
 *
 * Response (200): the AnalysisReport produced by engine.analyze() unchanged:
 *   { target, counts:{total,bySeverity}, algorithms, findings, topPriority, risk }
 *
 * Errors:
 *   400 — invalid request body (shape, types, severity, lengths)
 *   500 — unhandled (caught by central error handler)
 */
router.post('/analyze', analyzeController);

module.exports = router;
