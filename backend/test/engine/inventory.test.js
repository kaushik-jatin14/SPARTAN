'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

// Each test must reset the in-memory store, since the store is process-wide
// and survives across tests in the same node --test run.
const inventory = require('../../src/engine/inventory');

test.beforeEach(() => {
  inventory._resetForTests();
});

test('list() returns the three seeded demo assets on first access', () => {
  const assets = inventory.list();
  assert.ok(Array.isArray(assets));
  assert.equal(assets.length, 3);

  const targets = assets.map((a) => a.target);
  assert.deepEqual(targets, [
    'host:example.com',
    'lib:openssl-1.0.1',
    'cert:internal-ca.crt',
  ]);
});

test('seeded assets expose the full public shape', () => {
  const [a] = inventory.list();
  for (const field of ['id', 'target', 'type', 'algorithms', 'registeredAt']) {
    assert.ok(field in a, `seeded asset missing "${field}"`);
  }
  assert.equal(typeof a.id, 'string');
  assert.equal(typeof a.target, 'string');
  assert.equal(typeof a.type, 'string');
  assert.ok(Array.isArray(a.algorithms));
  // ISO timestamp.
  assert.match(a.registeredAt, /^\d{4}-\d{2}-\d{2}T/);
});

test('size() reports the seeded count', () => {
  assert.equal(inventory.size(), 3);
});

test('hasTarget() recognises seeded targets and rejects unknown ones', () => {
  assert.equal(inventory.hasTarget('host:example.com'), true);
  assert.equal(inventory.hasTarget('lib:openssl-1.0.1'), true);
  assert.equal(inventory.hasTarget('cert:internal-ca.crt'), true);
  assert.equal(inventory.hasTarget('host:not-in-inventory'), false);
  assert.equal(inventory.hasTarget(''), false);
  assert.equal(inventory.hasTarget(null), false);
  assert.equal(inventory.hasTarget(undefined), false);
});

test('add() appends a new asset and returns the public shape', () => {
  const before = inventory.size();
  const created = inventory.add({
    target: 'service:auth-api',
    type: 'Custom Registered Asset',
    algorithms: ['RSA-2048', 'AES-256'],
  });
  assert.equal(inventory.size(), before + 1);

  for (const field of ['id', 'target', 'type', 'algorithms', 'registeredAt']) {
    assert.ok(field in created);
  }
  assert.equal(created.target, 'service:auth-api');
  assert.equal(created.type, 'Custom Registered Asset');
  assert.deepEqual(created.algorithms, ['RSA-2048', 'AES-256']);
  // New id should not collide with a seeded id.
  assert.match(created.id, /^asset-\d+$/);
});

test('add() defaults type to "Custom Registered Asset" when omitted', () => {
  const created = inventory.add({ target: 'service:checkout', algorithms: ['AES-256'] });
  assert.equal(created.type, 'Custom Registered Asset');
});

test('add() persists across calls (in-memory) until the process restarts', () => {
  const a = inventory.add({ target: 'host:a.example.com', algorithms: ['AES-128'] });
  const b = inventory.add({ target: 'host:b.example.com', algorithms: ['SHA-256'] });

  const all = inventory.list();
  const targets = all.map((x) => x.target);
  assert.ok(targets.includes(a.target));
  assert.ok(targets.includes(b.target));
  // Seeded assets are still there.
  assert.equal(targets.length, 3 + 2);
  // Newest additions appear at the tail in insertion order.
  assert.equal(targets[targets.length - 1], b.target);
  assert.equal(targets[targets.length - 2], a.target);
});

test('add() rejects a duplicate target with a RangeError', () => {
  inventory.add({ target: 'service:auth-api', algorithms: ['AES-256'] });
  assert.throws(
    () => inventory.add({ target: 'service:auth-api', algorithms: ['RSA-2048'] }),
    (err) => err instanceof RangeError && /already registered/i.test(err.message),
  );
});

test('validateAddInput accepts a well-formed body and normalises algorithms', () => {
  const result = inventory.validateAddInput({
    target: 'service:auth-api',
    type: 'Service',
    algorithms: ['  AES-256  ', 'AES-256', 'RSA-2048'],
  });
  assert.equal(result.ok, true);
  assert.equal(result.value.target, 'service:auth-api');
  // Whitespace trimmed, duplicates collapsed.
  assert.deepEqual(result.value.algorithms, ['AES-256', 'RSA-2048']);
});

test('validateAddInput accepts an empty body (algorithms default to [])', () => {
  const result = inventory.validateAddInput({ target: 'service:empty' });
  assert.equal(result.ok, true);
  assert.deepEqual(result.value.algorithms, []);
});

test('validateAddInput rejects non-object bodies', () => {
  assert.equal(inventory.validateAddInput(null).ok, false);
  assert.equal(inventory.validateAddInput('oops').ok, false);
  assert.equal(inventory.validateAddInput([1, 2]).ok, false);
});

test('validateAddInput rejects missing or empty target', () => {
  assert.equal(inventory.validateAddInput({}).ok, false);
  assert.equal(inventory.validateAddInput({ target: '' }).ok, false);
  assert.equal(inventory.validateAddInput({ target: '   ' }).ok, false);
  assert.equal(inventory.validateAddInput({ target: 123 }).ok, false);
});

test('validateAddInput rejects over-long target', () => {
  const target = 'a'.repeat(inventory.MAX_TARGET_LEN + 1);
  const result = inventory.validateAddInput({ target });
  assert.equal(result.ok, false);
  assert.match(result.error, /at most/);
});

test('validateAddInput rejects empty/whitespace-only type when provided', () => {
  assert.equal(inventory.validateAddInput({ target: 'service:x', type: '' }).ok, false);
  assert.equal(inventory.validateAddInput({ target: 'service:x', type: '   ' }).ok, false);
});

test('validateAddInput rejects non-string algorithm entries', () => {
  const result = inventory.validateAddInput({ target: 'service:x', algorithms: [1, 'AES-256'] });
  assert.equal(result.ok, false);
  assert.match(result.error, /must be a string/);
});

test('validateAddInput rejects over-long algorithm name', () => {
  const longAlg = 'A'.repeat(inventory.MAX_ALG_LEN + 1);
  const result = inventory.validateAddInput({ target: 'service:x', algorithms: [longAlg] });
  assert.equal(result.ok, false);
  assert.match(result.error, /at most/);
});

test('add() throws RangeError on over-capacity (defensive guard)', () => {
  // _resetForTests re-seeds the demo entries, so the initial size is 3.
  // Fill until the next add would trip the cap.
  const initial = inventory.size();
  const remaining = inventory.MAX_ASSETS - initial;
  for (let i = 0; i < remaining; i += 1) {
    inventory.add({ target: `service:bulk-${i}`, algorithms: ['AES-128'] });
  }
  assert.equal(inventory.size(), inventory.MAX_ASSETS, 'should be exactly at cap');
  // One more add must trip the cap.
  assert.throws(
    () => inventory.add({ target: 'service:one-more', algorithms: ['AES-128'] }),
    (err) => err instanceof RangeError && /capacity/i.test(err.message),
  );
});
