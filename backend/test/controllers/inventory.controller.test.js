'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { createApp } = require('../../src/app');
const inventory = require('../../src/engine/inventory');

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

// The store is process-wide; reset before every test so GET assertions are
// deterministic and POSTs from earlier tests don't leak in.
test.beforeEach(() => {
  inventory._resetForTests();
});

test('GET /api/inventory returns the three seeded demo assets', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/inventory');
    assert.equal(res.status, 200);
    assert.equal(res.body.count, 3);
    assert.deepEqual(
      res.body.assets.map((a) => a.target),
      ['host:example.com', 'lib:openssl-1.0.1', 'cert:internal-ca.crt'],
    );
  } finally {
    await ctx.close();
  }
});

test('GET /api/inventory entries expose the full public shape', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/inventory');
    const asset = res.body.assets[0];
    for (const field of ['id', 'target', 'type', 'algorithms', 'registeredAt']) {
      assert.ok(field in asset, `asset must include "${field}"`);
    }
  } finally {
    await ctx.close();
  }
});

test('POST /api/inventory with a valid body returns 201 and the created asset', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/inventory', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        target: 'service:auth-api',
        type: 'Service Endpoint',
        algorithms: ['RSA-2048', 'AES-256'],
      }),
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.target, 'service:auth-api');
    assert.equal(res.body.type, 'Service Endpoint');
    assert.deepEqual(res.body.algorithms, ['RSA-2048', 'AES-256']);
    assert.match(res.body.id, /^asset-\d+$/);
  } finally {
    await ctx.close();
  }
});

test('POST /api/inventory without algorithms defaults to an empty list', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/inventory', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target: 'service:checkout' }),
    });
    assert.equal(res.status, 201);
    assert.deepEqual(res.body.algorithms, []);
    assert.equal(res.body.type, 'Custom Registered Asset');
  } finally {
    await ctx.close();
  }
});

test('POST /api/inventory persists the asset in the running backend', async () => {
  const ctx = await withServer(createApp);
  try {
    const create = await ctx.fetch('/api/inventory', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target: 'cert:new-leaf', algorithms: ['SHA-256'] }),
    });
    assert.equal(create.status, 201);

    const list = await ctx.fetch('/api/inventory');
    assert.equal(list.status, 200);
    assert.equal(list.body.count, 4);
    const targets = list.body.assets.map((a) => a.target);
    assert.ok(targets.includes('cert:new-leaf'));
  } finally {
    await ctx.close();
  }
});

test('POST /api/inventory persists across separate requests on the same server', async () => {
  // Same app instance, multiple HTTP requests: the in-memory store must
  // survive across them — this is the "browser refresh" property the user
  // cares about.
  const ctx = await withServer(createApp);
  try {
    await ctx.fetch('/api/inventory', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target: 'host:a.example.com' }),
    });
    await ctx.fetch('/api/inventory', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target: 'host:b.example.com', algorithms: ['AES-128'] }),
    });

    const list = await ctx.fetch('/api/inventory');
    const targets = list.body.assets.map((a) => a.target);
    assert.ok(targets.includes('host:a.example.com'));
    assert.ok(targets.includes('host:b.example.com'));
    assert.equal(list.body.count, 5);
  } finally {
    await ctx.close();
  }
});

test('POST /api/inventory with an empty target returns 400', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/inventory', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target: '' }),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /target/);
  } finally {
    await ctx.close();
  }
});

test('POST /api/inventory with non-string target returns 400', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/inventory', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target: 12345 }),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /target/);
  } finally {
    await ctx.close();
  }
});

test('POST /api/inventory with non-object body returns 400', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/inventory', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify([1, 2, 3]),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /JSON object/);
  } finally {
    await ctx.close();
  }
});

test('POST /api/inventory with non-array algorithms returns 400', async () => {
  const ctx = await withServer(createApp);
  try {
    const res = await ctx.fetch('/api/inventory', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target: 'service:x', algorithms: 'not-an-array' }),
    });
    assert.equal(res.status, 400);
    assert.match(res.body.message, /array/);
  } finally {
    await ctx.close();
  }
});

test('POST /api/inventory with a duplicate target returns 409', async () => {
  const ctx = await withServer(createApp);
  try {
    const first = await ctx.fetch('/api/inventory', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target: 'service:auth-api' }),
    });
    assert.equal(first.status, 201);

    const dup = await ctx.fetch('/api/inventory', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target: 'service:auth-api', algorithms: ['AES-256'] }),
    });
    assert.equal(dup.status, 409);
    assert.match(dup.body.message, /already registered/);
  } finally {
    await ctx.close();
  }
});
