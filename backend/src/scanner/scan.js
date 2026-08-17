'use strict';

const { detectAll } = require('../engine/detector');
const { analyze } = require('../engine');
const { HttpError } = require('../middleware/errorHandler');

/**
 * SPARTAN v0.1 local observation scanner.
 *
 * SCOPE (important):
 *   This scanner is a CONTROLLED LOCAL OBSERVATION SCANNER. It does NOT
 *   perform any real network activity. It does NOT do DNS lookups, TCP
 *   connection attempts, TLS handshakes, certificate transparency queries,
 *   port scans, web crawling, or vulnerability scanning. Those capabilities
 *   are explicitly out of scope for Step 6 and will be considered in later
 *   steps once the v0.1 core is stable.
 *
 *   The caller supplies structured `observations` describing cryptographic
 *   primitives observed elsewhere (e.g. from a cert dump, library audit,
 *   configuration review, or a future scanner module). This module's job
 *   is purely to validate the input, route observations through the
 *   existing detector, and produce the canonical AnalysisReport shape.
 *
 * DATA FLOW:
 *
 *   target + observations
 *        │
 *        ▼  (input validation)
 *   detectAll(observations)              ← Step 5 detector
 *        │
 *        ▼
 *   Findings (one per observation; catalog metadata fills in details)
 *        │
 *        ▼
 *   analyze(target, findings)            ← Step 3 analyzer
 *        │
 *        ▼
 *   AnalysisReport                        (unchanged engine shape)
 *
 * NO DSA LOGIC IS DUPLICATED HERE. The scanner is a thin orchestrator that
 * composes existing modules: validation -> detector -> analyzer.
 */

const MAX_TARGET_LEN = 512;
const MAX_ALG_LEN = 128;
const MAX_OBSERVATIONS = 1000;

function fail(status, message) {
  return new HttpError(status, message);
}

function validateInput(target, observations) {
  if (typeof target !== 'string') {
    throw fail(400, 'Field "target" must be a string.');
  }
  if (target.length === 0) {
    throw fail(400, 'Field "target" must be a non-empty string.');
  }
  if (target.length > MAX_TARGET_LEN) {
    throw fail(400, `Field "target" must be at most ${MAX_TARGET_LEN} characters.`);
  }

  if (!Array.isArray(observations)) {
    throw fail(400, 'Field "observations" must be an array.');
  }
  if (observations.length > MAX_OBSERVATIONS) {
    throw fail(400, `Field "observations" must contain at most ${MAX_OBSERVATIONS} entries.`);
  }

  for (let i = 0; i < observations.length; i += 1) {
    const obs = observations[i];
    if (obs === null || typeof obs !== 'object' || Array.isArray(obs)) {
      throw fail(400, `observations[${i}] must be an object.`);
    }
    const alg = obs.algorithm;
    if (typeof alg !== 'string') {
      throw fail(400, `observations[${i}].algorithm must be a string.`);
    }
    if (alg.length === 0 || alg.length > MAX_ALG_LEN) {
      throw fail(400, `observations[${i}].algorithm length must be 1..${MAX_ALG_LEN}.`);
    }
  }
}

/**
 * Run a local observation scan and return the canonical AnalysisReport.
 *
 * @param {string} target
 * @param {Array<{algorithm:string, evidence?:unknown, message?:string, id?:string}>} observations
 * @returns {object} AnalysisReport (the same shape produced by engine.analyze)
 */
function scan(target, observations) {
  validateInput(target, observations);

  // Stamp the target onto each observation so the resulting Findings carry it.
  const stamped = observations.map((o) => ({
    ...o,
    target: typeof o.target === 'string' ? o.target : target,
  }));

  const findings = detectAll(stamped);
  return analyze(target, findings);
}

module.exports = { scan, MAX_TARGET_LEN, MAX_ALG_LEN, MAX_OBSERVATIONS };
