'use strict';

/**
 * End-to-end smoke test for the SPARTAN backend.
 *
 * Boots the Express app on an ephemeral port and exercises every public
 * endpoint, including validation paths. Exits 0 on success, non-zero on
 * any failure. Designed for CI, demos, and "does it still work after I
 * pulled and reinstalled?" verification.
 *
 * Usage:
 *   cd backend && npm run smoke
 */

const { createApp } = require('../src/app');

const results = [];
let failures = 0;

function record(name, ok, detail) {
  results.push({ name, ok, detail });
  if (!ok) failures += 1;
  const tag = ok ? '✓' : '✗';
  const line = `  ${tag} ${name}${detail ? ' — ' + detail : ''}`;
  // eslint-disable-next-line no-console
  console.log(line);
}

async function check(name, fn) {
  try {
    const detail = await fn();
    record(name, true, detail);
  } catch (err) {
    record(name, false, err && err.message ? err.message : String(err));
  }
}

async function fetchJson(base, path, init) {
  const res = await fetch(base + path, init);
  let body = null;
  const text = await res.text();
  try {
    body = text ? JSON.parse(text) : null;
  } catch (_e) {
    body = text;
  }
  return { status: res.status, body };
}

async function main() {
  const app = createApp();
  const server = app.listen(0);
  await new Promise((resolve) => server.on('listening', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  // eslint-disable-next-line no-console
  console.log(`SPARTAN smoke test against ${base}\n`);

  await check('GET /api/health returns 200', async () => {
    const r = await fetchJson(base, '/api/health');
    if (r.status !== 200) throw new Error(`status ${r.status}`);
    if (r.body.status !== 'ok') throw new Error('status != ok');
    return `${r.body.service} v${r.body.version} (${r.body.env})`;
  });

  await check('GET / returns 200', async () => {
    const r = await fetchJson(base, '/');
    if (r.status !== 200) throw new Error(`status ${r.status}`);
    if (!r.body.message) throw new Error('no message');
    return r.body.message;
  });

  await check('POST /api/scan valid body returns 200 + AnalysisReport', async () => {
    const r = await fetchJson(base, '/api/scan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        target: 'smoke.example',
        observations: [
          { algorithm: 'RSA-1024' },
          { algorithm: 'AES-256' },
          { algorithm: 'MD5' },
          { algorithm: 'BLAKE3' },
        ],
      }),
    });
    if (r.status !== 200) throw new Error(`status ${r.status}`);
    if (r.body.counts.total !== 4) throw new Error(`total=${r.body.counts.total}`);
    if (r.body.counts.bySeverity.critical !== 2) throw new Error('expected 2 critical');
    if (!r.body.topPriority) throw new Error('no topPriority');
    return `total=4 critical=2 info=2 topPriority=${r.body.topPriority.algorithm}`;
  });

  await check('POST /api/scan invalid (no target) returns 400', async () => {
    const r = await fetchJson(base, '/api/scan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ observations: [] }),
    });
    if (r.status !== 400) throw new Error(`status ${r.status}`);
    if (!r.body.message) throw new Error('no error message');
    return r.body.message;
  });

  await check('POST /api/scan invalid (malformed observation) returns 400', async () => {
    const r = await fetchJson(base, '/api/scan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        target: 't',
        observations: [{ algorithm: 'AES-128' }, { algorithm: 123 }],
      }),
    });
    if (r.status !== 400) throw new Error(`status ${r.status}`);
    if (!/observations\[1\]/.test(r.body.message)) throw new Error('no index in message');
    return r.body.message;
  });

  await check('POST /api/scan OPTIONS preflight is handled', async () => {
    // Browsers from a different origin send an OPTIONS preflight before
    // POSTing. We verify the cors middleware answers it with the right
    // headers so the dashboard can call the API from a non-localhost host.
    const res = await fetch(base + '/api/scan', {
      method: 'OPTIONS',
      headers: {
        origin: 'http://localhost:5173',
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type',
      },
    });
    if (res.status >= 400) throw new Error(`status ${res.status}`);
    const allowOrigin = res.headers.get('access-control-allow-origin');
    if (!allowOrigin) throw new Error('no access-control-allow-origin');
    return `allow-origin=${allowOrigin}`;
  });

  await check('POST /api/scan empty body returns 400', async () => {
    const r = await fetchJson(base, '/api/scan', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    });
    if (r.status !== 400) throw new Error(`status ${r.status}`);
    if (!/target/.test(r.body.message)) throw new Error('expected target message');
    return r.body.message;
  });

  await check('POST /api/analyze still works', async () => {
    const r = await fetchJson(base, '/api/analyze', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        target: 'host:example.com',
        items: [{ algorithm: 'RSA-1024', severity: 'critical' }],
      }),
    });
    if (r.status !== 200) throw new Error(`status ${r.status}`);
    if (r.body.counts.total !== 1) throw new Error('expected total=1');
    return 'total=1';
  });

  await check('GET /api/catalog/algorithms returns catalog', async () => {
    const r = await fetchJson(base, '/api/catalog/algorithms?q=MD5');
    if (r.status !== 200) throw new Error(`status ${r.status}`);
    if (r.body.count < 8) throw new Error(`count=${r.body.count}`);
    if (r.body.query.exactMatch.algorithm !== 'MD5') throw new Error('MD5 exact match missing');
    return `count=${r.body.count} q=MD5 index=${r.body.query.search.index}`;
  });

  await check('GET /api/dsa/demo returns DSA walkthrough', async () => {
    const r = await fetchJson(base, '/api/dsa/demo');
    if (r.status !== 200) throw new Error(`status ${r.status}`);
    if (r.body.scope !== 'safe-local-structured-observation-demo') throw new Error('bad scope');
    if (r.body.report.counts.total !== 4) throw new Error(`total=${r.body.report.counts.total}`);
    if (r.body.dsa.binarySearch.found !== 'MD5') throw new Error('binary search demo failed');
    return `risk=${r.body.report.risk.score} graph=${r.body.dsa.graph.vertices.length}v`;
  });

  await check('GET /api/does-not-exist returns 404', async () => {
    const r = await fetchJson(base, '/api/does-not-exist');
    if (r.status !== 404) throw new Error(`status ${r.status}`);
    if (!r.body.error) throw new Error('no error key');
    return r.body.error;
  });

  await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));

  // eslint-disable-next-line no-console
  console.log(`\n${results.length - failures}/${results.length} checks passed`);
  process.exitCode = failures === 0 ? 0 : 1;
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Smoke test crashed:', err);
  process.exitCode = 1;
});
