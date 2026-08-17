'use strict';

/**
 * Binary search over a sorted array.
 *
 * The input MUST be sorted ascending under the same comparator / keyFn
 * used here. We do NOT sort inside the function — that would defeat the
 * O(log n) claim and confuse the viva explanation.
 *
 * Why binary search is meaningful in SPARTAN:
 *   The algorithm catalog is exposed in alphabetical order (we sort it
 *   before serving it). Binary search lets us look up an algorithm by
 *   name in O(log n) without paying for a separate hash map on the wire.
 *
 * Complexity:
 *   - Time:  O(log n)
 *   - Space: O(1) — three indices
 *
 * @template T
 * @param {Array<T>} arr          sorted ascending by `keyFn`
 * @param {*}        target       value to find
 * @param {(x:T)=>*} [keyFn]      identity by default
 * @returns {number} index of `target` in `arr`, or -1 if not found
 */
function bsearch(arr, target, keyFn) {
  if (!Array.isArray(arr) || arr.length === 0) return -1;
  const key = typeof keyFn === 'function' ? keyFn : (x) => x;
  let lo = 0;
  let hi = arr.length - 1;
  while (lo <= hi) {
    // Use >>> 0 so the midpoint can never overflow on huge arrays.
    const mid = (lo + hi) >>> 1;
    const k = key(arr[mid]);
    if (k === target) return mid;
    if (k < target) lo = mid + 1;
    else hi = mid - 1;
  }
  return -1;
}

module.exports = { bsearch };
