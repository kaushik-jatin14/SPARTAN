'use strict';

/**
 * MinHeap — array-backed binary heap that keeps the smallest element at
 * the root. Used as the priority-queue primitive in SPARTAN v0.1.
 *
 * Storage: a single Array where, for a node at index i,
 *   - parent(i)        = (i - 1) >> 1
 *   - leftChild(i)     = (i << 1) + 1
 *   - rightChild(i)    = (i << 1) + 2
 *
 * Property (min-heap): every parent is <= its children. The minimum
 * element is therefore always at index 0 and is returned in O(1) by peek.
 *
 * Complexity:
 *   - insert(value)    O(log n) — sift up
 *   - peek()           O(1)
 *   - extractMin()     O(log n) — swap root with last, pop, sift down
 *   - size()           O(1)
 *   - heapify(arr)     O(n) — bottom-up build (the classic linear build)
 *
 * @template T
 */
class MinHeap {
  constructor(compare) {
    /** @private */ this._data = [];
    /** @private */ this._cmp =
      typeof compare === 'function' ? compare : (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  }

  /**
   * Insert a value. Returns the new size.
   * @param {T} value
   * @returns {number}
   */
  insert(value) {
    this._data.push(value);
    this._siftUp(this._data.length - 1);
    return this._data.length;
  }

  /**
   * Peek at the minimum without removing it.
   * @returns {T|undefined}
   */
  peek() {
    return this._data.length === 0 ? undefined : this._data[0];
  }

  /**
   * Remove and return the minimum. Returns undefined if empty.
   * @returns {T|undefined}
   */
  extractMin() {
    if (this._data.length === 0) return undefined;
    const top = this._data[0];
    const last = this._data.pop();
    if (this._data.length > 0) {
      this._data[0] = last;
      this._siftDown(0);
    }
    return top;
  }

  size() {
    return this._data.length;
  }

  isEmpty() {
    return this._data.length === 0;
  }

  /**
   * Read-only snapshot of the internal array. Useful for debugging and
   * for showing the heap state in a viva. Do not mutate.
   * @returns {Array<T>}
   */
  toArray() {
    return this._data.slice();
  }

  /**
   * Build a heap from an existing array in O(n).
   * @param {Array<T>} arr
   * @returns {MinHeap<T>}
   */
  static heapify(arr, compare) {
    const h = new MinHeap(compare);
    h._data = Array.isArray(arr) ? arr.slice() : [];
    // Bottom-up: start at the last non-leaf and sift down each parent.
    for (let i = Math.floor(h._data.length / 2) - 1; i >= 0; i -= 1) {
      h._siftDown(i);
    }
    return h;
  }

  /** @private */
  _less(i, j) {
    return this._cmp(this._data[i], this._data[j]) < 0;
  }

  /** @private */
  _swap(i, j) {
    const tmp = this._data[i];
    this._data[i] = this._data[j];
    this._data[j] = tmp;
  }

  /** @private */
  _siftUp(i) {
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this._less(i, parent)) {
        this._swap(i, parent);
        i = parent;
      } else {
        break;
      }
    }
  }

  /** @private */
  _siftDown(i) {
    const n = this._data.length;
    while (true) {
      const l = (i << 1) + 1;
      const r = l + 1;
      let smallest = i;
      if (l < n && this._less(l, smallest)) smallest = l;
      if (r < n && this._less(r, smallest)) smallest = r;
      if (smallest === i) break;
      this._swap(i, smallest);
      i = smallest;
    }
  }
}

module.exports = { MinHeap };
