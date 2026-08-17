import { useCallback, useEffect, useMemo, useState } from 'react';
import SeverityBadge from './SeverityBadge.jsx';
import LoadingIndicator from './LoadingIndicator.jsx';
import ErrorBanner from './ErrorBanner.jsx';
import { listAlgorithms } from '../api/spartanClient.js';

/**
 * Renders the four quantum/classical fields the backend catalog returns.
 * `keySize` may be null (e.g. for hash digests without a notion of key size).
 */
function MetaRow({ label, value }) {
  return (
    <div className="alg-meta-row">
      <span className="alg-meta-label">{label}</span>
      <span className="alg-meta-value">{value}</span>
    </div>
  );
}

function formatKeySize(keySize) {
  if (keySize === null || keySize === undefined) return '—';
  return `${keySize} bits`;
}

export default function CatalogView() {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [entries, setEntries] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const result = await listAlgorithms();
    setIsLoading(false);
    if (result.ok) {
      setEntries(result.data.algorithms);
    } else {
      setError(result.error);
    }
  }, []);

  // The mount-fetch pattern triggers an unavoidable setState cascade; the
  // data layer owns the request, not the render cycle.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload();
  }, [reload]);

  const filteredEntries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return entries.filter((item) => {
      const matchesSearch =
        !q ||
        item.algorithm.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q);
      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [entries, searchTerm, categoryFilter, statusFilter]);

  return (
    <div className="view-container catalog-view">
      <header className="view-header">
        <h2>Cryptographic Algorithm Catalog</h2>
        <p>
          NIST-aligned algorithm specifications, security statuses, and post-quantum migration
          guidelines. Sourced live from <code>GET /api/catalog/algorithms</code>.
        </p>
      </header>

      <div className="card catalog-controls-card">
        <div className="controls-row">
          <div className="search-field">
            <label htmlFor="catalog-search">Search Primitives</label>
            <input
              id="catalog-search"
              type="text"
              placeholder="Search by algorithm name or description (e.g. RSA, AES, Hash)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="filter-field">
            <label htmlFor="category-filter">Category</label>
            <select
              id="category-filter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All Categories</option>
              <option value="symmetric">Symmetric Encryption</option>
              <option value="asymmetric">Asymmetric Encryption</option>
              <option value="hash">Hash Functions</option>
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="status-filter">Security Status</label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="recommended">Recommended</option>
              <option value="acceptable">Acceptable</option>
              <option value="broken">Broken / Deprecated</option>
            </select>
          </div>
        </div>
      </div>

      {isLoading ? <LoadingIndicator label="Loading catalog…" /> : null}

      {error && !isLoading ? (
        <ErrorBanner
          error={error}
          onRetry={reload}
          onDismiss={() => setError(null)}
        />
      ) : null}

      {!isLoading && !error ? (
        <div className="catalog-grid">
          {filteredEntries.length === 0 ? (
            <div className="card empty-catalog-card">
              <p className="muted">No cryptographic algorithms matched your filter criteria.</p>
            </div>
          ) : (
            filteredEntries.map((item) => (
              <article key={item.algorithm} className={`catalog-card status-${item.status}`}>
                <header className="catalog-card-header">
                  <div className="alg-title-row">
                    <h3 className="alg-name">{item.algorithm}</h3>
                    <span className="category-pill">{item.category}</span>
                  </div>
                  <SeverityBadge severity={item.severity} />
                </header>

                <p className="alg-desc">{item.description}</p>

                <div className="alg-meta-grid">
                  <MetaRow label="Family" value={item.family} />
                  <MetaRow label="Key size" value={formatKeySize(item.keySize)} />
                  <MetaRow label="Quantum risk" value={item.quantumRisk} />
                  <MetaRow label="Classical risk" value={item.classicalRisk} />
                </div>

                <div className="alg-section">
                  <strong>Migration Recommendation:</strong>
                  <p className="alg-rec">{item.recommendation}</p>
                </div>
              </article>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
