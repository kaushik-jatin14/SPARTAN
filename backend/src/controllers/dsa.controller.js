'use strict';

const { scan } = require('../scanner');
const { rankWithHeap } = require('../engine/ranker');
const catalog = require('../engine/catalog');
const { Graph, bsearch } = require('../dsa');

const DEMO_TARGET = 'demo:structured-observations';
const DEMO_OBSERVATIONS = Object.freeze([
  Object.freeze({ algorithm: 'RSA-1024', evidence: 'demo weak certificate key size' }),
  Object.freeze({ algorithm: 'AES-256', evidence: 'demo modern symmetric primitive' }),
  Object.freeze({ algorithm: 'MD5', evidence: 'demo legacy digest' }),
  Object.freeze({ algorithm: 'BLAKE3', evidence: 'demo unknown catalog entry' }),
]);

function graphSnapshot(report) {
  const graph = new Graph();
  const root = `target:${report.target}`;
  graph.addVertex(root);

  for (const finding of report.findings) {
    const severity = `severity:${finding.severity}`;
    const algorithm = `algorithm:${finding.algorithm}`;
    graph.addEdge(root, severity);
    graph.addEdge(severity, algorithm);
  }

  return {
    vertices: graph.vertices(),
    edges: graph.edgeCount(),
    bfs: graph.bfs(root).order,
    dfs: graph.dfs(root),
  };
}

function dsaDemoController(_req, res) {
  const report = scan(
    DEMO_TARGET,
    DEMO_OBSERVATIONS.map((obs) => ({ ...obs })),
  );
  const heapRanked = rankWithHeap(report.findings);
  const sortedCatalog = catalog.entries().sort((a, b) => a.algorithm.localeCompare(b.algorithm));
  const md5Index = bsearch(sortedCatalog, 'MD5', (entry) => entry.algorithm);

  res.status(200).json({
    scope: 'safe-local-structured-observation-demo',
    input: {
      target: DEMO_TARGET,
      observations: DEMO_OBSERVATIONS,
    },
    report,
    dsa: {
      hashMap: 'FindingsStore stores findings by id with Map.',
      set: 'FindingsStore tracks unique algorithms with Set.',
      graph: graphSnapshot(report),
      bfs: 'Graph traversal from target to severity and algorithm nodes.',
      dfs: 'Depth-first traversal over the same risk graph.',
      minHeap: {
        outputFindingIds: heapRanked.map((finding) => finding.id),
      },
      insertionSort: {
        outputFindingIds: report.findings.map((finding) => finding.id),
      },
      binarySearch: {
        target: 'MD5',
        index: md5Index,
        found: md5Index >= 0 ? sortedCatalog[md5Index].algorithm : null,
      },
      deterministicRiskScoring: report.risk,
    },
  });
}

module.exports = { dsaDemoController };
