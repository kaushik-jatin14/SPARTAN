'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const catalog = require('../../src/engine/catalog');

test('catalog exposes a non-empty set of entries', () => {
  const all = catalog.entries();
  assert.ok(Array.isArray(all));
  assert.ok(all.length >= 8, 'v0.1 catalog should have at least 8 entries');
});

test('catalog includes the canonical demo algorithms', () => {
  const required = [
    'RSA-1024',
    'RSA-2048',
    'AES-128',
    'AES-256',
    'SHA-1',
    'SHA-256',
    'MD5',
    '3DES',
  ];
  for (const name of required) {
    assert.ok(catalog.has(name), `catalog should contain ${name}`);
  }
});

test('catalog.lookup returns the correct entry for a known algorithm', () => {
  const e = catalog.lookup('MD5');
  assert.ok(e);
  assert.equal(e.algorithm, 'MD5');
  assert.equal(e.category, 'hash');
  assert.equal(e.status, 'broken');
  assert.equal(e.severity, 'critical');
  assert.equal(typeof e.description, 'string');
  assert.equal(typeof e.recommendation, 'string');
});

test('catalog.lookup returns null for unknown / malformed inputs', () => {
  assert.equal(catalog.lookup('NOPE-9999'), null);
  assert.equal(catalog.lookup(''), null);
  assert.equal(catalog.lookup(null), null);
  assert.equal(catalog.lookup(undefined), null);
  assert.equal(catalog.lookup(123), null);
  assert.equal(catalog.lookup({}), null);
});

test('catalog entries are frozen — cannot be mutated', () => {
  const all = catalog.entries();
  // mutate the array we got back; canonical array must be untouched
  const beforeLen = all.length;
  all.push({ tampered: true });
  all.length = 0;
  assert.equal(catalog.entries().length, beforeLen, 'internal ENTRIES array must not change');

  const rsa = catalog.lookup('RSA-1024');
  assert.throws(() => {
    rsa.algorithm = 'changed';
  });
  assert.throws(() => {
    rsa.severity = 'info';
  });
});

test('catalog.lookup is O(1)-average (Map-backed)', () => {
  // We can't truly time it from a unit test, but we can assert that
  // many consecutive lookups stay correct, which exercises the hash map.
  const names = ['RSA-1024', 'MD5', 'SHA-256', 'AES-256', '3DES', 'RSA-2048', 'SHA-1', 'AES-128'];
  for (let i = 0; i < 1000; i += 1) {
    const n = names[i % names.length];
    assert.ok(catalog.has(n));
    assert.equal(catalog.lookup(n).algorithm, n);
  }
  assert.equal(catalog.size(), 8);
});

test('catalog severity assignments are defensible', () => {
  assert.equal(catalog.lookup('RSA-1024').severity, 'critical');
  assert.equal(catalog.lookup('MD5').severity, 'critical');
  assert.equal(catalog.lookup('SHA-1').severity, 'high');
  assert.equal(catalog.lookup('3DES').severity, 'high');
  assert.equal(catalog.lookup('RSA-2048').severity, 'low');
  assert.equal(catalog.lookup('AES-128').severity, 'info');
  assert.equal(catalog.lookup('AES-256').severity, 'info');
  assert.equal(catalog.lookup('SHA-256').severity, 'info');
});

const REQUIRED_FIELDS = ['family', 'keySize', 'quantumRisk', 'classicalRisk'];
const VALID_QUANTUM_RISK = new Set(['safe', 'reduced', 'vulnerable', 'unknown']);
const VALID_CLASSICAL_RISK = new Set(['critical', 'high', 'medium', 'low', 'info']);

test('every catalog entry exposes the four new fields (family, keySize, quantumRisk, classicalRisk)', () => {
  for (const entry of catalog.entries()) {
    for (const field of REQUIRED_FIELDS) {
      assert.ok(
        Object.prototype.hasOwnProperty.call(entry, field),
        `${entry.algorithm} is missing required field "${field}"`,
      );
    }
  }
});

test('every catalog entry has a valid quantumRisk classification', () => {
  for (const entry of catalog.entries()) {
    assert.ok(
      VALID_QUANTUM_RISK.has(entry.quantumRisk),
      `${entry.algorithm} has invalid quantumRisk "${entry.quantumRisk}"`,
    );
  }
});

test('every catalog entry has a valid classicalRisk classification', () => {
  for (const entry of catalog.entries()) {
    assert.ok(
      VALID_CLASSICAL_RISK.has(entry.classicalRisk),
      `${entry.algorithm} has invalid classicalRisk "${entry.classicalRisk}"`,
    );
  }
});

test('family is a non-empty string on every entry', () => {
  for (const entry of catalog.entries()) {
    assert.equal(typeof entry.family, 'string');
    assert.ok(entry.family.length > 0, `${entry.algorithm} must have a non-empty family`);
  }
});

test('quantum-readiness classifications match expected values for v0.1 catalog', () => {
  assert.equal(catalog.lookup('RSA-1024').quantumRisk, 'vulnerable');
  assert.equal(catalog.lookup('RSA-2048').quantumRisk, 'vulnerable');
  assert.equal(catalog.lookup('AES-128').quantumRisk, 'reduced');
  assert.equal(catalog.lookup('AES-256').quantumRisk, 'reduced');
  assert.equal(catalog.lookup('SHA-1').quantumRisk, 'vulnerable');
  assert.equal(catalog.lookup('SHA-256').quantumRisk, 'reduced');
  assert.equal(catalog.lookup('MD5').quantumRisk, 'vulnerable');
  assert.equal(catalog.lookup('3DES').quantumRisk, 'vulnerable');
});

test('catalog.lookup still returns entries with the new fields populated', () => {
  const e = catalog.lookup('RSA-1024');
  assert.equal(e.family, 'RSA');
  assert.equal(e.keySize, 1024);
  assert.equal(e.quantumRisk, 'vulnerable');
  assert.equal(e.classicalRisk, 'critical');
});
