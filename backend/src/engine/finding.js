'use strict';

const { SEVERITIES, isValidSeverity } = require('./severity');

/**
 * A `Finding` represents a single observable item produced by the SPARTAN
 * engine — for v0.1 this is what an analyzer produces about a target.
 *
 * Fields:
 *   id             — stable identifier (e.g. "RSA-1024-SHALLOW")
 *   target         — what was analyzed (host, file, library, ...)
 *   algorithm      — the cryptographic primitive involved (e.g. "RSA-1024")
 *   severity       — one of SEVERITIES
 *   message        — human-readable summary
 *   evidence       — optional raw observation (ciphertext snippet, header, ...)
 *   recommendation — optional remediation hint
 *
 * The constructor enforces invariants so downstream consumers can trust the
 * shape (severity is always valid; id/target/algorithm/message are strings).
 */

let __counter = 0;
function nextId() {
  // Fallback id generator — only used when the caller does not provide one.
  __counter += 1;
  return `finding-${Date.now().toString(36)}-${__counter}`;
}

class Finding {
  constructor({ id, target, algorithm, severity, message, evidence, recommendation } = {}) {
    if (!isValidSeverity(severity)) {
      throw new TypeError(`Finding: invalid severity "${severity}"`);
    }
    this.id = typeof id === 'string' && id.length ? id : nextId();
    this.target = String(target || '');
    this.algorithm = String(algorithm || '');
    this.severity = severity;
    this.message = String(message || '');
    this.evidence = evidence === undefined ? null : evidence;
    this.recommendation = recommendation === undefined ? null : String(recommendation);
    // Convenience counters populated by FindingsStore when the finding is
    // registered; left null until then.
    this._rank = null;
  }

  toJSON() {
    return {
      id: this.id,
      target: this.target,
      algorithm: this.algorithm,
      severity: this.severity,
      message: this.message,
      evidence: this.evidence,
      recommendation: this.recommendation,
    };
  }
}

module.exports = { Finding, SEVERITIES };
