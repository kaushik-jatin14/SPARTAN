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
  target: 'host:example.com',
  items: [
    { algorithm: 'RSA-1024', severity: 'critical', message: 'weak RSA' },
    { algorithm: 'MD5', severity: 'high' },
    { algorithm: 'AES-128', severity: 'info' },
  ],
};

test('POST /api/analyze with a valid body returns 200 and the AnalysisReport', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(VALID_BODY),
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type').includes('application/json'), true);

    const r = res.body;
    assert.equal(r.target, 'host:example.com');
    assert.equal(r.counts.total, 3);
    assert.deepEqual(r.algorithms.slice().sort(), ['AES-128', 'MD5', 'RSA-1024']);
    // Most severe first.
    assert.equal(r.findings[0].severity, 'critical');
    assert.equal(r.findings[0].algorithm, 'RSA-1024');
    assert.ok(r.topPriority);
    assert.equal(r.topPriority.algorithm, 'RSA-1024');
    assert.equal(r.risk.model, 'severity-average-v1');
    assert.equal(r.risk.score, 57);
    assert.equal(r.risk.level, 'medium');
    assert.deepEqual(r.risk.priorityQueue, [r.findings[0].id, r.findings[1].id, r.findings[2].id]);
  } finally {
    await ctx.close();
  }
});

test('POST /api/analyze with empty items array returns a well-formed empty report', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target: 't', items: [] }),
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

test('POST /api/analyze with missing target returns 400', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ items: [] }),
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.error, 'HttpError');
    assert.match(res.body.message, /target/);
  } finally {
    await ctx.close();
  }
});

test('POST /api/analyze with non-string target returns 400', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target: 123, items: [] }),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /target/);
  } finally {
    await ctx.close();
  }
});

test('POST /api/analyze with missing items returns 400', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target: 't' }),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /items/);
  } finally {
    await ctx.close();
  }
});

test('POST /api/analyze with non-array items returns 400', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target: 't', items: 'nope' }),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /items/);
  } finally {
    await ctx.close();
  }
});

test('POST /api/analyze with non-object body returns 400', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/analyze', {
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

test('POST /api/analyze with bad severity returns 400', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        target: 't',
        items: [{ algorithm: 'AES-128', severity: 'urgent' }],
      }),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /severity/);
  } finally {
    await ctx.close();
  }
});

test('POST /api/analyze with non-object item returns 400', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        target: 't',
        items: [{ algorithm: 'AES-128', severity: 'info' }, 'oops'],
      }),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /items\[1\]/);
  } finally {
    await ctx.close();
  }
});

test('GET /api/health still works after Step 4 changes', async () => {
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

test('POST /api/analyze with oversized target returns 400', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target: 'a'.repeat(513), items: [] }),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /target/);
  } finally {
    await ctx.close();
  }
});
