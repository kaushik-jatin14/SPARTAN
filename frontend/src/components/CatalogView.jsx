import { useState, useMemo } from 'react';
import SeverityBadge from './SeverityBadge.jsx';

const CATALOG_ENTRIES = [
  {
    algorithm: 'RSA-1024',
    category: 'asymmetric',
    status: 'broken',
    severity: 'critical',
    description:
      '1024-bit RSA modulus. Below current 2048-bit minimum and considered weak against well-resourced attackers.',
    recommendation:
      'Replace immediately with RSA-2048/3072 or migrate to ECDSA (P-256 / Ed25519) / Post-Quantum algorithms.',
    pqcStatus: 'Vulnerable to Shor’s Algorithm (High PQC Risk)',
  },
  {
    algorithm: 'RSA-2048',
    category: 'asymmetric',
    status: 'acceptable',
    severity: 'low',
    description: '2048-bit RSA modulus. NIST-acceptable through ~2030.',
    recommendation:
      'Acceptable for legacy compatibility today, but plan migration to RSA-3072+ or PQC algorithms before 2030.',
    pqcStatus: 'Vulnerable to Shor’s Algorithm (Medium PQC Risk)',
  },
  {
    algorithm: 'AES-128',
    category: 'symmetric',
    status: 'recommended',
    severity: 'info',
    description: 'AES with a 128-bit key. Approved by NIST; no practical classical attacks known.',
    recommendation: 'Continue using AES-128 (or AES-256 for maximum security margin).',
    pqcStatus: 'Grover’s Algorithm reduces security to 64-bit (Low Risk)',
  },
  {
    algorithm: 'AES-256',
    category: 'symmetric',
    status: 'recommended',
    severity: 'info',
    description: 'AES with a 256-bit key. Approved by NIST; highest security margin.',
    recommendation: 'Continue using AES-256.',
    pqcStatus: 'Quantum Resistant (128-bit security under Grover’s)',
  },
  {
    algorithm: 'SHA-1',
    category: 'hash',
    status: 'broken',
    severity: 'high',
    description:
      'SHA-1 hash function. Practical collision attacks (SHAttered) make it unsuitable for digital signatures.',
    recommendation: 'Migrate immediately to SHA-256 or SHA-3 family.',
    pqcStatus: 'Collidable (Deprecated)',
  },
  {
    algorithm: 'SHA-256',
    category: 'hash',
    status: 'recommended',
    severity: 'info',
    description: 'SHA-256, part of the SHA-2 family. Approved by NIST for general-purpose hashing.',
    recommendation: 'Continue using SHA-256 (or SHA-3 / BLAKE2 where appropriate).',
    pqcStatus: 'Quantum Resistant (128-bit collision resistance)',
  },
  {
    algorithm: 'MD5',
    category: 'hash',
    status: 'broken',
    severity: 'critical',
    description:
      'MD5 message digest. Trivially collidable and unsuitable for any integrity or security purpose.',
    recommendation: 'Replace immediately with SHA-256 or SHA-3.',
    pqcStatus: 'Trivially Broken',
  },
  {
    algorithm: '3DES',
    category: 'symmetric',
    status: 'broken',
    severity: 'high',
    description:
      'Triple DES (3DES / TDEA). Vulnerable to Sweet32 birthday attacks; NIST formally withdrew it in 2023.',
    recommendation: 'Replace with AES-128 or AES-256.',
    pqcStatus: 'Deprecated / Withdrawn by NIST',
  },
];

export default function CatalogView() {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredEntries = useMemo(() => {
    return CATALOG_ENTRIES.filter((item) => {
      const matchesSearch =
        item.algorithm.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [searchTerm, categoryFilter, statusFilter]);

  return (
    <div className="view-container catalog-view">
      <div className="api-notice-banner">
        <span className="notice-badge">Catalog Endpoint Note</span>
        <p>
          This catalog reflects the SPARTAN v0.1 algorithm dataset. When the backend agent
          implements <code>GET /api/catalog</code>, this view will automatically fetch dynamic
          updates.
        </p>
      </div>

      <header className="view-header">
        <h2>Cryptographic Algorithm Catalog</h2>
        <p>
          NIST-aligned algorithm specifications, security statuses, and post-quantum migration
          guidelines.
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

              <div className="alg-section">
                <strong>Migration Recommendation:</strong>
                <p className="alg-rec">{item.recommendation}</p>
              </div>

              <div className="alg-footer">
                <span className="pqc-status-badge">{item.pqcStatus}</span>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
