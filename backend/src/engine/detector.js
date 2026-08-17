'use strict';

const { Finding } = require('./finding');
const { SEVERITIES } = require('./severity');
const catalog = require('./catalog');

/**
 * Local detector — converts raw cryptographic observations into Findings.
 *
 * An "observation" is anything a future scanner (TLS handshake, cert dump,
 * library audit, etc.) might surface. For v0.1 we accept:
 *
 *   {
 *     algorithm:   string,          // canonical algorithm name (required)
 *     target?:     string,          // optional, defaults to observation.target
 *     evidence?:   unknown,         // opaque pass-through
 *     id?:         string,          // optional caller-supplied id
 *     message?:    string           // optional caller-supplied message
 *   }
 *
 * Behavior:
 *   - Known algorithm  -> Finding populated from the catalog metadata
 *     (severity, description, recommendation). The catalog is the source
 *     of truth; callers cannot influence the severity of a known entry.
 *   - Unknown algorithm -> Finding with severity='info', algorithm='unknown',
 *     evidence=<raw observed name>, and a recommendation that says the
 *     catalog should be extended. Never throws.
 *   - Malformed input   -> same handling as "unknown" (defensive).
 *
 * This module is pure: no I/O, no Express, no process.env. It returns
 * `Finding` instances ready to be fed into the existing analyzer.
 */

const UNKNOWN_ALG = 'unknown';
const UNKNOWN_SEV = SEVERITIES.INFO;

/**
 * Build a single Finding from one observation.
 * @param {object} observation
 * @returns {Finding}
 */
function detectObservation(observation) {
  // Defensive: any malformed input reduces to an "unknown" finding rather
  // than throwing. This matches the engine analyzer's tolerance policy.
  if (observation === null || typeof observation !== 'object' || Array.isArray(observation)) {
    return new Finding({
      target: '',
      algorithm: UNKNOWN_ALG,
      severity: UNKNOWN_SEV,
      message: 'Detector received a non-object observation.',
      evidence: observation === undefined ? null : String(observation),
      recommendation:
        'Provide observations as plain objects with at least an "algorithm" string field.',
    });
  }

  const rawName = observation.algorithm;
  const target = typeof observation.target === 'string' ? observation.target : '';
  const callerEvidence = observation.evidence;

  if (typeof rawName !== 'string' || rawName.length === 0) {
    return new Finding({
      id: observation.id,
      target,
      algorithm: UNKNOWN_ALG,
      severity: UNKNOWN_SEV,
      message: 'Observation is missing a non-empty "algorithm" string.',
      evidence: callerEvidence === undefined ? null : callerEvidence,
      recommendation:
        'Pass an "algorithm" string in each observation so the detector can classify it.',
    });
  }

  const entry = catalog.lookup(rawName);

  if (entry) {
    // Known algorithm: severity comes from the catalog, not the caller.
    return new Finding({
      id: observation.id,
      target,
      algorithm: entry.algorithm,
      severity: entry.severity,
      message: observation.message || entry.description,
      evidence: callerEvidence === undefined ? null : callerEvidence,
      recommendation: entry.recommendation,
    });
  }

  // Unknown algorithm: stay calm, surface the raw name, suggest extension.
  return new Finding({
    id: observation.id,
    target,
    algorithm: UNKNOWN_ALG,
    severity: UNKNOWN_SEV,
    message: `Unknown algorithm "${rawName}" — not present in the SPARTAN v0.1 catalog.`,
    evidence: rawName,
    recommendation: 'Extend the algorithm catalog if this primitive should be recognized.',
  });
}

/**
 * Convenience: classify a list of observations.
 * @param {Iterable|Array} observations
 * @returns {Finding[]}
 */
function detectAll(observations) {
  const out = [];
  const list = Array.isArray(observations) ? observations : Array.from(observations || []);
  for (const obs of list) out.push(detectObservation(obs));
  return out;
}

module.exports = { detectObservation, detectAll, UNKNOWN_ALG, UNKNOWN_SEV };
