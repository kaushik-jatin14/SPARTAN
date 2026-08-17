'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { MinHeap } = require('../../src/dsa/minHeap');

test('MinHeap inserts, peeks, and extracts values in priority order', () => {
  const h = new MinHeap();
  assert.equal(h.isEmpty(), true);
  assert.equal(h.insert(5), 1);
  h.insert(2);
  h.insert(9);
  h.insert(1);

  assert.equal(h.peek(), 1);
  assert.deepEqual([h.extractMin(), h.extractMin(), h.extractMin(), h.extractMin()], [1, 2, 5, 9]);
  assert.equal(h.extractMin(), undefined);
  assert.equal(h.isEmpty(), true);
});

test('MinHeap supports custom comparators for priority-queue behavior', () => {
  const h = new MinHeap((a, b) => a.priority - b.priority);
  h.insert({ id: 'low', priority: 3 });
  h.insert({ id: 'high', priority: 1 });
  h.insert({ id: 'medium', priority: 2 });

  assert.equal(h.extractMin().id, 'high');
  assert.equal(h.extractMin().id, 'medium');
  assert.equal(h.extractMin().id, 'low');
});

test('MinHeap.heapify builds a valid heap without mutating input', () => {
  const input = [7, 3, 5, 1, 9, 2];
  const h = MinHeap.heapify(input);
  assert.deepEqual(input, [7, 3, 5, 1, 9, 2]);
  assert.deepEqual(
    Array.from({ length: input.length }, () => h.extractMin()),
    [1, 2, 3, 5, 7, 9],
  );
});
