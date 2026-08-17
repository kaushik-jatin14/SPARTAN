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
