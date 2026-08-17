import { useState, useMemo, useCallback } from 'react';
import SeverityBadge from './SeverityBadge.jsx';

export default function InventoryView({ report, onScanTarget }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [newAssetTarget, setNewAssetTarget] = useState('');
  const [newAssetAlgs, setNewAssetAlgs] = useState('RSA-1024, AES-256');

  // Initial session inventory built from report or sample data
  const [sessionAssets, setSessionAssets] = useState([
    {
      id: 'asset-1',
      target: 'host:example.com',
      type: 'Domain / TLS Host',
      algorithms: ['RSA-1024', 'AES-256', 'MD5'],
      maxSeverity: 'critical',
      pqcStatus: 'Vulnerable (RSA-1024)',
      lastScanned: '2026-08-17',
    },
    {
      id: 'asset-2',
      target: 'lib:openssl-1.0.1',
      type: 'Software Dependency',
      algorithms: ['3DES', 'SHA-1'],
      maxSeverity: 'high',
      pqcStatus: 'Legacy / Deprecated',
      lastScanned: '2026-08-17',
    },
    {
      id: 'asset-3',
      target: 'cert:internal-ca.crt',
      type: 'Certificate Asset',
      algorithms: ['RSA-2048', 'SHA-256'],
      maxSeverity: 'low',
      pqcStatus: 'Transition Required by 2030',
      lastScanned: '2026-08-17',
    },
  ]);

  // If a report exists and target isn't in session, merge it dynamically
  const mergedAssets = useMemo(() => {
    if (!report || !report.target) return sessionAssets;
    const exists = sessionAssets.some((a) => a.target === report.target);
    if (exists) {
      return sessionAssets.map((a) => {
        if (a.target === report.target) {
          const maxSev = report.topPriority ? report.topPriority.severity : 'info';
          return {
            ...a,
            algorithms: report.algorithms || a.algorithms,
            maxSeverity: maxSev,
            lastScanned: 'Just now',
          };
        }
        return a;
      });
    }
    const maxSev = report.topPriority ? report.topPriority.severity : 'info';
    return [
      {
        id: `scanned-${report.target}`,
        target: report.target,
        type: 'Scanned Asset',
        algorithms: report.algorithms || [],
        maxSeverity: maxSev,
        pqcStatus: report.algorithms?.some((a) => a.startsWith('RSA') || a === '3DES')
          ? 'Post-Quantum Migration Needed'
          : 'PQC Evaluation Pending',
        lastScanned: 'Just now',
      },
      ...sessionAssets,
    ];
  }, [report, sessionAssets]);

  const filteredAssets = useMemo(() => {
    return mergedAssets.filter((asset) => {
      const matchesSearch =
        asset.target.toLowerCase().includes(searchTerm.toLowerCase()) ||
        asset.algorithms.some((alg) => alg.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesSev =
        severityFilter === 'all' ||
        asset.maxSeverity.toLowerCase() === severityFilter.toLowerCase();
      return matchesSearch && matchesSev;
    });
  }, [mergedAssets, searchTerm, severityFilter]);

  const handleAddAsset = useCallback(
    (e) => {
      e.preventDefault();
      if (!newAssetTarget.trim()) return;
      const algList = newAssetAlgs
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean);

      const newEntry = {
        id: `asset-${Date.now()}`,
        target: newAssetTarget.trim(),
        type: 'Custom Registered Asset',
        algorithms: algList.length > 0 ? algList : ['AES-128'],
        maxSeverity: algList.some((a) => a === 'RSA-1024' || a === 'MD5')
          ? 'critical'
          : algList.some((a) => a === 'SHA-1' || a === '3DES')
            ? 'high'
            : 'info',
        pqcStatus: 'Session Memory Object',
        lastScanned: 'Not yet scanned',
      };
      setSessionAssets((prev) => [newEntry, ...prev]);
      setNewAssetTarget('');
    },
    [newAssetTarget, newAssetAlgs],
  );

  return (
    <div className="view-container inventory-view">
      <div className="api-notice-banner">
        <span className="notice-badge">API Contract Note</span>
        <p>
          Cryptographic asset inventory currently tracks state in local session memory. Backend API
          persistence endpoints (e.g. <code>GET /api/inventory</code>,{' '}
          <code>POST /api/inventory</code>) will be connected when added by the backend agent.
        </p>
      </div>

      <header className="view-header">
        <h2>Cryptographic Asset Inventory</h2>
        <p>
          Track systems, libraries, and certificates alongside associated cryptographic algorithms
          and risk profiles.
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
                        {asset.algorithms.map((alg) => (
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

      <section className="card add-asset-card">
        <h3>Register New Inventory Asset</h3>
        <p className="card-subtitle">
          Register a local asset and its observed algorithms into session state.
        </p>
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
            />
          </div>
          <button type="submit" className="btn btn-secondary">
            Register Asset
          </button>
        </form>
      </section>
    </div>
  );
}
