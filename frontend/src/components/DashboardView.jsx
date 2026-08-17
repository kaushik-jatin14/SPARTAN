import SeverityBadge from './SeverityBadge.jsx';

export default function DashboardView({ report, onNavigateToScan, target, selected }) {
  const hasReport = Boolean(report);
  const counts = report?.counts || { total: 0, bySeverity: {} };
  const bySeverity = counts.bySeverity || {};
  const findings = report?.findings || [];
  const topPriority = report?.topPriority;
  const algorithms = report?.algorithms || selected || [];

  // Compute a quantitative readiness score (100 - weighted risk penalty)
  const criticalCount = bySeverity.critical || 0;
  const highCount = bySeverity.high || 0;
  const mediumCount = bySeverity.medium || 0;
  const lowCount = bySeverity.low || 0;

  const penalty = criticalCount * 35 + highCount * 20 + mediumCount * 10 + lowCount * 5;
  const readinessScore = hasReport ? Math.max(0, 100 - penalty) : 100;

  let riskLevel = 'Low Risk';
  let riskClass = 'risk-low';
  if (readinessScore < 50) {
    riskLevel = 'Critical Risk';
    riskClass = 'risk-critical';
  } else if (readinessScore < 75) {
    riskLevel = 'High Risk';
    riskClass = 'risk-high';
  } else if (readinessScore < 90) {
    riskLevel = 'Moderate Risk';
    riskClass = 'risk-medium';
  }

  return (
    <div className="view-container dashboard-view">
      <section className="dashboard-hero">
        <div className="hero-text">
          <h2>Cybersecurity &amp; Cryptographic Readiness Dashboard</h2>
          <p>
            Real-time assessment of algorithm security, key sizes, NIST compliance, and post-quantum
            migration readiness.
          </p>
        </div>
        <div className="hero-actions">
          <button type="button" className="btn btn-primary" onClick={onNavigateToScan}>
            {hasReport ? 'Run New Scan' : 'Configure &amp; Start Scan'}
          </button>
        </div>
      </section>

      <section className="metrics-grid">
        <div className={`metric-card score-card ${riskClass}`}>
          <span className="metric-label">Readiness Score</span>
          <div className="score-value-row">
            <span className="score-number">{hasReport ? `${readinessScore}/100` : 'N/A'}</span>
            <span className={`risk-badge ${riskClass}`}>{hasReport ? riskLevel : 'Unscanned'}</span>
          </div>
          <p className="metric-help">
            {hasReport
              ? `Calculated from ${counts.total} observed primitives on ${report.target}`
              : 'Execute a scan to generate target readiness score'}
          </p>
        </div>

        <div className="metric-card">
          <span className="metric-label">Total Observations</span>
          <span className="metric-value">{hasReport ? counts.total : selected.length}</span>
          <p className="metric-help">Active cryptographic primitives analyzed</p>
        </div>

        <div className="metric-card">
          <span className="metric-label">Critical / High Alerts</span>
          <span className="metric-value text-critical">{criticalCount + highCount}</span>
          <p className="metric-help">Immediate migration recommended</p>
        </div>

        <div className="metric-card">
          <span className="metric-label">Current Scanned Asset</span>
          <span className="metric-value target-code">
            {hasReport ? report.target : target || 'None'}
          </span>
          <p className="metric-help">Active observation target string</p>
        </div>
      </section>

      <div className="dashboard-split-grid">
        <article className="card severity-distribution-card">
          <h3>Severity Breakdown</h3>
          <p className="card-subtitle">Distribution of findings by severity rating</p>
          <div className="severity-bar-container">
            {['critical', 'high', 'medium', 'low', 'info'].map((sev) => {
              const count = bySeverity[sev] || 0;
              const pct = counts.total > 0 ? (count / counts.total) * 100 : 0;
              return (
                <div key={sev} className="severity-bar-row">
                  <div className="bar-header">
                    <SeverityBadge severity={sev} />
                    <span className="bar-count">
                      {count} {counts.total > 0 ? `(${Math.round(pct)}%)` : ''}
                    </span>
                  </div>
                  <div className="bar-track">
                    <div
                      className={`bar-fill bar-${sev}`}
                      style={{ width: `${Math.max(pct, count > 0 ? 5 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        <article className="card top-priority-card">
          <h3>High-Priority Action Required</h3>
          <p className="card-subtitle">
            The single highest-risk finding identified by SPARTAN DSA Ranker
          </p>
          {topPriority ? (
            <div className="top-priority-box">
              <div className="priority-header">
                <SeverityBadge severity={topPriority.severity} />
                <code className="priority-alg">{topPriority.algorithm}</code>
              </div>
              <p className="priority-msg">{topPriority.message}</p>
              {topPriority.recommendation && (
                <div className="priority-rec">
                  <strong>Recommendation:</strong> {topPriority.recommendation}
                </div>
              )}
            </div>
          ) : (
            <div className="empty-priority-box">
              <p className="muted">
                {hasReport
                  ? 'No severe findings detected for this target.'
                  : 'Run a scan in the Readiness Analyzer to identify top priorities.'}
              </p>
            </div>
          )}
        </article>
      </div>

      <section className="card algorithms-summary-card">
        <h3>Observed Cryptographic Algorithms</h3>
        <p className="card-subtitle">Unique cryptographic primitives included in current scope</p>
        {algorithms.length > 0 ? (
          <ul className="algorithm-badge-grid">
            {algorithms.map((alg) => (
              <li key={alg} className="alg-item">
                <span className="alg-name">{alg}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No algorithms currently selected.</p>
        )}
      </section>

      {findings.length > 0 && (
        <section className="card recent-findings-card">
          <div className="card-header-row">
            <h3>Ranked Findings Preview</h3>
            <button type="button" className="btn btn-ghost" onClick={onNavigateToScan}>
              View All {findings.length} Findings &rarr;
            </button>
          </div>
          <ul className="preview-list">
            {findings.slice(0, 3).map((f) => (
              <li key={f.id} className="preview-item">
                <SeverityBadge severity={f.severity} />
                <code className="preview-alg">{f.algorithm}</code>
                <span className="preview-msg">{f.message}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
