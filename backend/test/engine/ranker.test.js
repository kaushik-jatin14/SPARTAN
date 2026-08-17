'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  rankBySeverity,
  groupBySeverity,
  topPriority,
  rankWithHeap,
} = require('../../src/engine/ranker');
const { Finding } = require('../../src/engine/finding');

function f(id, algorithm, severity) {
  return new Finding({
    id,
    target: 't',
    algorithm,
    severity,
    message: `${algorithm}:${severity}`,
  });
}

test('rankBySeverity: most severe appears first', () => {
  const out = rankBySeverity([
    f('1', 'AES-128', 'info'),
    f('2', 'DES', 'critical'),
    f('3', 'RSA-1024', 'medium'),
    f('4', 'MD5', 'high'),
  ]);
  assert.deepEqual(
    out.map((x) => x.severity),
    ['critical', 'high', 'medium', 'info'],
  );
});

test('rankBySeverity breaks ties deterministically by algorithm (alphabetical)', () => {
  const out = rankBySeverity([
    f('1', 'AES-128', 'medium'),
    f('2', 'DES', 'medium'),
    f('3', '3DES', 'medium'),
    f('4', 'Blowfish', 'medium'),
  ]);
  // Comparator order: 3DES < AES-128 < Blowfish < DES
  assert.deepEqual(
    out.map((x) => x.algorithm),
    ['3DES', 'AES-128', 'Blowfish', 'DES'],
  );
});

test('rankBySeverity is stable for ties on algorithm as well', () => {
  // Same severity AND same algorithm: insertion order must be preserved
  // (insertion sort is stable).
  const out = rankBySeverity([
    f('1', 'AES-128', 'medium'),
    f('2', 'AES-128', 'medium'),
    f('3', 'AES-128', 'medium'),
  ]);
  assert.deepEqual(
    out.map((x) => x.id),
    ['1', '2', '3'],
  );
});

test('rankBySeverity returns a new array, does not mutate input', () => {
  const input = [f('1', 'A', 'info'), f('2', 'B', 'critical')];
  const before = input.map((x) => x.id);
  const out = rankBySeverity(input);
  assert.deepEqual(
    input.map((x) => x.id),
    before,
    'input should be untouched',
  );
  assert.notEqual(out, input);
});

test('rankBySeverity on empty array returns empty array', () => {
  assert.deepEqual(rankBySeverity([]), []);
});

test('groupBySeverity: every canonical severity has a bucket', () => {
  const buckets = groupBySeverity([f('1', 'A', 'critical'), f('2', 'B', 'info')]);
  for (const sev of ['critical', 'high', 'medium', 'low', 'info']) {
    assert.ok(buckets.has(sev), `bucket for ${sev} should exist`);
  }
  assert.equal(buckets.get('critical').length, 1);
  assert.equal(buckets.get('info').length, 1);
  assert.equal(buckets.get('high').length, 0);
});

test('topPriority picks the most severe; null on empty', () => {
  assert.equal(topPriority([]), null);
  assert.equal(topPriority(null), null);
  const best = topPriority([f('1', 'A', 'low'), f('2', 'B', 'critical'), f('3', 'C', 'medium')]);
  assert.equal(best.id, '2');
});

test('topPriority uses the same deterministic tie-breaker as rankBySeverity', () => {
  const findings = [f('1', 'RSA-1024', 'critical'), f('2', 'MD5', 'critical')];
  assert.equal(topPriority(findings).algorithm, 'MD5');
});

test('rankWithHeap produces the same order as insertion-sort ranking', () => {
  const findings = [
    f('1', 'RSA-1024', 'critical'),
    f('2', 'AES-256', 'info'),
    f('3', '3DES', 'high'),
    f('4', 'MD5', 'critical'),
  ];
  assert.deepEqual(
    rankWithHeap(findings).map((x) => x.id),
    rankBySeverity(findings).map((x) => x.id),
  );
});
