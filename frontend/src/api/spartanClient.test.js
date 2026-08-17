// Lightweight Node-side tests for spartanClient's pure helpers and
// error-shape contract. The full live-path probe lives in
// `backend/scripts/smoke.js`, which boots the real backend on an
// ephemeral port and exercises every endpoint.

import test from 'node:test';
import assert from 'node:assert/strict';

const { __testing } = await import('../api/spartanClient.js');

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
