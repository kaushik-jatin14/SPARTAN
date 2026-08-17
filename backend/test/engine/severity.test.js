'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  SEVERITIES,
  SEVERITY_LIST,
  isValidSeverity,
  rankOf,
  compareSeverity,
} = require('../../src/engine/severity');

test('SEVERITIES exposes the five expected levels', () => {
  assert.equal(SEVERITIES.CRITICAL, 'critical');
  assert.equal(SEVERITIES.HIGH, 'high');
  assert.equal(SEVERITIES.MEDIUM, 'medium');
  assert.equal(SEVERITIES.LOW, 'low');
  assert.equal(SEVERITIES.INFO, 'info');
});

test('SEVERITIES is frozen', () => {
  assert.throws(() => {
    SEVERITIES.CRITICAL = 'other';
  });
});

test('SEVERITY_LIST is in descending-priority order', () => {
  assert.deepEqual(SEVERITY_LIST, ['critical', 'high', 'medium', 'low', 'info']);
});

test('isValidSeverity accepts canonical values and rejects the rest', () => {
  for (const v of SEVERITY_LIST) {
    assert.equal(isValidSeverity(v), true);
  }
  assert.equal(isValidSeverity('urgent'), false);
  assert.equal(isValidSeverity(''), false);
  assert.equal(isValidSeverity(null), false);
  assert.equal(isValidSeverity(1), false);
});

test('rankOf orders critical < high < medium < low < info', () => {
  assert.equal(rankOf('critical'), 0);
  assert.equal(rankOf('high'), 1);
  assert.equal(rankOf('medium'), 2);
  assert.equal(rankOf('low'), 3);
  assert.equal(rankOf('info'), 4);
});

test('rankOf throws on unknown severity', () => {
  assert.throws(() => rankOf('panic'), RangeError);
});

test('compareSeverity: more severe sorts first', () => {
  const a = { severity: 'high', algorithm: 'AES' };
  const b = { severity: 'low', algorithm: 'AES' };
  assert.ok(compareSeverity(a, b) < 0);
  assert.ok(compareSeverity(b, a) > 0);
});

test('compareSeverity: ties broken alphabetically by algorithm', () => {
  const a = { severity: 'medium', algorithm: 'AES-128' };
  const b = { severity: 'medium', algorithm: 'DES' };
  const c = { severity: 'medium', algorithm: 'RSA-1024' };
  const sorted = [b, c, a].slice().sort(compareSeverity);
  assert.deepEqual(
    sorted.map((x) => x.algorithm),
    ['AES-128', 'DES', 'RSA-1024'],
  );
});
