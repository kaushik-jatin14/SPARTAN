'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { scan } = require('../../src/scanner');
const { HttpError } = require('../../src/middleware/errorHandler');

// --- Happy paths ---------------------------------------------------------

test('scan() with valid known algorithms returns a sorted AnalysisReport', () => {
  const r = scan('host:example.com', [
    { algorithm: 'RSA-1024', evidence: 'cert key size' },
    { algorithm: 'AES-256', evidence: 'TLS cipher' },
  ]);
  assert.equal(r.target, 'host:example.com');
  assert.equal(r.counts.total, 2);
  assert.equal(r.findings[0].severity, 'critical');
  assert.equal(r.findings[0].algorithm, 'RSA-1024');
  assert.equal(r.findings[1].severity, 'info');
  assert.deepEqual(r.algorithms.slice().sort(), ['AES-256', 'RSA-1024']);
});

test('scan() with empty observations returns a well-formed empty report', () => {
  const r = scan('host:example.com', []);
  assert.equal(r.target, 'host:example.com');
  assert.equal(r.counts.total, 0);
  assert.equal(r.findings.length, 0);
  assert.equal(r.algorithms.length, 0);
  assert.equal(r.topPriority, null);
});

test('scan() with mixed known and unknown algorithms produces info findings for unknowns', () => {
  const r = scan('lib:openssl', [
    { algorithm: 'MD5' },
    { algorithm: 'BLAKE3' }, // unknown -> info
    { algorithm: 'ChaCha20-Poly1305' }, // unknown -> info
  ]);
  assert.equal(r.counts.total, 3);
  assert.equal(r.counts.bySeverity.critical, 1); // MD5
  assert.equal(r.counts.bySeverity.info, 2); // the two unknowns
  // sorted findings: critical MD5, then the two unknown info findings
  // (algorithms both 'unknown', so insertion order preserved by stable sort)
  assert.equal(r.findings[0].algorithm, 'MD5');
  assert.equal(r.findings[0].severity, 'critical');
  const unknowns = r.findings.filter((f) => f.algorithm === 'unknown');
  assert.equal(unknowns.length, 2);
});

test('scan() stamps the target onto each Finding', () => {
  const r = scan('host:example.com', [{ algorithm: 'AES-128' }]);
  assert.equal(r.findings[0].target, 'host:example.com');
});

test('scan() preserves caller-supplied id and message for observations', () => {
  const r = scan('t', [{ id: 'OBS-1', algorithm: 'RSA-1024', message: 'cert scan found this' }]);
  assert.equal(r.findings[0].id, 'OBS-1');
  assert.equal(r.findings[0].message, 'cert scan found this');
});

test('scan() integrates detector -> analyzer (no DSA logic in the scanner itself)', () => {
  // If the integration regresses (e.g. detector stops producing catalog severity),
  // this will catch it.
  const r = scan('t', [
    { algorithm: 'MD5' }, // critical
    { algorithm: '3DES' }, // high
    { algorithm: 'AES-256' }, // info
  ]);
  assert.equal(r.findings.map((f) => f.severity).join(','), 'critical,high,info');
  assert.equal(r.counts.bySeverity.critical, 1);
  assert.equal(r.counts.bySeverity.high, 1);
  assert.equal(r.counts.bySeverity.info, 1);
});

// --- Validation ----------------------------------------------------------

test('scan() throws HttpError(400) when target is missing', () => {
  assert.throws(
    () => scan(undefined, [{ algorithm: 'AES-128' }]),
    (err) => err instanceof HttpError && err.status === 400,
  );
});

test('scan() throws HttpError(400) when target is an empty string', () => {
  assert.throws(
    () => scan('', [{ algorithm: 'AES-128' }]),
    (err) => err instanceof HttpError && err.status === 400 && /non-empty/.test(err.message),
  );
});

test('scan() throws HttpError(400) when observations is missing', () => {
  assert.throws(
    () => scan('t', undefined),
    (err) => err instanceof HttpError && err.status === 400 && /observations/.test(err.message),
  );
});

test('scan() throws HttpError(400) when observations is not an array', () => {
  assert.throws(
    () => scan('t', 'not-an-array'),
    (err) => err instanceof HttpError && err.status === 400 && /array/.test(err.message),
  );
});

test('scan() throws HttpError(400) when an observation is not an object', () => {
  assert.throws(
    () => scan('t', [{ algorithm: 'AES-128' }, 'oops']),
    (err) =>
      err instanceof HttpError && err.status === 400 && /observations\[1\]/.test(err.message),
  );
});

test('scan() throws HttpError(400) when an observation has a missing/empty algorithm', () => {
  assert.throws(
    () => scan('t', [{ algorithm: '' }]),
    (err) => err instanceof HttpError && err.status === 400,
  );
  assert.throws(
    () => scan('t', [{}]),
    (err) => err instanceof HttpError && err.status === 400,
  );
});

test('scan() throws HttpError(400) when target is too long', () => {
  assert.throws(
    () => scan('a'.repeat(513), []),
    (err) => err instanceof HttpError && err.status === 400 && /512/.test(err.message),
  );
});

test('scan() with duplicate algorithms in input dedupes via the catalog (one unique entry)', () => {
  // Three identical observations of RSA-1024 should yield one catalog
  // entry and three findings (the catalog Set dedupes by name; the
  // FindingsStore dedupes by id, so auto-ids keep all three findings).
  const r = scan('t', [
    { algorithm: 'RSA-1024' },
    { algorithm: 'RSA-1024' },
    { algorithm: 'RSA-1024' },
  ]);
  assert.equal(r.counts.total, 3);
  assert.deepEqual(r.algorithms, ['RSA-1024']);
});

test('scan() with mixed duplicates and an unknown algorithm surfaces one unknown entry', () => {
  const r = scan('t', [
    { algorithm: 'MD5' },
    { algorithm: 'MD5' }, // duplicate of MD5
    { algorithm: 'BLAKE3' }, // unknown -> reported as 'unknown'
    { algorithm: 'ChaCha20-Poly1305' }, // unknown -> reported as 'unknown'
  ]);
  assert.equal(r.counts.total, 4);
  // Two unique named algorithms + the synthetic 'unknown' bucket.
  assert.deepEqual(r.algorithms.slice().sort(), ['MD5', 'unknown']);
  assert.equal(r.counts.bySeverity.critical, 2); // 2× MD5
  assert.equal(r.counts.bySeverity.info, 2); // 2× unknown
});
