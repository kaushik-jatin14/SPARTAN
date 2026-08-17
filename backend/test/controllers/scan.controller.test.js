'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { createApp } = require('../../src/app');

// Boot the Express app on an ephemeral port and return a tiny client + close fn.
async function withServer(appFn) {
  const app = appFn();
  const server = app.listen(0);
  await new Promise((resolve) => server.on('listening', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  return {
    base,
    async fetch(path, init = {}) {
      const res = await fetch(base + path, init);
      let body = null;
      const text = await res.text();
      try {
        body = text ? JSON.parse(text) : null;
      } catch (_e) {
        body = text;
      }
      return { status: res.status, headers: res.headers, body };
    },
    close() {
      return new Promise((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve())),
      );
    },
  };
}

const VALID_BODY = {
  target: 'demo.example',
  observations: [
    { algorithm: 'RSA-1024', evidence: 'demo certificate observation' },
    { algorithm: 'AES-256', evidence: 'demo cipher observation' },
    { algorithm: 'BLAKE3', evidence: 'unknown algorithm observation' },
  ],
};

test('POST /api/scan with a valid body returns 200 and the AnalysisReport', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/scan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(VALID_BODY),
    });
    assert.equal(res.status, 200);
    const r = res.body;
    assert.equal(r.target, 'demo.example');
    assert.equal(r.counts.total, 3);
    assert.equal(r.counts.bySeverity.critical, 1); // RSA-1024
    assert.equal(r.counts.bySeverity.info, 2); // AES-256 + unknown BLAKE3
    assert.deepEqual(r.algorithms.slice().sort(), ['AES-256', 'RSA-1024', 'unknown']);
    assert.equal(r.findings[0].severity, 'critical');
    assert.equal(r.findings[0].algorithm, 'RSA-1024');
    assert.ok(r.topPriority);
    assert.equal(r.topPriority.algorithm, 'RSA-1024');
    assert.equal(r.risk.model, 'severity-average-v1');
    assert.equal(r.risk.score, 33);
    assert.equal(r.risk.level, 'low');
    assert.equal(r.risk.uniqueAlgorithmCount, 3);
  } finally {
    await ctx.close();
  }
});

test('POST /api/scan with empty observations returns an empty report', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/scan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target: 't', observations: [] }),
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.counts.total, 0);
    assert.equal(res.body.findings.length, 0);
    assert.equal(res.body.algorithms.length, 0);
    assert.equal(res.body.topPriority, null);
    assert.equal(res.body.risk.score, 0);
    assert.equal(res.body.risk.level, 'info');
  } finally {
    await ctx.close();
  }
});

test('POST /api/scan with missing target returns 400', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/scan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ observations: [] }),
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'HttpError');
    assert.match(res.body.message, /target/);
  } finally {
    await ctx.close();
  }
});

test('POST /api/scan with empty target returns 400', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/scan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target: '', observations: [] }),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /non-empty/);
  } finally {
    await ctx.close();
  }
});

test('POST /api/scan with missing observations returns 400', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/scan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target: 't' }),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /observations/);
  } finally {
    await ctx.close();
  }
});

test('POST /api/scan with non-array observations returns 400', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/scan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target: 't', observations: 'nope' }),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /array/);
  } finally {
    await ctx.close();
  }
});

test('POST /api/scan with non-object body returns 400', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/scan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify([1, 2, 3]),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /object/);
  } finally {
    await ctx.close();
  }
});

test('POST /api/scan with malformed observation returns 400', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/scan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        target: 't',
        observations: [{ algorithm: 'AES-128' }, { algorithm: 123 }],
      }),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /observations\[1\]/);
  } finally {
    await ctx.close();
  }
});

test('GET /api/health still works after Step 6 changes', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.service, 'spartan-backend');
  } finally {
    await ctx.close();
  }
});

test('POST /api/analyze still works after Step 6 changes (existing endpoint unaffected)', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        target: 'host:example.com',
        items: [{ algorithm: 'RSA-1024', severity: 'critical' }],
      }),
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.counts.total, 1);
    assert.equal(res.body.findings[0].algorithm, 'RSA-1024');
    assert.equal(res.body.findings[0].severity, 'critical');
  } finally {
    await ctx.close();
  }
});
