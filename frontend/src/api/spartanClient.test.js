// Lightweight Node-side tests for spartanClient's pure helpers and
// error-shape contract. The full live-path probe lives in
// `backend/scripts/smoke.js`, which boots the real backend on an
// ephemeral port and exercises every endpoint.

import test from 'node:test';
import assert from 'node:assert/strict';

const spartanClient = await import('../api/spartanClient.js');
const { __testing, listAlgorithms, listInventory, addInventory } = spartanClient;

test('buildMessage prefers backend-provided message', () => {
  assert.equal(
    __testing.buildMessage(400, { message: 'Field "target" must be a string.' }),
    'Field "target" must be a string.',
  );
});

test('buildMessage falls back when no body is provided', () => {
  assert.match(__testing.buildMessage(500, null), /error/i);
  assert.match(__testing.buildMessage(0, null), /could not reach|reach/i);
  assert.match(__testing.buildMessage(404, null), /rejected/i);
});

test('resolveBaseUrl falls back to localhost default when env missing', () => {
  const url = __testing.resolveBaseUrl();
  assert.match(url, /^http:\/\/localhost:\d+/);
});

test('listAlgorithms returns ok with data on a 200 response', async () => {
  const fakeBody = {
    count: 1,
    algorithms: [
      {
        algorithm: 'RSA-1024',
        category: 'asymmetric',
        status: 'broken',
        severity: 'critical',
        family: 'RSA',
        keySize: 1024,
        quantumRisk: 'vulnerable',
        classicalRisk: 'critical',
        description: 'weak',
        recommendation: 'replace',
      },
    ],
  };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.match(String(url), /\/api\/catalog\/algorithms$/);
    return new Response(JSON.stringify(fakeBody), { status: 200 });
  };
  try {
    const result = await listAlgorithms();
    assert.equal(result.ok, true);
    assert.equal(result.data.count, 1);
    assert.equal(result.data.algorithms[0].algorithm, 'RSA-1024');
    assert.equal(result.data.algorithms[0].family, 'RSA');
    assert.equal(result.data.algorithms[0].quantumRisk, 'vulnerable');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('listAlgorithms returns ok:false with status on a non-2xx response', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ message: 'boom' }), { status: 500 });
  try {
    const result = await listAlgorithms();
    assert.equal(result.ok, false);
    assert.equal(result.error.status, 500);
    // Backend-provided message is preferred over the generic fallback.
    assert.equal(result.error.message, 'boom');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('listAlgorithms returns ok:false when fetch itself rejects (network down)', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new TypeError('network down');
  };
  try {
    const result = await listAlgorithms();
    assert.equal(result.ok, false);
    assert.equal(result.error.status, 0);
    assert.match(result.error.message, /could not reach|reach/i);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('listAlgorithms returns ok:false when response body is malformed', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ not: 'a catalog' }), { status: 200 });
  try {
    const result = await listAlgorithms();
    assert.equal(result.ok, false);
    assert.match(result.error.message, /malformed/i);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

// --- listInventory ---------------------------------------------------------

test('listInventory returns ok with data on a 200 response', async () => {
  const fakeBody = {
    count: 1,
    assets: [
      {
        id: 'asset-1',
        target: 'service:auth-api',
        type: 'Service Endpoint',
        algorithms: ['AES-256'],
        registeredAt: '2026-08-18T00:00:00.000Z',
      },
    ],
  };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.match(String(url), /\/api\/inventory$/);
    return new Response(JSON.stringify(fakeBody), { status: 200 });
  };
  try {
    const result = await listInventory();
    assert.equal(result.ok, true);
    assert.equal(result.data.count, 1);
    assert.equal(result.data.assets[0].target, 'service:auth-api');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('listInventory returns ok:false on a non-2xx response', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ message: 'Inventory is at capacity.' }), { status: 500 });
  try {
    const result = await listInventory();
    assert.equal(result.ok, false);
    assert.equal(result.error.status, 500);
    assert.match(result.error.message, /capacity/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('listInventory returns ok:false when fetch rejects (network down)', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new TypeError('network down');
  };
  try {
    const result = await listInventory();
    assert.equal(result.ok, false);
    assert.equal(result.error.status, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('listInventory returns ok:false when response body is malformed', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ not: 'an inventory' }), { status: 200 });
  try {
    const result = await listInventory();
    assert.equal(result.ok, false);
    assert.match(result.error.message, /malformed/i);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

// --- addInventory ----------------------------------------------------------

test('addInventory posts a JSON body and returns ok on 201', async () => {
  const fakeBody = {
    id: 'asset-7',
    target: 'service:checkout',
    type: 'Custom Registered Asset',
    algorithms: ['AES-256', 'SHA-256'],
    registeredAt: '2026-08-18T00:00:01.000Z',
  };
  const originalFetch = globalThis.fetch;
  let observed = null;
  globalThis.fetch = async (url, init) => {
    observed = { url: String(url), method: init && init.method, body: init && init.body };
    return new Response(JSON.stringify(fakeBody), { status: 201 });
  };
  try {
    const result = await addInventory({
      target: 'service:checkout',
      type: 'Custom Registered Asset',
      algorithms: ['AES-256', 'SHA-256'],
    });
    assert.equal(result.ok, true);
    assert.equal(result.data.id, 'asset-7');
    assert.equal(result.data.target, 'service:checkout');
    assert.equal(observed.url, 'http://localhost:3001/api/inventory');
    assert.equal(observed.method, 'POST');
    assert.equal(observed.body, JSON.stringify({
      target: 'service:checkout',
      type: 'Custom Registered Asset',
      algorithms: ['AES-256', 'SHA-256'],
    }));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('addInventory returns ok:false with the backend message on 400', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ message: 'Field "target" must be a non-empty string.' }), {
      status: 400,
    });
  try {
    const result = await addInventory({ target: '' });
    assert.equal(result.ok, false);
    assert.equal(result.error.status, 400);
    assert.match(result.error.message, /non-empty string/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('addInventory returns ok:false with the backend message on 409', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({ message: 'An asset with target "service:checkout" is already registered.' }),
      { status: 409 },
    );
  try {
    const result = await addInventory({ target: 'service:checkout' });
    assert.equal(result.ok, false);
    assert.equal(result.error.status, 409);
    assert.match(result.error.message, /already registered/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('addInventory returns ok:false when fetch rejects (network down)', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new TypeError('network down');
  };
  try {
    const result = await addInventory({ target: 'service:x' });
    assert.equal(result.ok, false);
    assert.equal(result.error.status, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('addInventory returns ok:false when response body is malformed', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ target: 'x' }), { status: 201 });
  try {
    const result = await addInventory({ target: 'x' });
    assert.equal(result.ok, false);
    assert.match(result.error.message, /malformed/i);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
