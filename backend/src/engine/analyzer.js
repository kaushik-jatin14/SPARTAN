'use strict';

const { Finding } = require('./finding');
const { FindingsStore } = require('./findingsStore');
const { rankBySeverity, groupBySeverity, topPriority } = require('./ranker');
const { scoreFindings } = require('./riskScorer');

/**
 * analyze(target, items) — the v0.1 orchestrator of the SPARTAN engine.
 *
 * Input:
 *   target — string identifying the analyzed asset ("host:example.com",
 *            "file:./cert.pem", "lib:openssl-1.0.1", ...)
 *   items  — array of plain objects describing observed items. Each item
 *            must include `algorithm` and `severity`. Optional fields:
 *              - id             (auto-generated if missing)
 *              - message        (auto-generated if missing)
 *              - evidence
 *              - recommendation
 *
 * Output (AnalysisReport):
 *   {
 *     target,
 *     counts: { total, bySeverity: { critical, high, medium, low, info } },
 *     findings:     Finding[]    // sorted, most severe first
 *     algorithms:   string[]     // unique algorithm set
 *     topPriority:  Finding|null // the single worst finding
 *     risk:         object       // deterministic readiness/risk summary
 *   }
 *
 * This is a pure function — no I/O, no Express, no DB. Reusable from a CLI,
 * a worker, or a future controller in Step 4.
 */
function analyze(target, items) {
  const targetStr = String(target || '');
  const list = Array.isArray(items) ? items : [];

  const store = new FindingsStore();
  for (const raw of list) {
    // Construct defensively so a single bad item does not poison the batch.
    try {
      store.add(
        new Finding({
          id: raw.id,
          target: targetStr,
          algorithm: raw.algorithm,
          severity: raw.severity,
          message: raw.message || `${raw.algorithm} observed on ${targetStr} (${raw.severity})`,
          evidence: raw.evidence,
          recommendation: raw.recommendation,
        }),
      );
    } catch (err) {
      // Skip malformed items but record a fallback info-level finding so
      // the caller sees something went wrong instead of silent loss.
      store.add(
        new Finding({
          target: targetStr,
          algorithm: 'unknown',
          severity: 'info',
          message: `Skipped malformed item: ${err.message}`,
        }),
      );
    }
  }

  const findings = store.values();
  const ranked = rankBySeverity(findings);
  const buckets = groupBySeverity(findings);
  const bySeverity = {};
  for (const [sev, listSev] of buckets.entries()) {
    bySeverity[sev] = listSev.length;
  }

  return {
    target: targetStr,
    counts: {
      total: store.size(),
      bySeverity,
    },
    findings: ranked,
    algorithms: store.uniqueAlgorithms().slice().sort(),
    topPriority: topPriority(findings),
    risk: scoreFindings(targetStr, findings),
  };
}

module.exports = { analyze };
