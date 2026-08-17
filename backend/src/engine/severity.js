'use strict';

/**
 * Severity levels for a SPARTAN finding.
 *
 * Order matters: `rank` is the total ordering used by the ranker
 * (lower number = more severe = higher priority in output).
 *
 * Kept as a frozen object so callers cannot mutate the canonical scale.
 */

const SEVERITIES = Object.freeze({
  CRITICAL: 'critical',
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
  INFO: 'info',
});

const SEVERITY_LIST = Object.freeze([
  SEVERITIES.CRITICAL,
  SEVERITIES.HIGH,
  SEVERITIES.MEDIUM,
  SEVERITIES.LOW,
  SEVERITIES.INFO,
]);

const SEVERITY_RANK = Object.freeze({
  [SEVERITIES.CRITICAL]: 0,
  [SEVERITIES.HIGH]: 1,
  [SEVERITIES.MEDIUM]: 2,
  [SEVERITIES.LOW]: 3,
  [SEVERITIES.INFO]: 4,
});

function isValidSeverity(value) {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(SEVERITY_RANK, value);
}

function rankOf(severity) {
  if (!isValidSeverity(severity)) {
    throw new RangeError(`Unknown severity: ${String(severity)}`);
  }
  return SEVERITY_RANK[severity];
}

/**
 * Comparator suitable for Array.prototype.sort.
 *
 * Returns:
 *   < 0 if a is more severe than b
 *   > 0 if b is more severe than a
 *     0 if equal severity (then ties broken alphabetically by algorithm)
 */
function compareSeverity(a, b) {
  const ra = rankOf(a.severity);
  const rb = rankOf(b.severity);
  if (ra !== rb) return ra - rb;
  const aa = a.algorithm || '';
  const ba = b.algorithm || '';
  if (aa < ba) return -1;
  if (aa > ba) return 1;
  return 0;
}

module.exports = {
  SEVERITIES,
  SEVERITY_LIST,
  SEVERITY_RANK,
  isValidSeverity,
  rankOf,
  compareSeverity,
};
