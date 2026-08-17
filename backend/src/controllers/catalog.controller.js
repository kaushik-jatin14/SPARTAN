'use strict';

const catalog = require('../engine/catalog');
const { bsearch } = require('../dsa/binarySearch');
const { HttpError } = require('../middleware/errorHandler');

function sortedEntries() {
  return catalog.entries().sort((a, b) => a.algorithm.localeCompare(b.algorithm));
}

function publicEntry(entry) {
  return {
    algorithm: entry.algorithm,
    category: entry.category,
    status: entry.status,
    severity: entry.severity,
    family: entry.family,
    keySize: entry.keySize,
    quantumRisk: entry.quantumRisk,
    classicalRisk: entry.classicalRisk,
    description: entry.description,
    recommendation: entry.recommendation,
  };
}

function listAlgorithmsController(req, res) {
  const entries = sortedEntries();
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const exactIndex = q ? bsearch(entries, q, (entry) => entry.algorithm) : -1;

  res.status(200).json({
    count: entries.length,
    algorithms: entries.map(publicEntry),
    query: q
      ? {
          value: q,
          exactMatch: exactIndex >= 0 ? publicEntry(entries[exactIndex]) : null,
          search: {
            algorithm: 'binary-search',
            index: exactIndex,
          },
        }
      : null,
  });
}

function getAlgorithmController(req, res) {
  const name = req.params.name;
  const entries = sortedEntries();
  const index = bsearch(entries, name, (entry) => entry.algorithm);
  if (index < 0) {
    throw new HttpError(404, `Algorithm "${name}" is not present in the SPARTAN v0.1 catalog.`);
  }

  res.status(200).json({
    algorithm: publicEntry(entries[index]),
    search: {
      algorithm: 'binary-search',
      index,
    },
  });
}

module.exports = { listAlgorithmsController, getAlgorithmController };
