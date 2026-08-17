'use strict';

const { compareSeverity, SEVERITIES } = require('./severity');
const { MinHeap } = require('../dsa/minHeap');

/**
 * Rank findings by severity using a stable insertion sort.
 *
 * Why insertion sort?
 *   - O(n²) worst case, but n is small (findings per target is bounded).
 *   - STABLE: equal-severity items preserve their relative order, which
 *     matters for reproducibility in a demonstration.
 *   - Easy to walk through on a whiteboard for a university evaluation.
 *
 * Complexity:
 *   - Time:  O(n²) worst case, O(n) on already-sorted input.
 *   - Space: O(1) extra (in-place).
 *
 * @param {import('./finding').Finding[]} findings
 * @returns {import('./finding').Finding[]} NEW array, sorted by severity desc
 *          (most severe first). Does not mutate the input.
 */
function rankBySeverity(findings) {
  const out = Array.isArray(findings) ? findings.slice() : [];
  // Insertion sort with the severity comparator.
  for (let i = 1; i < out.length; i += 1) {
    const current = out[i];
    let j = i - 1;
    while (j >= 0 && compareSeverity(current, out[j]) < 0) {
      out[j + 1] = out[j];
      j -= 1;
    }
    out[j + 1] = current;
  }
  return out;
}

/**
 * Bucket findings by severity, preserving sorted-by-severity order within
 * each bucket. Uses a Map<string, Finding[]> as the bucketing hash map.
 *
 * Time:  O(n) — one pass.
 * Space: O(n) — n bucket references.
 */
function groupBySeverity(findings) {
  const buckets = new Map();
  for (const sev of Object.values(SEVERITIES)) {
    buckets.set(sev, []);
  }
  for (const f of findings) {
    const list = buckets.get(f.severity);
    if (list) list.push(f);
  }
  return buckets;
}

/**
 * Highest-priority (most severe) finding, or null if `findings` is empty.
 * Avoids a full sort: scans once and tracks the minimum severity rank.
 *
 * Time:  O(n).
 * Space: O(1).
 */
function topPriority(findings) {
  if (!Array.isArray(findings) || findings.length === 0) return null;
  let best = findings[0];
  for (let i = 1; i < findings.length; i += 1) {
    if (compareSeverity(findings[i], best) < 0) {
      best = findings[i];
    }
  }
  return best;
}

/**
 * Rank findings by severity using a MinHeap as a real priority queue.
 *
 * This is the heap-equivalent of `rankBySeverity`: insert every finding
 * into a MinHeap keyed by severity (most severe first on extract), then
 * extract-min repeatedly. Because the comparator is total and stable on
 * ties (algorithm name), the output is identical to insertion sort.
 *
 * Complexity:
 *   - Time:  O(n log n) — n inserts + n extractMin, each O(log n)
 *   - Space: O(n) — the heap array
 *
 * Use this when you want to demonstrate the heap in a viva; use
 * `rankBySeverity` for the default fast path on tiny n.
 *
 * @param {import('./finding').Finding[]} findings
 * @returns {import('./finding').Finding[]} NEW array, sorted most-severe first
 */
function rankWithHeap(findings) {
  const list = Array.isArray(findings) ? findings.slice() : [];
  const heap = new MinHeap(compareSeverity);
  for (const f of list) heap.insert(f);
  const out = new Array(heap.size());
  let i = 0;
  while (!heap.isEmpty()) out[i++] = heap.extractMin();
  return out;
}

module.exports = { rankBySeverity, groupBySeverity, topPriority, rankWithHeap };
