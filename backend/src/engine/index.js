'use strict';

/**
 * SPARTAN engine barrel.
 *
 * The engine is the pure, framework-free core. It does not import Express,
 * does not touch the network, and does not read environment variables. It
 * can be required by a CLI, a worker, a test runner, or a controller.
 */

const {
  SEVERITIES,
  SEVERITY_LIST,
  isValidSeverity,
  rankOf,
  compareSeverity,
} = require('./severity');
const { Finding } = require('./finding');
const { FindingsStore } = require('./findingsStore');
const { rankBySeverity, groupBySeverity, topPriority } = require('./ranker');
const { scoreFindings, scoreLevel, SEVERITY_POINTS } = require('./riskScorer');
const { analyze } = require('./analyzer');
const catalog = require('./catalog');
const { detectObservation, detectAll, UNKNOWN_ALG, UNKNOWN_SEV } = require('./detector');

module.exports = {
  // Severity
  SEVERITIES,
  SEVERITY_LIST,
  isValidSeverity,
  rankOf,
  compareSeverity,
  // Models / data structures
  Finding,
  FindingsStore,
  // Ranking helpers
  rankBySeverity,
  groupBySeverity,
  topPriority,
  scoreFindings,
  scoreLevel,
  SEVERITY_POINTS,
  // Algorithm catalog (frozen, O(1) lookup)
  catalog,
  // Detector
  detectObservation,
  detectAll,
  UNKNOWN_ALG,
  UNKNOWN_SEV,
  // High-level
  analyze,
};
