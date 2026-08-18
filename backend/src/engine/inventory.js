'use strict';

/**
 * SPARTAN inventory store — v0.1.
 *
 * A deliberately small, in-memory registry of registered cryptographic
 * assets. There is no database; the store lives in the backend process and
 * survives browser refreshes as long as the backend keeps running. Process
 * restart resets the store back to the seeded demo entries.
 *
 * Each asset shape (the public contract exposed via the API):
 *   {
 *     id:           string,    // stable id, e.g. 'asset-<n>' or 'seed-<n>'
 *     target:       string,    // unique asset identifier
 *     type:         string,    // human-friendly classification
 *     algorithms:   string[],  // observed algorithm names
 *     registeredAt: string     // ISO timestamp
 *   }
 *
 * The store is encapsulated behind a small set of pure functions so
 * controllers and tests can exercise it without going through HTTP.
 */

const MAX_ASSETS = 1000;
const MAX_ALG_LEN = 128;
const MAX_TARGET_LEN = 512;
const MAX_TYPE_LEN = 128;

const SEED_ASSETS = Object.freeze([
  Object.freeze({
    target: 'host:example.com',
    type: 'Domain / TLS Host',
    algorithms: Object.freeze(['RSA-1024', 'AES-256', 'MD5']),
  }),
  Object.freeze({
    target: 'lib:openssl-1.0.1',
    type: 'Software Dependency',
    algorithms: Object.freeze(['3DES', 'SHA-1']),
  }),
  Object.freeze({
    target: 'cert:internal-ca.crt',
    type: 'Certificate Asset',
    algorithms: Object.freeze(['RSA-2048', 'SHA-256']),
  }),
]);

// Process-wide store. Kept behind functions so callers cannot mutate it
// directly and so tests can reset it via _resetForTests().
const _assets = [];
let _nextSeq = 1;

function _nowIso() {
  return new Date().toISOString();
}

function _nextId() {
  const id = `asset-${_nextSeq}`;
  _nextSeq += 1;
  return id;
}

function _seed() {
  if (_assets.length > 0) return;
  for (const seed of SEED_ASSETS) {
    _assets.push(
      Object.freeze({
        id: `seed-${_nextSeq}`,
        target: seed.target,
        type: seed.type,
        algorithms: Object.freeze(seed.algorithms.slice()),
        registeredAt: _nowIso(),
      }),
    );
    _nextSeq += 1;
  }
}

function _publicShape(entry) {
  return {
    id: entry.id,
    target: entry.target,
    type: entry.type,
    algorithms: entry.algorithms.slice(),
    registeredAt: entry.registeredAt,
  };
}

function _normalizeAlgorithms(input) {
  if (input === undefined || input === null) return [];
  if (!Array.isArray(input)) {
    throw new TypeError('Field "algorithms" must be an array of strings.');
  }
  const seen = new Set();
  const out = [];
  for (let i = 0; i < input.length; i += 1) {
    const a = input[i];
    if (typeof a !== 'string') {
      throw new TypeError(`algorithms[${i}] must be a string.`);
    }
    const trimmed = a.trim();
    if (trimmed.length === 0) {
      throw new RangeError(`algorithms[${i}] must be a non-empty string.`);
    }
    if (trimmed.length > MAX_ALG_LEN) {
      throw new RangeError(`algorithms[${i}] must be at most ${MAX_ALG_LEN} characters.`);
    }
    if (!seen.has(trimmed)) {
      seen.add(trimmed);
      out.push(trimmed);
    }
  }
  return out;
}

function _validateAddInput(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }
  const { target, type, algorithms } = body;

  if (typeof target !== 'string') {
    return { ok: false, error: 'Field "target" must be a string.' };
  }
  const trimmedTarget = target.trim();
  if (trimmedTarget.length === 0) {
    return { ok: false, error: 'Field "target" must be a non-empty string.' };
  }
  if (trimmedTarget.length > MAX_TARGET_LEN) {
    return {
      ok: false,
      error: `Field "target" must be at most ${MAX_TARGET_LEN} characters.`,
    };
  }

  if (type !== undefined && type !== null) {
    if (typeof type !== 'string') {
      return { ok: false, error: 'Field "type" must be a string when provided.' };
    }
    const trimmedType = type.trim();
    if (trimmedType.length === 0) {
      return { ok: false, error: 'Field "type" must be a non-empty string when provided.' };
    }
    if (trimmedType.length > MAX_TYPE_LEN) {
      return {
        ok: false,
        error: `Field "type" must be at most ${MAX_TYPE_LEN} characters.`,
      };
    }
  }

  let normalized;
  try {
    normalized = _normalizeAlgorithms(algorithms);
  } catch (err) {
    return { ok: false, error: err.message };
  }

  return { ok: true, value: { target: trimmedTarget, type, algorithms: normalized } };
}

/**
 * Return a stable, public snapshot of every registered asset.
 * Sorted by registeredAt ascending so the demo seeds stay first; newly added
 * assets appear at the end in insertion order.
 */
function list() {
  _seed();
  return _assets.map(_publicShape);
}

function size() {
  _seed();
  return _assets.length;
}

function hasTarget(target) {
  _seed();
  if (typeof target !== 'string') return false;
  return _assets.some((a) => a.target === target);
}

/**
 * Register a new asset. Throws RangeError on validation failure; the caller
 * is expected to translate that into an HttpError(400) at the controller
 * boundary.
 */
function add({ target, type, algorithms }) {
  _seed();

  if (_assets.length >= MAX_ASSETS) {
    throw new RangeError(`Inventory is at capacity (${MAX_ASSETS}). Remove an asset first.`);
  }

  const trimmedTarget = target.trim();
  if (_assets.some((a) => a.target === trimmedTarget)) {
    throw new RangeError(`An asset with target "${trimmedTarget}" is already registered.`);
  }

  const trimmedType = typeof type === 'string' && type.trim().length > 0 ? type.trim() : 'Custom Registered Asset';

  const entry = Object.freeze({
    id: _nextId(),
    target: trimmedTarget,
    type: trimmedType,
    algorithms: Object.freeze(algorithms.slice()),
    registeredAt: _nowIso(),
  });
  _assets.push(entry);
  return _publicShape(entry);
}

/**
 * Validate a candidate add input without mutating the store. Returns the
 * normalised value on success, or a {ok:false, error} object on failure.
 */
function validateAddInput(body) {
  return _validateAddInput(body);
}

// Exposed for tests only — resets the store back to the seeded demo state.
function _resetForTests() {
  _assets.length = 0;
  _nextSeq = 1;
  _seed();
}

module.exports = {
  list,
  size,
  hasTarget,
  add,
  validateAddInput,
  MAX_ASSETS,
  MAX_ALG_LEN,
  MAX_TARGET_LEN,
  MAX_TYPE_LEN,
  _resetForTests,
};
