'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const engine = require('../../src/engine');
const catalog = require('../../src/engine/catalog');
const {
  detectObservation,
  detectAll,
  UNKNOWN_ALG,
  UNKNOWN_SEV,
} = require('../../src/engine/detector');

test('detectObservation for a known algorithm produces a Finding with catalog metadata', () => {
  const f = detectObservation({ algorithm: 'RSA-1024', target: 'host:example.com' });
  assert.ok(f);
  assert.equal(f.algorithm, 'RSA-1024');
  assert.equal(f.severity, 'critical');
  assert.equal(f.target, 'host:example.com');
  assert.match(f.message, /1024-bit/);
  assert.match(f.recommendation, /RSA-2048|ECDSA|Ed25519|post-quantum/);
});

test('detectObservation respects caller-supplied id and message for known algorithms', () => {
  const f = detectObservation({
    algorithm: 'AES-256',
    id: 'CUSTOM-1',
    message: 'custom message',
    evidence: { keySource: 'keystore' },
  });
  assert.equal(f.id, 'CUSTOM-1');
  assert.equal(f.message, 'custom message');
  assert.deepEqual(f.evidence, { keySource: 'keystore' });
  // severity and recommendation still come from the catalog
  assert.equal(f.severity, 'info');
  assert.match(f.recommendation, /AES-256/);
});

test('detectObservation for an unknown algorithm does not throw and produces an info finding', () => {
  const f = detectObservation({ algorithm: 'BLAKE3', target: 'lib:foo' });
  assert.equal(f.algorithm, UNKNOWN_ALG);
  assert.equal(f.severity, UNKNOWN_SEV);
  assert.match(f.message, /Unknown algorithm/);
  assert.match(f.message, /BLAKE3/);
  assert.equal(f.evidence, 'BLAKE3', 'raw name should be preserved in evidence');
  assert.match(f.recommendation, /catalog/);
});

test('detectObservation for an unknown algorithm never escalates severity', () => {
  // Caller cannot influence severity of unknown observations either.
  const f = detectObservation({ algorithm: 'NOPE', severity: 'critical' });
  assert.equal(f.severity, UNKNOWN_SEV);
  assert.equal(f.algorithm, UNKNOWN_ALG);
});

test('detectObservation tolerates malformed observations gracefully', () => {
  const cases = [null, undefined, 'plain string', 123, [], {}];
  for (const c of cases) {
    const f = detectObservation(c);
    assert.ok(f, `expected a Finding for input ${JSON.stringify(c)}`);
    assert.equal(f.severity, UNKNOWN_SEV);
    assert.equal(f.algorithm, UNKNOWN_ALG);
  }
});

test('detectObservation with missing algorithm field produces an info finding', () => {
  const f = detectObservation({ target: 't' });
  assert.equal(f.algorithm, UNKNOWN_ALG);
  assert.equal(f.severity, UNKNOWN_SEV);
  assert.match(f.message, /algorithm/);
});

test('detectAll converts a list of observations into Findings preserving order', () => {
  const out = detectAll([
    { algorithm: 'RSA-1024' },
    { algorithm: 'AES-128' },
    { algorithm: 'BLAKE3' },
  ]);
  assert.equal(out.length, 3);
  assert.equal(out[0].algorithm, 'RSA-1024');
  assert.equal(out[0].severity, 'critical');
  assert.equal(out[1].algorithm, 'AES-128');
  assert.equal(out[1].severity, 'info');
  assert.equal(out[2].algorithm, UNKNOWN_ALG);
  assert.equal(out[2].severity, UNKNOWN_SEV);
});

test('detector output flows into the existing analyzer without changing its shape', () => {
  const findings = detectAll([
    { algorithm: 'RSA-1024' },
    { algorithm: 'MD5' },
    { algorithm: 'AES-128' },
    { algorithm: 'BLAKE3' },
  ]);
  const report = engine.analyze('host:example.com', findings);
  assert.equal(report.counts.total, 4);
  assert.equal(report.counts.bySeverity.critical, 2); // RSA-1024 + MD5
  assert.equal(report.counts.bySeverity.info, 2); // AES-128 + unknown BLAKE3
  // topPriority returns one of the most-severe findings; here both RSA-1024
  // and MD5 are critical, and topPriority picks the first critical seen.
  assert.equal(report.topPriority.severity, 'critical');
  assert.ok(['RSA-1024', 'MD5'].includes(report.topPriority.algorithm));
  // The report.findings array, however, IS fully sorted:
  // critical(MD5) < critical(RSA-1024) alphabetically, then the two info.
  assert.deepEqual(
    report.findings.map((x) => [x.severity, x.algorithm]),
    [
      ['critical', 'MD5'],
      ['critical', 'RSA-1024'],
      ['info', 'AES-128'],
      ['info', 'unknown'],
    ],
  );
});

test('detector severity for a known algorithm cannot be overridden by caller', () => {
  // Even if a caller tries to downgrade, the catalog wins.
  const f = detectObservation({ algorithm: 'MD5', severity: 'info' });
  assert.equal(f.severity, 'critical', 'catalog severity must win');
});

test('catalog remains the source of truth for severity assignments', () => {
  // Detector output severity for every catalog entry matches catalog lookup.
  for (const entry of catalog.entries()) {
    const f = detectObservation({ algorithm: entry.algorithm });
    assert.equal(f.severity, entry.severity, `${entry.algorithm} severity mismatch`);
  }
});
