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

test('GET /api/catalog/algorithms returns the v0.1 catalog sorted by algorithm', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/catalog/algorithms');
    assert.equal(res.status, 200);
    assert.equal(res.body.count, 8);
    assert.deepEqual(
      res.body.algorithms.map((entry) => entry.algorithm),
      ['3DES', 'AES-128', 'AES-256', 'MD5', 'RSA-1024', 'RSA-2048', 'SHA-1', 'SHA-256'],
    );
  } finally {
    await ctx.close();
  }
});

test('GET /api/catalog/algorithms?q=MD5 exposes binary-search metadata', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/catalog/algorithms?q=MD5');
    assert.equal(res.status, 200);
    assert.equal(res.body.query.exactMatch.algorithm, 'MD5');
    assert.equal(res.body.query.search.algorithm, 'binary-search');
    assert.equal(res.body.query.search.index, 3);
  } finally {
    await ctx.close();
  }
});

test('GET /api/catalog/algorithms/:name returns one catalog entry or 404', async () => {
  const ctx = await withServer(createApp);
  try {
    const ok = await ctx.fetch('/api/catalog/algorithms/RSA-1024');
    assert.equal(ok.status, 200);
    assert.equal(ok.body.algorithm.algorithm, 'RSA-1024');
    assert.equal(ok.body.search.algorithm, 'binary-search');

    const missing = await ctx.fetch('/api/catalog/algorithms/NOPE');
    assert.equal(missing.status, 404);
    assert.match(missing.body.message, /not present/);
  } finally {
    await ctx.close();
  }
});

test('GET /api/catalog/algorithms exposes family, keySize, quantumRisk, classicalRisk on every entry', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/catalog/algorithms');
    assert.equal(res.status, 200);
    for (const entry of res.body.algorithms) {
      assert.ok('family' in entry, `${entry.algorithm} missing family`);
      assert.ok('keySize' in entry, `${entry.algorithm} missing keySize`);
      assert.ok('quantumRisk' in entry, `${entry.algorithm} missing quantumRisk`);
      assert.ok('classicalRisk' in entry, `${entry.algorithm} missing classicalRisk`);
    }
  } finally {
    await ctx.close();
  }
});

test('GET /api/catalog/algorithms/:name returns the new fields for a single entry', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/catalog/algorithms/AES-256');
    assert.equal(res.status, 200);
    const a = res.body.algorithm;
    assert.equal(a.algorithm, 'AES-256');
    assert.equal(a.family, 'AES');
    assert.equal(a.keySize, 256);
    assert.equal(a.quantumRisk, 'reduced');
    assert.equal(a.classicalRisk, 'info');
  } finally {
    await ctx.close();
  }
});

test('GET /api/catalog/algorithms?q=MD5 surfaces quantumRisk on the exactMatch', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/catalog/algorithms?q=MD5');
    assert.equal(res.status, 200);
    assert.equal(res.body.query.exactMatch.quantumRisk, 'vulnerable');
    assert.equal(res.body.query.exactMatch.classicalRisk, 'critical');
  } finally {
    await ctx.close();
  }
});
