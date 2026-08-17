// Lightweight Node-side tests for spartanClient's pure helpers and
// error-shape contract. The full live-path probe lives in
// `backend/scripts/smoke.js`, which boots the real backend on an
// ephemeral port and exercises every endpoint.

import test from 'node:test';
import assert from 'node:assert/strict';

const spartanClient = await import('../api/spartanClient.js');
const { __testing, listAlgorithms } = spartanClient;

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
