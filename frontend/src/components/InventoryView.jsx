import { useState, useMemo, useCallback, useEffect } from 'react';
import SeverityBadge from './SeverityBadge.jsx';
import LoadingIndicator from './LoadingIndicator.jsx';
import ErrorBanner from './ErrorBanner.jsx';
import { listInventory, addInventory } from '../api/spartanClient.js';

/**
 * Map the catalog's max-severity classification onto a severity string the
 * UI understands. The backend now returns id/target/type/algorithms; the
 * "max severity" we show is derived from the algorithms on each row using
 * the v0.1 catalog lookup on the server side (for v0.1 we approximate on
 * the client via a small table; this keeps the existing UI contract while
 * the inventory payload only carries the canonical fields).
 */
const SEVERITY_BY_ALG = {
  'RSA-1024': 'critical',
  'MD5': 'critical',
  'SHA-1': 'high',
  '3DES': 'high',
  'RSA-2048': 'low',
  'AES-128': 'info',
  'AES-256': 'info',
  'SHA-256': 'info',
};

const SEVERITY_RANK = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };

function maxSeverityFor(algorithms) {
  let best = 'info';
  for (const alg of algorithms || []) {
    const sev = SEVERITY_BY_ALG[alg];
    if (sev && SEVERITY_RANK[sev] < SEVERITY_RANK[best]) best = sev;
  }
  return best;
}

function pqcLabelFor(algorithms) {
  const has = new Set(algorithms || []);
  if (has.has('RSA-1024') || has.has('MD5')) return 'Vulnerable (RSA-1024 / MD5)';
  if (has.has('3DES') || has.has('SHA-1')) return 'Legacy / Deprecated';
  if (has.has('RSA-2048')) return 'Transition Required by 2030';
  if (has.size === 0) return 'PQC Evaluation Pending';
  return 'Post-Quantum Aware';
}

export default function InventoryView({ report, onScanTarget }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [newAssetTarget, setNewAssetTarget] = useState('');
  const [newAssetAlgs, setNewAssetAlgs] = useState('RSA-1024, AES-256');

  // Server-driven inventory state.
  const [assets, setAssets] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // Registration state.
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registerError, setRegisterError] = useState(null);

  // Reload the inventory from the backend.
  const loadInventory = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    const result = await listInventory();
    setIsLoading(false);
    if (result.ok) {
      setAssets(result.data.assets);
    } else {
      setLoadError(result.error);
    }
  }, []);

  useEffect(() => {
    // The mount-fetch pattern triggers an unavoidable setState cascade; the
    // data layer owns the request, not the render cycle.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadInventory();
  }, [loadInventory]);

  // If a fresh report exists for a target that isn't in the server list,
  // surface it as a derived asset (same UX as before, but only for display).
  const displayAssets = useMemo(() => {
    if (!report || !report.target) return assets;
    const exists = assets.some((a) => a.target === report.target);
    if (exists) return assets;
    return [
      {
        id: `scanned-${report.target}`,
        target: report.target,
        type: 'Scanned Asset',
        algorithms: report.algorithms || [],
        registeredAt: null,
      },
      ...assets,
    ];
  }, [report, assets]);

  const filteredAssets = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return displayAssets
      .map((asset) => ({
        ...asset,
        maxSeverity: maxSeverityFor(asset.algorithms),
        pqcStatus: pqcLabelFor(asset.algorithms),
      }))
      .filter((asset) => {
        const matchesSearch =
          !q ||
          asset.target.toLowerCase().includes(q) ||
          (asset.algorithms || []).some((alg) => alg.toLowerCase().includes(q));
        const matchesSev =
          severityFilter === 'all' ||
          (asset.maxSeverity || '').toLowerCase() === severityFilter.toLowerCase();
        return matchesSearch && matchesSev;
      });
  }, [displayAssets, searchTerm, severityFilter]);

  const handleAddAsset = useCallback(
    async (e) => {
      e.preventDefault();
      const target = newAssetTarget.trim();
      if (!target) {
        setRegisterError({ message: 'Please enter a non-empty asset target.' });
        return;
      }
      const algList = newAssetAlgs
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean);

      setIsSubmitting(true);
      setRegisterError(null);
      const result = await addInventory({
        target,
        type: 'Custom Registered Asset',
        algorithms: algList,
      });
      setIsSubmitting(false);

      if (result.ok) {
        // Update the displayed inventory from the backend response — no
        // page reload required. The server's response is the source of
        // truth.
        setAssets((prev) => [...prev, result.data]);
        setNewAssetTarget('');
      } else {
        setRegisterError(result.error);
      }
    },
    [newAssetTarget, newAssetAlgs],
  );

  return (
    <div className="view-container inventory-view">
      <header className="view-header">
        <h2>Cryptographic Asset Inventory</h2>
        <p>
          Track systems, libraries, and certificates alongside associated cryptographic algorithms
          and risk profiles. Sourced live from <code>GET /api/inventory</code>.
        </p>
      </header>

      <div className="inventory-controls-card card">
        <div className="controls-row">
          <div className="search-field">
            <label htmlFor="inventory-search">Search Inventory</label>
            <input
              id="inventory-search"
              type="text"
              placeholder="Search by target or algorithm (e.g., host:example.com, RSA-1024)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="filter-field">
            <label htmlFor="severity-filter">Filter Severity</label>
            <select
              id="severity-filter"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
              <option value="info">Info</option>
            </select>
          </div>
        </div>
      </div>

      {isLoading ? <LoadingIndicator label="Loading inventory…" /> : null}

      {loadError && !isLoading ? (
        <ErrorBanner
          error={loadError}
          onRetry={loadInventory}
          onDismiss={() => setLoadError(null)}
        />
      ) : null}

      {!isLoading && !loadError ? (
        <section className="card inventory-table-card">
          <div className="table-responsive">
            <table className="inventory-table">
              <thead>
                <tr>
                  <th>Target Asset</th>
                  <th>Asset Type</th>
                  <th>Observed Algorithms</th>
                  <th>Max Risk Level</th>
                  <th>Post-Quantum Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAssets.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center muted padding-xl">
                      No matching assets found in inventory.
                    </td>
                  </tr>
                ) : (
                  filteredAssets.map((asset) => (
                    <tr key={asset.id}>
                      <td>
                        <code className="asset-target">{asset.target}</code>
                      </td>
                      <td className="muted">{asset.type}</td>
                      <td>
                        <div className="alg-chips-compact">
                          {(asset.algorithms || []).map((alg) => (
                            <span key={alg} className="alg-chip-small">
                              {alg}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <SeverityBadge severity={asset.maxSeverity} />
                      </td>
                      <td>
                        <span className="pqc-tag">{asset.pqcStatus}</span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => onScanTarget(asset.target, asset.algorithms)}
                        >
                          Analyze &rarr;
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <section className="card add-asset-card">
        <h3>Register New Inventory Asset</h3>
        <p className="card-subtitle">
          Persist a local asset and its observed algorithms to the SPARTAN inventory.
        </p>

        {registerError ? (
          <ErrorBanner
            error={registerError}
            onDismiss={() => setRegisterError(null)}
          />
        ) : null}

        <form onSubmit={handleAddAsset} className="add-asset-form">
          <div className="form-group">
            <label htmlFor="new-target">Target ID / Asset Name</label>
            <input
              id="new-target"
              type="text"
              placeholder="e.g. service:auth-api or cert:tls-wildcard"
              value={newAssetTarget}
              onChange={(e) => setNewAssetTarget(e.target.value)}
              required
              disabled={isSubmitting}
            />
          </div>
          <div className="form-group">
            <label htmlFor="new-algs">Associated Algorithms (comma separated)</label>
            <input
              id="new-algs"
              type="text"
              placeholder="e.g. RSA-2048, SHA-256, AES-256"
              value={newAssetAlgs}
              onChange={(e) => setNewAssetAlgs(e.target.value)}
              disabled={isSubmitting}
            />
          </div>
          <button type="submit" className="btn btn-secondary" disabled={isSubmitting}>
            {isSubmitting ? 'Registering…' : 'Register Asset'}
          </button>
        </form>
      </section>
    </div>
  );
}
