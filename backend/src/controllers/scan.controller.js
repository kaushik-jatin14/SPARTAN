'use strict';

const { HttpError } = require('../middleware/errorHandler');
const { scan } = require('../scanner');

/**
 * POST /api/scan — thin transport layer.
 *
 * Body shape:
 *   {
 *     target: string,
 *     observations: Array<{ algorithm, evidence?, message?, id? }>
 *   }
 *
 * Response (200): the AnalysisReport produced by the scanner (unchanged
 * engine shape). All DSA / detection logic lives in the engine and the
 * scanner module; this controller only validates input and delegates.
 *
 * Synchronous on purpose so thrown HttpErrors flow through the central
 * error handler without an async wrapper.
 */
function scanController(req, res, _next) {
  const body = req.body;
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Request body must be a JSON object.');
  }
  const report = scan(body.target, body.observations);
  res.status(200).json(report);
}

module.exports = { scanController };
