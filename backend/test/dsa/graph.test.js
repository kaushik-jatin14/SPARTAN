'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { Graph } = require('../../src/dsa/graph');

test('Graph stores vertices and undirected edges with Map<id, Set<id>> semantics', () => {
  const g = new Graph();
  assert.equal(g.addVertex('A'), true);
  assert.equal(g.addVertex('A'), false);
  assert.equal(g.addEdge('A', 'B'), true);
  assert.equal(g.addEdge('A', 'B'), false);
  assert.equal(g.hasVertex('B'), true);
  assert.equal(g.hasEdge('A', 'B'), true);
  assert.equal(g.hasEdge('B', 'A'), true);
  assert.equal(g.edgeCount(), 1);
  assert.deepEqual(g.neighbors('A'), ['B']);
});

test('Graph supports directed edges when requested', () => {
  const g = new Graph({ directed: true });
  g.addEdge('A', 'B');
  assert.equal(g.hasEdge('A', 'B'), true);
  assert.equal(g.hasEdge('B', 'A'), false);
  assert.equal(g.edgeCount(), 1);
});

test('Graph.bfs returns deterministic breadth-first order and parent map', () => {
  const g = new Graph();
  g.addEdge('A', 'B');
  g.addEdge('A', 'C');
  g.addEdge('B', 'D');
  g.addEdge('C', 'E');

  const result = g.bfs('A');
  assert.deepEqual(result.order, ['A', 'B', 'C', 'D', 'E']);
  assert.equal(result.parents.get('A'), null);
  assert.equal(result.parents.get('D'), 'B');
  assert.equal(result.parents.get('E'), 'C');
});

test('Graph.dfs returns deterministic depth-first order', () => {
  const g = new Graph();
  g.addEdge('A', 'B');
  g.addEdge('A', 'C');
  g.addEdge('B', 'D');
  g.addEdge('C', 'E');

  assert.deepEqual(g.dfs('A'), ['A', 'B', 'D', 'C', 'E']);
});

test('Graph traversal on unknown start is empty', () => {
  const g = new Graph();
  assert.deepEqual(g.bfs('missing').order, []);
  assert.deepEqual(g.dfs('missing'), []);
});
