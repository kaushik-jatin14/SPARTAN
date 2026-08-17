'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { bsearch } = require('../../src/dsa/binarySearch');

test('bsearch finds primitive values in a sorted array', () => {
  assert.equal(bsearch(['AES-128', 'MD5', 'RSA-1024', 'SHA-256'], 'MD5'), 1);
  assert.equal(bsearch(['AES-128', 'MD5', 'RSA-1024', 'SHA-256'], 'NOPE'), -1);
});

test('bsearch finds objects using a key function', () => {
  const entries = [
    { algorithm: '3DES' },
    { algorithm: 'AES-128' },
    { algorithm: 'MD5' },
    { algorithm: 'RSA-1024' },
  ];
  assert.equal(
    bsearch(entries, 'MD5', (entry) => entry.algorithm),
    2,
  );
});

test('bsearch handles malformed or empty input defensively', () => {
  assert.equal(bsearch([], 'x'), -1);
  assert.equal(bsearch(null, 'x'), -1);
});
