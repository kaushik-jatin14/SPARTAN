'use strict';

const { HttpError } = require('../middleware/errorHandler');
const { analyze } = require('../engine');
const { isValidSeverity } = require('../engine/severity');

/**
 * Validation rules for POST /api/analyze.
 *
 * The engine is permissive (it tolerates malformed items and substitutes a
 * fallback info finding). The controller is stricter: a malformed top-level
 * shape is a 400 so callers can correct their request, but a per-item shape
 * problem is left to the engine to handle so a single bad item does not
 * poison the batch.
 *
 * Body shape required:
 *   {
 *     target: string (1..512 chars),
 *     items:  Array<{
 *       algorithm: string (1..128 chars),
 *       severity:  one of "critical" | "high" | "medium" | "low" | "info",
 *       message?: string,
 *       evidence?: unknown,
 *       recommendation?: string
 *     }>
 *   }
 */

const MAX_TARGET_LEN = 512;
const MAX_ALG_LEN = 128;
const MAX_ITEMS = 1000;

function fail(status, message, details) {
  return new HttpError(status, message, details);
}

function validate(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: fail(400, 'Request body must be a JSON object.') };
  }
  const { target, items } = body;

  if (typeof target !== 'string') {
    return { ok: false, error: fail(400, 'Field "target" must be a string.') };
  }
  if (target.length === 0) {
    return { ok: false, error: fail(400, 'Field "target" must be a non-empty string.') };
  }
  if (target.length > MAX_TARGET_LEN) {
    return {
      ok: false,
      error: fail(400, `Field "target" must be at most ${MAX_TARGET_LEN} characters.`),
    };
  }

  if (!Array.isArray(items)) {
    return { ok: false, error: fail(400, 'Field "items" must be an array.') };
  }
  if (items.length > MAX_ITEMS) {
    return {
      ok: false,
      error: fail(400, `Field "items" must contain at most ${MAX_ITEMS} entries.`),
    };
  }

  // Per-item shape check. We DO NOT enforce algorithm/severity here for every
  // item; the engine already drops/replaces malformed items and reports them
  // as fallback info findings. We only flag the items array for the most
  // egregious type violations to give callers fast feedback.
  for (let i = 0; i < items.length; i += 1) {
    const it = items[i];
    if (it === null || typeof it !== 'object' || Array.isArray(it)) {
      return {
        ok: false,
        error: fail(400, `items[${i}] must be an object.`),
      };
    }
    if (typeof it.algorithm !== 'string') {
      return {
        ok: false,
        error: fail(400, `items[${i}].algorithm must be a string.`),
      };
    }
    if (it.algorithm.length === 0 || it.algorithm.length > MAX_ALG_LEN) {
      return {
        ok: false,
        error: fail(400, `items[${i}].algorithm length must be 1..${MAX_ALG_LEN}.`),
      };
    }
    if (typeof it.severity !== 'string' || !isValidSeverity(it.severity)) {
      return {
        ok: false,
        error: fail(400, `items[${i}].severity must be one of: critical, high, medium, low, info.`),
      };
    }
  }

  return { ok: true, value: { target, items } };
}

/**
 * Express handler for POST /api/analyze.
 *
 * Stays thin: validate -> engine.analyze -> respond. All DSA logic lives in
 * the engine module; this controller is purely transport-layer glue.
 *
 * Synchronous on purpose: no async/await so thrown HttpErrors flow through
 * Express's error pipeline without needing an async wrapper.
 */
function analyzeController(req, res, _next) {
  const result = validate(req.body);
  if (!result.ok) throw result.error;
  const report = analyze(result.value.target, result.value.items);
  res.status(200).json(report);
}

module.exports = { analyzeController, validate };
