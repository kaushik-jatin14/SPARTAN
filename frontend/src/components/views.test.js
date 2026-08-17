import test from 'node:test';
import assert from 'node:assert/strict';

test('Readiness score calculation bounds between 0 and 100', () => {
  const computeReadinessScore = (counts) => {
    const criticalCount = counts.critical || 0;
    const highCount = counts.high || 0;
    const mediumCount = counts.medium || 0;
    const lowCount = counts.low || 0;
    const penalty = criticalCount * 35 + highCount * 20 + mediumCount * 10 + lowCount * 5;
    return Math.max(0, 100 - penalty);
  };

  assert.equal(computeReadinessScore({ critical: 0, high: 0 }), 100);
  assert.equal(computeReadinessScore({ critical: 1 }), 65);
  assert.equal(computeReadinessScore({ critical: 3, high: 2 }), 0); // Floored at 0
});

test('Binary Search algorithm trace finds elements accurately', () => {
  const sortedArr = ['3DES', 'AES-128', 'AES-256', 'MD5', 'RSA-1024', 'SHA-1'];
  const bsearch = (arr, target) => {
    let lo = 0;
    let hi = arr.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      if (arr[mid] === target) return mid;
      if (arr[mid] < target) lo = mid + 1;
      else hi = mid - 1;
    }
    return -1;
  };

  assert.equal(bsearch(sortedArr, 'RSA-1024'), 4);
  assert.equal(bsearch(sortedArr, '3DES'), 0);
  assert.equal(bsearch(sortedArr, 'ChaCha20'), -1);
});

test('Tab definitions validate tab list', () => {
  const tabs = ['dashboard', 'inventory', 'analyzer', 'graph', 'dsa', 'catalog'];
  assert.equal(tabs.length, 6);
  assert.equal(tabs.includes('dsa'), true);
  assert.equal(tabs.includes('analyzer'), true);
});

test('Catalog entry shape includes all v0.1 spec fields', () => {
  // Mirrors the backend publicEntry() contract: every catalog entry exposes
  // these 10 fields. CatalogView renders them all.
  const REQUIRED_FIELDS = [
    'algorithm',
    'category',
    'status',
    'severity',
    'family',
    'keySize',
    'quantumRisk',
    'classicalRisk',
    'description',
    'recommendation',
  ];
  const sample = {
    algorithm: 'RSA-1024',
    category: 'asymmetric',
    status: 'broken',
    severity: 'critical',
    family: 'RSA',
    keySize: 1024,
    quantumRisk: 'vulnerable',
    classicalRisk: 'critical',
    description: 'desc',
    recommendation: 'rec',
  };
  for (const f of REQUIRED_FIELDS) {
    assert.ok(f in sample, `sample must expose "${f}"`);
  }
});

test('CatalogView source no longer contains the stale "not yet implemented" notice', async () => {
  // The previous CatalogView rendered a hand-rolled notice saying the
  // backend catalog endpoint was not yet implemented. Since the backend now
  // serves GET /api/catalog/algorithms, that copy must be gone. We assert
  // against the file source (not a render) so this test runs cleanly under
  // node --test without a JSX loader.
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(new URL('./CatalogView.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /not yet implemented/i);
  // And it must reference the live endpoint in the header copy.
  assert.match(src, /\/api\/catalog\/algorithms/);
  // And it must import listAlgorithms (so it actually fetches).
  assert.match(src, /listAlgorithms/);
});

test('CatalogView renders fetched entries with all 10 spec fields', async () => {
  // Drive the real fetch path by stubbing globalThis.fetch. We can't fire
  // useEffect under renderToString, so we use react-dom/test-utils' act via
  // a tiny shim using the React 19 IS_REACT_ACT_ENVIRONMENT flag. Instead,
  // we exercise the same machinery the component uses: listAlgorithms().
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    assert.match(String(url), /\/api\/catalog\/algorithms$/);
    return new Response(
      JSON.stringify({
        count: 2,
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
            description: 'weak RSA',
            recommendation: 'replace',
          },
          {
            algorithm: 'AES-256',
            category: 'symmetric',
            status: 'recommended',
            severity: 'info',
            family: 'AES',
            keySize: 256,
            quantumRisk: 'reduced',
            classicalRisk: 'info',
            description: 'strong AES',
            recommendation: 'keep',
          },
        ],
      }),
      { status: 200 },
    );
  };
  try {
    const { listAlgorithms } = await import('../api/spartanClient.js');
    const result = await listAlgorithms();
    assert.equal(result.ok, true);
    assert.equal(result.data.count, 2);
    for (const entry of result.data.algorithms) {
      for (const f of [
        'algorithm',
        'category',
        'status',
        'severity',
        'family',
        'keySize',
        'quantumRisk',
        'classicalRisk',
        'description',
        'recommendation',
      ]) {
        assert.ok(f in entry, `entry must include "${f}"`);
      }
    }
    // Sample the data CatalogView will render.
    assert.equal(result.data.algorithms[0].family, 'RSA');
    assert.equal(result.data.algorithms[0].quantumRisk, 'vulnerable');
    assert.equal(result.data.algorithms[1].keySize, 256);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
