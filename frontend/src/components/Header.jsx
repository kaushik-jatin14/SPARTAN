export default function Header({ health }) {
  const reachable = health && health.ok;
  return (
    <header className="app-header" role="banner">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          ⌬
        </span>
        <div className="brand-text">
          <h1 className="brand-name">SPARTAN</h1>
          <p className="brand-tagline">Cryptographic Readiness &amp; Risk Analysis</p>
        </div>
      </div>
      <div className="header-status" aria-live="polite">
        {reachable ? (
          <span
            className="status-pill status-ok"
            title={`Backend v${health.data?.version ?? '0.1.0'}`}
          >
            <span className="status-dot" aria-hidden="true" /> Backend online
          </span>
        ) : (
          <span className="status-pill status-warn" title={health?.error?.message || ''}>
            <span className="status-dot" aria-hidden="true" /> Backend offline
          </span>
        )}
      </div>
    </header>
  );
}
