'use strict';

const { Graph } = require('../dsa/graph');
const { MinHeap } = require('../dsa/minHeap');
const { compareSeverity } = require('./severity');

const SEVERITY_POINTS = Object.freeze({
  critical: 100,
  high: 70,
  medium: 40,
  low: 15,
  info: 0,
});

function scoreLevel(score) {
  if (score >= 85) return 'critical';
  if (score >= 65) return 'high';
  if (score >= 35) return 'medium';
  if (score > 0) return 'low';
  return 'info';
}

function findingWeight(finding) {
  return SEVERITY_POINTS[finding.severity] ?? 0;
}

function priorityComparator(a, b) {
  const severity = compareSeverity(a.finding, b.finding);
  if (severity !== 0) return severity;
  return a.index - b.index;
}

function buildRiskGraph(target, findings) {
  const graph = new Graph();
  const root = `target:${target}`;
  graph.addVertex(root);

  for (const finding of findings) {
    const severityNode = `severity:${finding.severity}`;
    const algorithmNode = `algorithm:${finding.algorithm || 'unknown'}`;
    graph.addEdge(root, severityNode);
    graph.addEdge(severityNode, algorithmNode);
  }

  return { graph, root };
}

/**
 * Deterministic, bounded risk summary for an AnalysisReport.
 *
 * The score intentionally stays simple for v0.1: average severity weight,
 * rounded to an integer. That keeps it explainable, reproducible, and safe
 * for educational use while still giving the UI/API a stable readiness signal.
 */
function scoreFindings(target, findings) {
  const list = Array.isArray(findings) ? findings : [];
  const byAlgorithm = new Map();
  const severitySet = new Set();
  let totalWeight = 0;

  const heap = new MinHeap(priorityComparator);
  for (let i = 0; i < list.length; i += 1) {
    const finding = list[i];
    const algorithm = finding.algorithm || 'unknown';
    byAlgorithm.set(algorithm, (byAlgorithm.get(algorithm) || 0) + 1);
    severitySet.add(finding.severity);
    totalWeight += findingWeight(finding);
    heap.insert({ finding, index: i });
  }

  const prioritized = [];
  while (!heap.isEmpty() && prioritized.length < 5) {
    const item = heap.extractMin();
    prioritized.push(item.finding.id);
  }

  const { graph, root } = buildRiskGraph(String(target || ''), list);
  const bfs = graph.bfs(root).order;
  const dfs = graph.dfs(root);
  const score = list.length === 0 ? 0 : Math.round(totalWeight / list.length);

  return {
    score,
    level: scoreLevel(score),
    model: 'severity-average-v1',
    weights: SEVERITY_POINTS,
    uniqueAlgorithmCount: byAlgorithm.size,
    observedSeverities: Array.from(severitySet).sort(),
    priorityQueue: prioritized,
    graph: {
      vertices: graph.size(),
      edges: graph.edgeCount(),
      bfs,
      dfs,
    },
  };
}

module.exports = { SEVERITY_POINTS, scoreLevel, scoreFindings };
