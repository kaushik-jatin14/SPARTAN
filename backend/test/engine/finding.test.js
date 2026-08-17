'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { Finding } = require('../../src/engine/finding');

test('Finding constructs with required fields', () => {
  const f = new Finding({
    id: 'F1',
    target: 'host:example.com',
    algorithm: 'RSA-1024',
    severity: 'high',
    message: 'Weak RSA key size',
  });
  assert.equal(f.id, 'F1');
  assert.equal(f.target, 'host:example.com');
  assert.equal(f.algorithm, 'RSA-1024');
  assert.equal(f.severity, 'high');
  assert.equal(f.message, 'Weak RSA key size');
  assert.equal(f.evidence, null);
  assert.equal(f.recommendation, null);
});

test('Finding auto-generates id when missing', () => {
  const a = new Finding({
    target: 't',
    algorithm: 'AES-128',
    severity: 'info',
    message: 'm',
  });
  const b = new Finding({
    target: 't',
    algorithm: 'AES-128',
    severity: 'info',
    message: 'm',
  });
  assert.ok(typeof a.id === 'string' && a.id.length > 0);
  assert.notEqual(a.id, b.id, 'auto ids should be distinct');
});

test('Finding throws on invalid severity', () => {
  assert.throws(
    () =>
      new Finding({
        target: 't',
        algorithm: 'X',
        severity: 'panic',
        message: 'm',
      }),
    TypeError,
  );
});

test('Finding.toJSON exposes the public shape', () => {
  const f = new Finding({
    id: 'F2',
    target: 't',
    algorithm: 'DES',
    severity: 'critical',
    message: 'DES is broken',
    evidence: 'ciphertext...',
    recommendation: 'Use AES-256',
  });
  assert.deepEqual(f.toJSON(), {
    id: 'F2',
    target: 't',
    algorithm: 'DES',
    severity: 'critical',
    message: 'DES is broken',
    evidence: 'ciphertext...',
    recommendation: 'Use AES-256',
  });
});
