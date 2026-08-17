'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { analyze } = require('../../src/engine/analyzer');

test('analyze() on empty input returns a well-formed empty report', () => {
  const r = analyze('host:example.com', []);
  assert.equal(r.target, 'host:example.com');
  assert.equal(r.counts.total, 0);
  assert.equal(r.findings.length, 0);
  assert.deepEqual(r.algorithms, []);
  assert.equal(r.topPriority, null);
  assert.equal(r.counts.bySeverity.critical, 0);
  assert.equal(r.counts.bySeverity.high, 0);
  assert.equal(r.counts.bySeverity.medium, 0);
  assert.equal(r.counts.bySeverity.low, 0);
  assert.equal(r.counts.bySeverity.info, 0);
});

test('analyze() sorts findings by severity (most severe first)', () => {
  const r = analyze('host:example.com', [
    { algorithm: 'AES-128', severity: 'info', message: 'ok' },
    { algorithm: 'DES', severity: 'critical', message: 'DES broken' },
    { algorithm: 'RSA-1024', severity: 'high', message: 'weak RSA' },
  ]);
  assert.equal(r.counts.total, 3);
  assert.deepEqual(
    r.findings.map((x) => x.severity),
    ['critical', 'high', 'info'],
  );
  assert.equal(r.topPriority.id, r.findings[0].id);
  assert.equal(r.topPriority.algorithm, 'DES');
});

test('analyze() returns the unique algorithm set, sorted', () => {
  const r = analyze('t', [
    { algorithm: 'RSA-1024', severity: 'high' },
    { algorithm: 'AES-128', severity: 'info' },
    { algorithm: 'AES-128', severity: 'low' },
    { algorithm: 'MD5', severity: 'medium' },
  ]);
  assert.deepEqual(r.algorithms, ['AES-128', 'MD5', 'RSA-1024']);
});

test('analyze() counts findings per severity bucket', () => {
  const r = analyze('t', [
    { algorithm: 'A', severity: 'critical' },
    { algorithm: 'B', severity: 'critical' },
    { algorithm: 'C', severity: 'high' },
    { algorithm: 'D', severity: 'low' },
    { algorithm: 'E', severity: 'low' },
    { algorithm: 'F', severity: 'low' },
    { algorithm: 'G', severity: 'info' },
  ]);
  assert.equal(r.counts.bySeverity.critical, 2);
  assert.equal(r.counts.bySeverity.high, 1);
  assert.equal(r.counts.bySeverity.medium, 0);
  assert.equal(r.counts.bySeverity.low, 3);
  assert.equal(r.counts.bySeverity.info, 1);
});

test('analyze() does not throw on malformed items; records a fallback info finding', () => {
  const r = analyze('t', [
    { algorithm: 'A', severity: 'critical' },
    { algorithm: 'B', severity: 'panic' }, // bad severity -> caught by try/catch
    null, // Finding ctor throws (severity undefined) -> caught by try/catch
    { algorithm: 'C', severity: 'low' },
  ]);
  // 2 valid items + 2 malformed items each produce one fallback finding.
  assert.equal(r.counts.total, 4);
  const fallbacks = r.findings.filter((x) => x.algorithm === 'unknown');
  assert.equal(fallbacks.length, 2);
  for (const f of fallbacks) assert.equal(f.severity, 'info');
  // The valid items are still present.
  assert.equal(r.findings.find((x) => x.algorithm === 'A').severity, 'critical');
  assert.equal(r.findings.find((x) => x.algorithm === 'C').severity, 'low');
});

test('analyze() is pure — calling twice on the same input returns equal reports', () => {
  const input = [
    { algorithm: 'A', severity: 'high' },
    { algorithm: 'B', severity: 'critical' },
    { algorithm: 'C', severity: 'low' },
  ];
  const a = analyze('t', input);
  const b = analyze('t', input);
  assert.equal(a.counts.total, b.counts.total);
  assert.deepEqual(
    a.findings.map((x) => x.severity),
    b.findings.map((x) => x.severity),
  );
  assert.deepEqual(a.algorithms, b.algorithms);
});

test('analyze() tolerates non-array and non-string inputs', () => {
  const r = analyze(null, null);
  assert.equal(r.target, '');
  assert.equal(r.counts.total, 0);
  assert.deepEqual(r.algorithms, []);
  assert.equal(r.topPriority, null);
});
