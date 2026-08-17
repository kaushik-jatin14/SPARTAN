'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { createApp } = require('../../src/app');

async function withServer(appFn) {
  const app = appFn();
  const server = app.listen(0);
  await new Promise((resolve) => server.on('listening', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  return {
    async fetch(path, init = {}) {
      const res = await fetch(base + path, init);
      const text = await res.text();
      return { status: res.status, body: text ? JSON.parse(text) : null };
    },
    close() {
      return new Promise((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve())),
      );
    },
  };
}

test('GET /api/dsa/demo returns a safe structured-observation DSA walkthrough', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/dsa/demo');
    assert.equal(res.status, 200);
    assert.equal(res.body.scope, 'safe-local-structured-observation-demo');
    assert.equal(res.body.report.counts.total, 4);
    assert.equal(res.body.dsa.binarySearch.found, 'MD5');
    assert.deepEqual(
      res.body.dsa.minHeap.outputFindingIds,
      res.body.dsa.insertionSort.outputFindingIds,
    );
    assert.equal(res.body.dsa.graph.bfs[0], `target:${res.body.report.target}`);
    assert.equal(res.body.dsa.graph.dfs[0], `target:${res.body.report.target}`);
    assert.equal(res.body.dsa.deterministicRiskScoring.score, res.body.report.risk.score);
  } finally {
    await ctx.close();
  }
});
