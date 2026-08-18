// Thin fetch wrapper for the SPARTAN backend.
//
// Contract:
//   scan(target, observations) -> Promise<Result>
//
// Result shape (discriminated union):
//   { ok: true,  data: AnalysisReport }
//   { ok: false, error: { message: string, status?: number } }
//
// We never throw — every failure becomes an {ok:false} result so the UI
// never sees raw stack traces or fetch internals.

const DEFAULT_BASE = 'http://localhost:3001';

function resolveBaseUrl() {
  // Vite injects import.meta.env.VITE_* at build time. Falls back to local dev.
  try {
    const fromEnv =
      typeof import.meta !== 'undefined' && import.meta.env
        ? import.meta.env.VITE_API_BASE_URL
        : undefined;
    if (typeof fromEnv === 'string' && fromEnv.length > 0) return fromEnv;
  } catch (_e) {
    // import.meta unavailable in non-module contexts (e.g. unit tests under node:test).
  }
  return DEFAULT_BASE;
}

/**
 * @typedef {object} Finding
 * @property {string} id
 * @property {string} target
 * @property {string} algorithm
 * @property {string} severity
 * @property {string} message
 * @property {unknown} evidence
 * @property {string|null} recommendation
 *
 * @typedef {object} AnalysisReport
 * @property {string} target
 * @property {{ total: number, bySeverity: Record<string, number> }} counts
 * @property {Finding[]} findings
 * @property {string[]} algorithms
 * @property {Finding|null} topPriority
 */

function buildMessage(status, body) {
  if (body && typeof body.message === 'string') return body.message;
  if (status === 0)
    return 'Could not reach the SPARTAN backend. Is it running on the configured port?';
  if (status >= 500) return 'The SPARTAN backend encountered an error. Please retry.';
  if (status >= 400) return 'The request was rejected by the SPARTAN backend.';
  return 'Unexpected response from the SPARTAN backend.';
}

/**
 * POST /api/scan
 * @param {string} target
 * @param {Array<{ algorithm: string, evidence?: unknown, message?: string, id?: string }>} observations
 * @returns {Promise<{ ok: true, data: AnalysisReport } | { ok: false, error: { message: string, status?: number } }>}
 */
export async function scan(target, observations) {
  const url = `${resolveBaseUrl().replace(/\/+$/, '')}/api/scan`;
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ target, observations }),
    });
  } catch (_err) {
    return { ok: false, error: { message: buildMessage(0, null), status: 0 } };
  }

  const text = await res.text();
  let body = null;
  try {
    if (text) body = JSON.parse(text);
  } catch (_e) {
    body = null;
  }

  if (!res.ok) {
    return {
      ok: false,
      error: {
        message: buildMessage(res.status, body),
        status: res.status,
      },
    };
  }

  return { ok: true, data: body };
}

/** GET /api/health — used to verify backend reachability on mount. */
export async function checkHealth() {
  const url = `${resolveBaseUrl().replace(/\/+$/, '')}/api/health`;
  try {
    const res = await fetch(url);
    if (!res.ok)
      return {
        ok: false,
        error: { message: `Health check returned ${res.status}`, status: res.status },
      };
    const body = await res.json();
    return { ok: true, data: body };
  } catch (_err) {
    return { ok: false, error: { message: buildMessage(0, null), status: 0 } };
  }
}

/**
 * @typedef {object} CatalogEntry
 * @property {string} algorithm
 * @property {string} category
 * @property {string} status
 * @property {string} severity
 * @property {string} family
 * @property {number|null} keySize
 * @property {string} quantumRisk
 * @property {string} classicalRisk
 * @property {string} description
 * @property {string} recommendation
 */

/**
 * @typedef {object} CatalogList
 * @property {number} count
 * @property {CatalogEntry[]} algorithms
 */

/**
 * GET /api/catalog/algorithms — fetch the v0.1 algorithm catalog.
 * @returns {Promise<{ ok: true, data: CatalogList } | { ok: false, error: { message: string, status?: number } }>}
 */
export async function listAlgorithms() {
  const url = `${resolveBaseUrl().replace(/\/+$/, '')}/api/catalog/algorithms`;
  let res;
  try {
    res = await fetch(url, { method: 'GET' });
  } catch (_err) {
    return { ok: false, error: { message: buildMessage(0, null), status: 0 } };
  }

  const text = await res.text();
  let body = null;
  try {
    if (text) body = JSON.parse(text);
  } catch (_e) {
    body = null;
  }

  if (!res.ok) {
    return {
      ok: false,
      error: {
        message: buildMessage(res.status, body),
        status: res.status,
      },
    };
  }

  if (!body || !Array.isArray(body.algorithms)) {
    return {
      ok: false,
      error: { message: 'Catalog response was malformed.' },
    };
  }

  return { ok: true, data: body };
}

/**
 * @typedef {object} InventoryAsset
 * @property {string} id
 * @property {string} target
 * @property {string} type
 * @property {string[]} algorithms
 * @property {string} registeredAt
 *
 * @typedef {object} InventoryList
 * @property {number} count
 * @property {InventoryAsset[]} assets
 */

/**
 * @typedef {object} InventoryAddInput
 * @property {string} target
 * @property {string} [type]
 * @property {string[]} [algorithms]
 */

/**
 * GET /api/inventory — fetch every registered asset from the backend.
 * @returns {Promise<{ ok: true, data: InventoryList } | { ok: false, error: { message: string, status?: number } }>}
 */
export async function listInventory() {
  const url = `${resolveBaseUrl().replace(/\/+$/, '')}/api/inventory`;
  let res;
  try {
    res = await fetch(url, { method: 'GET' });
  } catch (_err) {
    return { ok: false, error: { message: buildMessage(0, null), status: 0 } };
  }

  const text = await res.text();
  let body = null;
  try {
    if (text) body = JSON.parse(text);
  } catch (_e) {
    body = null;
  }

  if (!res.ok) {
    return {
      ok: false,
      error: {
        message: buildMessage(res.status, body),
        status: res.status,
      },
    };
  }

  if (!body || !Array.isArray(body.assets)) {
    return {
      ok: false,
      error: { message: 'Inventory response was malformed.' },
    };
  }

  return { ok: true, data: body };
}

/**
 * POST /api/inventory — register a new asset with the backend.
 * @param {InventoryAddInput} input
 * @returns {Promise<{ ok: true, data: InventoryAsset } | { ok: false, error: { message: string, status?: number } }>}
 */
export async function addInventory(input) {
  const url = `${resolveBaseUrl().replace(/\/+$/, '')}/api/inventory`;
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input || {}),
    });
  } catch (_err) {
    return { ok: false, error: { message: buildMessage(0, null), status: 0 } };
  }

  const text = await res.text();
  let body = null;
  try {
    if (text) body = JSON.parse(text);
  } catch (_e) {
    body = null;
  }

  if (!res.ok) {
    return {
      ok: false,
      error: {
        message: buildMessage(res.status, body),
        status: res.status,
      },
    };
  }

  if (!body || typeof body !== 'object' || typeof body.id !== 'string') {
    return {
      ok: false,
      error: { message: 'Inventory add response was malformed.' },
    };
  }

  return { ok: true, data: body };
}

export const __testing = { resolveBaseUrl, buildMessage };
