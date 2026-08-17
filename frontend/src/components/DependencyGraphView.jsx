import { useState, useMemo, useCallback, useEffect } from 'react';

// Default graph node topology for SPARTAN demo
const DEFAULT_NODES = [
  { id: 'host:example.com', type: 'asset', x: 150, y: 140, label: 'host:example.com' },
  { id: 'lib:openssl-1.0.1', type: 'asset', x: 150, y: 340, label: 'lib:openssl-1.0.1' },
  { id: 'cert:auth-ca.crt', type: 'asset', x: 450, y: 80, label: 'cert:auth-ca.crt' },
  { id: 'RSA-1024', type: 'algorithm', severity: 'critical', x: 380, y: 200, label: 'RSA-1024' },
  { id: 'MD5', type: 'algorithm', severity: 'critical', x: 380, y: 300, label: 'MD5' },
  { id: 'AES-256', type: 'algorithm', severity: 'info', x: 620, y: 150, label: 'AES-256' },
  { id: '3DES', type: 'algorithm', severity: 'high', x: 380, y: 400, label: '3DES' },
  { id: 'SHA-256', type: 'algorithm', severity: 'info', x: 620, y: 280, label: 'SHA-256' },
];

const DEFAULT_EDGES = [
  { from: 'host:example.com', to: 'RSA-1024' },
  { from: 'host:example.com', to: 'AES-256' },
  { from: 'host:example.com', to: 'MD5' },
  { from: 'lib:openssl-1.0.1', to: '3DES' },
  { from: 'lib:openssl-1.0.1', to: 'MD5' },
  { from: 'cert:auth-ca.crt', to: 'RSA-1024' },
  { from: 'cert:auth-ca.crt', to: 'SHA-256' },
];

export default function DependencyGraphView({ _report }) {
  const [traversalMode, setTraversalMode] = useState('none'); // 'bfs' | 'dfs' | 'none'
  const [traversalStepIndex, setTraversalStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [startNode, setStartNode] = useState('host:example.com');

  // Adjacency list representation constructed dynamically
  const adjMap = useMemo(() => {
    const map = new Map();
    DEFAULT_NODES.forEach((n) => map.set(n.id, new Set()));
    DEFAULT_EDGES.forEach((e) => {
      if (map.has(e.from)) map.get(e.from).add(e.to);
      if (map.has(e.to)) map.get(e.to).add(e.from);
    });
    return map;
  }, []);

  // Compute BFS step sequence
  const bfsSteps = useMemo(() => {
    const steps = [];
    if (!adjMap.has(startNode)) return steps;
    const visited = new Set([startNode]);
    const queue = [startNode];
    let head = 0;

    while (head < queue.length) {
      const active = queue[head++];
      const queueSnapshot = queue.slice(head - 1);
      steps.push({
        active,
        visited: Array.from(visited),
        dataStructure: queueSnapshot,
        dsName: 'FIFO Queue (Array + Head Pointer)',
      });

      const neighbors = Array.from(adjMap.get(active) || []);
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }
    return steps;
  }, [adjMap, startNode]);

  // Compute DFS step sequence
  const dfsSteps = useMemo(() => {
    const steps = [];
    if (!adjMap.has(startNode)) return steps;
    const visited = new Set();
    const stack = [startNode];

    while (stack.length > 0) {
      const active = stack.pop();
      if (visited.has(active)) continue;
      visited.add(active);

      steps.push({
        active,
        visited: Array.from(visited),
        dataStructure: [...stack],
        dsName: 'DFS Stack',
      });

      const neighbors = Array.from(adjMap.get(active) || []);
      // Reverse order push for natural left-to-right traversal
      for (let i = neighbors.length - 1; i >= 0; i -= 1) {
        const neighbor = neighbors[i];
        if (!visited.has(neighbor)) {
          stack.push(neighbor);
        }
      }
    }
    return steps;
  }, [adjMap, startNode]);

  const currentSteps = useMemo(
    () => (traversalMode === 'bfs' ? bfsSteps : traversalMode === 'dfs' ? dfsSteps : []),
    [traversalMode, bfsSteps, dfsSteps],
  );

  const currentStep = useMemo(() => {
    if (traversalMode === 'none' || currentSteps.length === 0) return null;
    const idx = Math.min(traversalStepIndex, currentSteps.length - 1);
    return currentSteps[idx];
  }, [traversalMode, currentSteps, traversalStepIndex]);

  // Auto-play timer effect
  useEffect(() => {
    let timer = null;
    if (isPlaying && currentSteps.length > 0) {
      timer = setInterval(() => {
        setTraversalStepIndex((prev) => {
          if (prev >= currentSteps.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isPlaying, currentSteps]);

  const handleStartTraversal = useCallback((mode) => {
    setTraversalMode(mode);
    setTraversalStepIndex(0);
    setIsPlaying(true);
  }, []);

  const handleReset = useCallback(() => {
    setTraversalMode('none');
    setTraversalStepIndex(0);
    setIsPlaying(false);
  }, []);

  return (
    <div className="view-container graph-view">
      <div className="dsa-callout-banner">
        <span className="dsa-badge">DSA Architecture</span>
        <p>
          This interactive dependency graph is powered by the SPARTAN <code>Graph</code> class (
          <code>backend/src/dsa/graph.js</code>). It uses an <strong>Adjacency List</strong> (
          <code>Map&lt;vertex, Set&lt;neighbors&gt;&gt;</code>) supporting $O(V + E)$ Breadth-First
          Search (BFS) and Depth-First Search (DFS) traversals.
        </p>
      </div>

      <header className="view-header">
        <h2>Cryptographic Dependency Graph &amp; Traversal Visualizer</h2>
        <p>
          Visualize relationships between targets, certificates, software packages, and
          cryptographic primitives.
        </p>
      </header>

      <div className="graph-controls-card card">
        <div className="controls-group">
          <label htmlFor="start-node-select">Root Start Vertex:</label>
          <select
            id="start-node-select"
            value={startNode}
            onChange={(e) => {
              setStartNode(e.target.value);
              handleReset();
            }}
          >
            {DEFAULT_NODES.map((n) => (
              <option key={n.id} value={n.id}>
                {n.label} ({n.type})
              </option>
            ))}
          </select>
        </div>

        <div className="button-group">
          <button
            type="button"
            className={`btn ${traversalMode === 'bfs' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => handleStartTraversal('bfs')}
          >
            Run BFS Traversal (Queue)
          </button>
          <button
            type="button"
            className={`btn ${traversalMode === 'dfs' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => handleStartTraversal('dfs')}
          >
            Run DFS Traversal (Stack)
          </button>
          {traversalMode !== 'none' && (
            <>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setIsPlaying((p) => !p)}
              >
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() =>
                  setTraversalStepIndex((i) => Math.min(i + 1, currentSteps.length - 1))
                }
                disabled={traversalStepIndex >= currentSteps.length - 1}
              >
                Step &rarr;
              </button>
              <button type="button" className="btn btn-ghost" onClick={handleReset}>
                Reset
              </button>
            </>
          )}
        </div>
      </div>

      <div className="graph-visualization-grid">
        <div className="card canvas-card">
          <div className="canvas-header">
            <h3>Graph Visualizer (SVG)</h3>
            <div className="legend">
              <span className="legend-item legend-asset">Asset Node</span>
              <span className="legend-item legend-critical">Critical Prim.</span>
              <span className="legend-item legend-high">High Prim.</span>
              <span className="legend-item legend-info">Recommended</span>
            </div>
          </div>

          <svg className="graph-svg" viewBox="0 0 780 480" width="100%" height="480">
            {/* Draw Edges */}
            {DEFAULT_EDGES.map((edge) => {
              const sourceNode = DEFAULT_NODES.find((n) => n.id === edge.from);
              const targetNode = DEFAULT_NODES.find((n) => n.id === edge.to);
              if (!sourceNode || !targetNode) return null;

              const isVisitedEdge =
                currentStep &&
                currentStep.visited.includes(edge.from) &&
                currentStep.visited.includes(edge.to);
              const isActiveEdge =
                currentStep &&
                ((currentStep.active === edge.from && currentStep.visited.includes(edge.to)) ||
                  (currentStep.active === edge.to && currentStep.visited.includes(edge.from)));

              return (
                <line
                  key={`${edge.from}-${edge.to}`}
                  x1={sourceNode.x}
                  y1={sourceNode.y}
                  x2={targetNode.x}
                  y2={targetNode.y}
                  className={`graph-edge ${isVisitedEdge ? 'is-visited' : ''} ${isActiveEdge ? 'is-active' : ''}`}
                />
              );
            })}

            {/* Draw Vertices */}
            {DEFAULT_NODES.map((node) => {
              const isActive = currentStep?.active === node.id;
              const isVisited = currentStep?.visited.includes(node.id);
              const nodeClass =
                node.type === 'asset'
                  ? 'node-asset'
                  : node.severity === 'critical'
                    ? 'node-critical'
                    : node.severity === 'high'
                      ? 'node-high'
                      : 'node-info';

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  className={`graph-node-group ${isActive ? 'is-active' : ''} ${isVisited ? 'is-visited' : ''}`}
                >
                  <circle
                    r={node.type === 'asset' ? 24 : 20}
                    className={`graph-node ${nodeClass}`}
                  />
                  <text dy={node.type === 'asset' ? 38 : 34} className="node-text">
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="card step-info-card">
          <h3>Traversal Inspector</h3>
          {traversalMode === 'none' ? (
            <p className="muted">
              Select <strong>Run BFS</strong> or <strong>Run DFS</strong> to inspect graph execution
              step-by-step.
            </p>
          ) : (
            <div className="step-details">
              <div className="step-metric">
                <span className="step-label">Current Algorithm:</span>
                <strong className="step-val">{traversalMode.toUpperCase()}</strong>
              </div>
              <div className="step-metric">
                <span className="step-label">Step Progress:</span>
                <strong className="step-val">
                  {traversalStepIndex + 1} / {currentSteps.length}
                </strong>
              </div>
              <div className="step-metric">
                <span className="step-label">Currently Visiting:</span>
                <code className="active-node-pill">{currentStep?.active || 'None'}</code>
              </div>

              <div className="ds-box">
                <h4>{currentStep?.dsName} State:</h4>
                <div className="ds-chips">
                  {currentStep?.dataStructure && currentStep.dataStructure.length > 0 ? (
                    currentStep.dataStructure.map((item, idx) => (
                      <span key={`${item}-${idx}`} className="ds-chip">
                        {item}
                      </span>
                    ))
                  ) : (
                    <span className="muted">(Empty)</span>
                  )}
                </div>
              </div>

              <div className="visited-box">
                <h4>Visited Set ($O(1)$ Lookup):</h4>
                <ol className="visited-list">
                  {currentStep?.visited.map((v) => (
                    <li key={v}>
                      <code>{v}</code>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
