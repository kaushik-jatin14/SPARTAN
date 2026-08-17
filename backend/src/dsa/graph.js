'use strict';

/**
 * Graph — adjacency-list implementation for SPARTAN v0.1.
 *
 * The graph is undirected by default (set `directed` to true on construction
 * to get a directed graph). Vertices and edges are stored in a plain
 * JavaScript Map keyed by vertex id, with each value being a Set of
 * neighbour ids.
 *
 * Why a Map of Sets?
 *   - Map gives O(1) average vertex lookup and insertion.
 *   - Set gives O(1) average edge insertion and `has` lookup, and
 *     naturally deduplicates parallel edges.
 *
 * Complexity (V = vertices, E = edges):
 *   - addVertex      O(1) average
 *   - addEdge        O(1) average (per direction)
 *   - neighbors      O(1) (Set -> Array copy is O(deg))
 *   - bfs / dfs      O(V + E) — every vertex and edge is touched once
 *   - size           O(1)
 */

class Graph {
  /**
   * @param {object} [opts]
   * @param {boolean} [opts.directed] if true, edges are one-way
   */
  constructor(opts = {}) {
    this._directed = Boolean(opts.directed);
    /** @type {Map<string|number, Set<string|number>>} */
    this._adj = new Map();
  }

  /**
   * Add a vertex. Adding an existing vertex is a no-op (idempotent).
   * @param {string|number} id
   * @returns {boolean} true if a new vertex was created, false if it existed
   */
  addVertex(id) {
    if (this._adj.has(id)) return false;
    this._adj.set(id, new Set());
    return true;
  }

  /**
   * Add an edge between two vertices. Both endpoints are added implicitly.
   * Adding a duplicate edge is a no-op (Set dedupes).
   *
   * @param {string|number} a
   * @param {string|number} b
   * @returns {boolean} true if a new edge was inserted
   */
  addEdge(a, b) {
    if (a === b) {
      // Self-loop is technically allowed but irrelevant for our demo
      // graphs and confusing in viva. Skip it.
      return false;
    }
    if (!this._adj.has(a)) this._adj.set(a, new Set());
    if (!this._adj.has(b)) this._adj.set(b, new Set());

    const createdA = !this._adj.get(a).has(b);
    this._adj.get(a).add(b);
    if (!this._directed) {
      this._adj.get(b).add(a);
    }
    return createdA;
  }

  /**
   * Neighbours of a vertex. Returns an empty array for unknown vertices.
   * @param {string|number} id
   * @returns {Array<string|number>}
   */
  neighbors(id) {
    const s = this._adj.get(id);
    return s ? Array.from(s) : [];
  }

  hasVertex(id) {
    return this._adj.has(id);
  }

  hasEdge(a, b) {
    const sa = this._adj.get(a);
    if (!sa) return false;
    if (!sa.has(b)) return false;
    if (this._directed) return true;
    return this._adj.has(b) && this._adj.get(b).has(a);
  }

  /**
   * List of vertex ids in insertion order (Map preserves insertion order).
   * @returns {Array<string|number>}
   */
  vertices() {
    return Array.from(this._adj.keys());
  }

  /**
   * Total edge count.
   * @returns {number}
   */
  edgeCount() {
    if (this._directed) {
      let n = 0;
      for (const set of this._adj.values()) n += set.size;
      return n;
    }
    let n = 0;
    for (const set of this._adj.values()) n += set.size;
    return n / 2;
  }

  size() {
    return this._adj.size;
  }

  /**
   * Breadth-First Search from `start`. Uses a real FIFO queue (Array
   * with head pointer) so the algorithm is the textbook version, not a
   * stack-disguised-as-queue trick.
   *
   * Time:  O(V + E)
   * Space: O(V) — visited set, parent map, and the queue
   *
   * @param {string|number} start
   * @returns {{order: Array<string|number>, parents: Map<string|number, string|number|null>}}
   */
  bfs(start) {
    const order = [];
    const parents = new Map();
    if (!this._adj.has(start)) return { order, parents };

    const visited = new Set([start]);
    parents.set(start, null);

    // FIFO queue implemented as an Array with a head pointer. shift() is
    // O(n) on arrays; the head pointer keeps both enqueue and dequeue O(1)
    // amortised, which matters for dense graphs.
    const queue = [start];
    let head = 0;

    while (head < queue.length) {
      const u = queue[head++];
      order.push(u);
      for (const v of this._adj.get(u)) {
        if (!visited.has(v)) {
          visited.add(v);
          parents.set(v, u);
          queue.push(v);
        }
      }
    }
    return { order, parents };
  }

  /**
   * Depth-First Search from `start`. Iterative, using an explicit stack,
   * so the call stack does not blow up on large inputs and the algorithm
   * is easy to walk through on a whiteboard.
   *
   * Time:  O(V + E)
   * Space: O(V) — visited set and stack
   *
   * @param {string|number} start
   * @returns {Array<string|number>} visitation order
   */
  dfs(start) {
    const order = [];
    if (!this._adj.has(start)) return order;
    const visited = new Set();
    const stack = [start];
    while (stack.length > 0) {
      const u = stack.pop();
      if (visited.has(u)) continue;
      visited.add(u);
      order.push(u);
      // Push neighbours in reverse so that the natural left-to-right
      // traversal order matches the recursive textbook version.
      const ns = Array.from(this._adj.get(u));
      for (let i = ns.length - 1; i >= 0; i -= 1) {
        const v = ns[i];
        if (!visited.has(v)) stack.push(v);
      }
    }
    return order;
  }
}

module.exports = { Graph };
