'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { scoreFindings, scoreLevel } = require('../../src/engine/riskScorer');
const { Finding } = require('../../src/engine/finding');

function f(id, algorithm, severity) {
  return new Finding({ id, target: 't', algorithm, severity, message: `${algorithm}:${severity}` });
}

test('scoreLevel maps deterministic numeric scores to readiness levels', () => {
  assert.equal(scoreLevel(90), 'critical');
  assert.equal(scoreLevel(70), 'high');
  assert.equal(scoreLevel(40), 'medium');
  assert.equal(scoreLevel(10), 'low');
  assert.equal(scoreLevel(0), 'info');
});

test('scoreFindings uses Map, Set, MinHeap, and Graph-derived summaries', () => {
  const risk = scoreFindings('host:example.com', [
    f('A', 'AES-256', 'info'),
    f('B', 'MD5', 'critical'),
    f('C', '3DES', 'high'),
  ]);

  assert.equal(risk.score, 57);
  assert.equal(risk.level, 'medium');
  assert.equal(risk.uniqueAlgorithmCount, 3);
  assert.deepEqual(risk.observedSeverities, ['critical', 'high', 'info']);
  assert.deepEqual(risk.priorityQueue, ['B', 'C', 'A']);
  assert.equal(risk.graph.vertices > 0, true);
  assert.equal(risk.graph.edges > 0, true);
  assert.equal(risk.graph.bfs[0], 'target:host:example.com');
  assert.equal(risk.graph.dfs[0], 'target:host:example.com');
});

test('scoreFindings returns an info-level empty summary for no findings', () => {
  const risk = scoreFindings('t', []);
  assert.equal(risk.score, 0);
  assert.equal(risk.level, 'info');
  assert.equal(risk.uniqueAlgorithmCount, 0);
  assert.deepEqual(risk.priorityQueue, []);
});
