'use strict';

const { Finding } = require('./finding');

/**
 * FindingsStore — the DSA-shaped registry that backs a SPARTAN analyzer.
 *
 * It deliberately uses three built-in data structures so the design is
 * demonstrable in a university setting without external dependencies:
 *
 *   1. Hash map  (`Map<string, Finding>`)
 *      - id-keyed, O(1) average insert / lookup / has / delete
 *      - lets a future scanner dedupe by id
 *
 *   2. Set       (`Set<string>`)
 *      - holds the unique set of observed algorithms
 *      - O(1) average membership test and insertion
 *      - enables "list all algorithms used on this target" queries
 *
 *   3. Array     (`Finding[]`)
 *      - insertion-ordered list; the ranker sorts it on demand
 *
 * The store knows nothing about HTTP, Express, or persistence. It is a
 * pure data-structure container.
 */

class FindingsStore {
  constructor() {
    /** @type {Map<string, Finding>} */
    this._byId = new Map();
    /** @type {Set<string>} */
    this._algorithms = new Set();
  }

  /**
   * Add a Finding (or a plain object that constructs a Finding) to the store.
   * If `id` already exists, the store keeps the first-seen finding and
   * returns false so callers can detect duplicates.
   *
   * @param {Finding|object} input
   * @returns {boolean} true if inserted, false if id collision
   */
  add(input) {
    const finding = input instanceof Finding ? input : new Finding(input);
    if (this._byId.has(finding.id)) return false;
    this._byId.set(finding.id, finding);
    if (finding.algorithm) this._algorithms.add(finding.algorithm);
    return true;
  }

  has(id) {
    return this._byId.has(id);
  }

  get(id) {
    return this._byId.get(id) || null;
  }

  /**
   * Delete a finding by id. Returns true if it existed.
   */
  delete(id) {
    const f = this._byId.get(id);
    if (!f) return false;
    this._byId.delete(id);
    // We intentionally do NOT remove from _algorithms — other findings
    // may still reference the same algorithm. Use uniqueAlgorithms()
    // if you need a fresh view.
    return true;
  }

  size() {
    return this._byId.size;
  }

  /**
   * @returns {Finding[]} a snapshot array in insertion order
   */
  values() {
    return Array.from(this._byId.values());
  }

  /**
   * @returns {string[]} unique algorithm names observed so far
   */
  uniqueAlgorithms() {
    return Array.from(this._algorithms);
  }

  hasAlgorithm(name) {
    return this._algorithms.has(name);
  }

  clear() {
    this._byId.clear();
    this._algorithms.clear();
  }
}

module.exports = { FindingsStore };
