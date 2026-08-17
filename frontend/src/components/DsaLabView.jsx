import { useState, useMemo, useCallback } from 'react';

// Sample algorithm list for Binary Search demonstration
const SORTED_CATALOG = [
  '3DES',
  'AES-128',
  'AES-256',
  'BLAKE3',
  'MD5',
  'RSA-1024',
  'RSA-2048',
  'SHA-1',
  'SHA-256',
];

export default function DsaLabView() {
  const [bsearchTarget, setBsearchTarget] = useState('RSA-1024');
  const [heapItems, setHeapItems] = useState([
    { alg: 'RSA-1024', sev: 'critical', rank: 1 },
    { alg: 'MD5', sev: 'critical', rank: 1 },
    { alg: 'SHA-1', sev: 'high', rank: 2 },
    { alg: '3DES', sev: 'high', rank: 2 },
    { alg: 'RSA-2048', sev: 'low', rank: 4 },
    { alg: 'AES-256', sev: 'info', rank: 5 },
  ]);

  // Binary Search Interactive Step Calculator
  const bsearchSteps = useMemo(() => {
    const steps = [];
    let lo = 0;
    let hi = SORTED_CATALOG.length - 1;
    let foundIndex = -1;

    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      const val = SORTED_CATALOG[mid];
      steps.push({ lo, hi, mid, val });
      if (val === bsearchTarget) {
        foundIndex = mid;
        break;
      }
      if (val < bsearchTarget) {
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return { steps, foundIndex };
  }, [bsearchTarget]);

  // Heap extract min simulation
  const handleExtractMin = useCallback(() => {
    if (heapItems.length === 0) return;
    setHeapItems((prev) => prev.slice(1));
  }, [heapItems]);

  const handleResetHeap = useCallback(() => {
    setHeapItems([
      { alg: 'RSA-1024', sev: 'critical', rank: 1 },
      { alg: 'MD5', sev: 'critical', rank: 1 },
      { alg: 'SHA-1', sev: 'high', rank: 2 },
      { alg: '3DES', sev: 'high', rank: 2 },
      { alg: 'RSA-2048', sev: 'low', rank: 4 },
      { alg: 'AES-256', sev: 'info', rank: 5 },
    ]);
  }, []);

  return (
    <div className="view-container dsa-lab-view">
      <div className="viva-banner">
        <span className="viva-badge">University Viva Evaluation</span>
        <p>
          This Algorithm &amp; Data Structures Lab visually demonstrates the underlying Computer
          Science primitives powering the SPARTAN analysis engine.
        </p>
      </div>

      <header className="view-header">
        <h2>DSA &amp; Algorithm Laboratory</h2>
        <p>
          Interactive inspection of Hash Maps, Graphs, Binary Heaps, Binary Search, and Ranking
          Algorithms.
        </p>
      </header>

      {/* Complexity Reference Matrix */}
      <section className="card complexity-table-card">
        <h3>SPARTAN Data Structures &amp; Complexity Matrix</h3>
        <div className="table-responsive">
          <table className="complexity-table">
            <thead>
              <tr>
                <th>Data Structure / Algorithm</th>
                <th>SPARTAN Backend Module</th>
                <th>Time Complexity (Average)</th>
                <th>Time Complexity (Worst)</th>
                <th>Space Complexity</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <strong>FindingsStore (Hash Map)</strong>
                </td>
                <td>
                  <code>backend/src/engine/findingsStore.js</code>
                </td>
                <td>$O(1)$</td>
                <td>$O(n)$</td>
                <td>$O(n)$</td>
              </tr>
              <tr>
                <td>
                  <strong>Graph (Adjacency List)</strong>
                </td>
                <td>
                  <code>backend/src/dsa/graph.js</code>
                </td>
                <td>$O(1)$ per edge insert</td>
                <td>$O(V + E)$ BFS/DFS</td>
                <td>$O(V + E)$</td>
              </tr>
              <tr>
                <td>
                  <strong>MinHeap (Binary Min-Heap)</strong>
                </td>
                <td>
                  <code>backend/src/dsa/minHeap.js</code>
                </td>
                <td>$O(1)$ peek, $O(\log n)$ insert/extract</td>
                <td>$O(\log n)$</td>
                <td>$O(n)$</td>
              </tr>
              <tr>
                <td>
                  <strong>Insertion Sort (rankBySeverity)</strong>
                </td>
                <td>
                  <code>backend/src/engine/ranker.js</code>
                </td>
                <td>$O(n)$ (nearly sorted)</td>
                <td>$O(n^2)$</td>
                <td>$O(1)$ in-place</td>
              </tr>
              <tr>
                <td>
                  <strong>Heap Sort (rankWithHeap)</strong>
                </td>
                <td>
                  <code>backend/src/engine/ranker.js</code>
                </td>
                <td>$O(n \log n)$</td>
                <td>$O(n \log n)$</td>
                <td>$O(n)$</td>
              </tr>
              <tr>
                <td>
                  <strong>Binary Search (bsearch)</strong>
                </td>
                <td>
                  <code>backend/src/dsa/binarySearch.js</code>
                </td>
                <td>$O(\log n)$</td>
                <td>$O(\log n)$</td>
                <td>$O(1)$</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Interactive Binary Search Inspector */}
      <section className="card dsa-demo-card">
        <h3>1. Binary Search ($O(\log n)$ Catalog Lookup)</h3>
        <p className="card-subtitle">
          Demonstrates <code>bsearch(arr, target)</code> over the alphabetically sorted algorithm
          catalog. Bitwise right-shift <code>(lo + hi) &gt;&gt;&gt; 1</code> prevents integer
          overflow.
        </p>

        <div className="bsearch-controls">
          <label htmlFor="bsearch-select">Select Search Target:</label>
          <select
            id="bsearch-select"
            value={bsearchTarget}
            onChange={(e) => setBsearchTarget(e.target.value)}
          >
            {SORTED_CATALOG.map((alg) => (
              <option key={alg} value={alg}>
                {alg}
              </option>
            ))}
            <option value="ChaCha20">ChaCha20 (Not in Catalog)</option>
          </select>
        </div>

        <div className="catalog-array-visualizer">
          {SORTED_CATALOG.map((alg, index) => {
            const isMid = bsearchSteps.steps.some((s) => s.mid === index);
            const isFound = bsearchSteps.foundIndex === index;
            return (
              <div
                key={alg}
                className={`array-cell ${isFound ? 'cell-found' : isMid ? 'cell-mid' : ''}`}
              >
                <span className="cell-index">[{index}]</span>
                <strong className="cell-value">{alg}</strong>
              </div>
            );
          })}
        </div>

        <div className="bsearch-trace">
          <h4>Execution Trace Steps:</h4>
          <ol className="trace-list">
            {bsearchSteps.steps.map((step, idx) => (
              <li key={idx}>
                Step {idx + 1}: <code>lo={step.lo}</code>, <code>hi={step.hi}</code> &rarr;{' '}
                <code>
                  mid=({step.lo}+{step.hi})&gt;&gt;&gt;1 = {step.mid}
                </code>{' '}
                (Value: <code>"{step.val}"</code>)
                {step.val === bsearchTarget
                  ? ' ✅ Target Found!'
                  : step.val < bsearchTarget
                    ? ' ➡️ Search Right'
                    : ' ⬅️ Search Left'}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Interactive MinHeap Priority Queue Inspector */}
      <section className="card dsa-demo-card">
        <h3>2. Binary Min-Heap &amp; Priority Queue (Severity Ranker)</h3>
        <p className="card-subtitle">
          Array-backed binary tree where <code>parent(i) = (i - 1) &gt;&gt; 1</code>. Used in{' '}
          <code>rankWithHeap()</code> to extract top priority findings in $O(\log n)$ time.
        </p>

        <div className="heap-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExtractMin}
            disabled={heapItems.length === 0}
          >
            extractMin() (Extract Root)
          </button>
          <button type="button" className="btn btn-ghost" onClick={handleResetHeap}>
            Reset Heap Array
          </button>
        </div>

        <div className="heap-array-display">
          <h4>Internal Array Storage (0-indexed):</h4>
          <div className="heap-nodes">
            {heapItems.length === 0 ? (
              <span className="muted">(Heap Empty)</span>
            ) : (
              heapItems.map((item, idx) => (
                <div key={`${item.alg}-${idx}`} className={`heap-node-card heap-${item.sev}`}>
                  <span className="heap-index">Index {idx}</span>
                  <strong className="heap-alg">{item.alg}</strong>
                  <span className="heap-rank">Rank: {item.rank}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
