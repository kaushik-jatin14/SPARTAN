'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { FindingsStore } = require('../../src/engine/findingsStore');
const { Finding } = require('../../src/engine/finding');

function makeFinding(id, algorithm, severity) {
  return new Finding({
    id,
    target: 't',
    algorithm,
    severity,
    message: `${algorithm} (${severity})`,
  });
}

test('FindingsStore starts empty', () => {
  const s = new FindingsStore();
  assert.equal(s.size(), 0);
  assert.deepEqual(s.values(), []);
  assert.deepEqual(s.uniqueAlgorithms(), []);
  assert.equal(s.has('missing'), false);
});

test('add() inserts and returns true; duplicate id returns false', () => {
  const s = new FindingsStore();
  assert.equal(s.add(makeFinding('A', 'RSA-1024', 'high')), true);
  assert.equal(s.size(), 1);
  assert.equal(s.add(makeFinding('A', 'RSA-2048', 'low')), false);
  assert.equal(s.size(), 1, 'duplicate id should not change size');
  assert.equal(s.get('A').algorithm, 'RSA-1024', 'first-seen wins');
});

test('add() tracks unique algorithms via Set', () => {
  const s = new FindingsStore();
  s.add(makeFinding('A', 'RSA-1024', 'high'));
  s.add(makeFinding('B', 'AES-128', 'info'));
  s.add(makeFinding('C', 'AES-128', 'medium'));
  s.add(makeFinding('D', 'AES-128', 'low'));
  assert.equal(s.hasAlgorithm('RSA-1024'), true);
  assert.equal(s.hasAlgorithm('AES-128'), true);
  assert.equal(s.hasAlgorithm('DES'), false);
  assert.equal(s.uniqueAlgorithms().length, 2);
});

test('get/has/delete operate on the id-keyed hash map', () => {
  const s = new FindingsStore();
  s.add(makeFinding('A', 'X', 'info'));
  assert.equal(s.has('A'), true);
  assert.ok(s.get('A') instanceof Finding);
  assert.equal(s.delete('A'), true);
  assert.equal(s.has('A'), false);
  assert.equal(s.delete('A'), false);
});

test('values() returns findings in insertion order', () => {
  const s = new FindingsStore();
  s.add(makeFinding('B', 'X', 'info'));
  s.add(makeFinding('A', 'Y', 'info'));
  s.add(makeFinding('C', 'Z', 'info'));
  assert.deepEqual(
    s.values().map((f) => f.id),
    ['B', 'A', 'C'],
  );
});

test('clear() empties both the map and the algorithm set', () => {
  const s = new FindingsStore();
  s.add(makeFinding('A', 'X', 'info'));
  s.add(makeFinding('B', 'Y', 'low'));
  s.clear();
  assert.equal(s.size(), 0);
  assert.equal(s.hasAlgorithm('X'), false);
  assert.equal(s.hasAlgorithm('Y'), false);
});
