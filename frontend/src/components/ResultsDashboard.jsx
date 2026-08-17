import FindingsList from './FindingsList.jsx';
import SeverityBadge from './SeverityBadge.jsx';

const SEVERITY_KEYS = ['critical', 'high', 'medium', 'low', 'info'];

export default function ResultsDashboard({ report }) {
  if (!report) return null;
  const counts = report.counts || { total: 0, bySeverity: {} };
  const bySeverity = counts.bySeverity || {};
  const algorithms = Array.isArray(report.algorithms) ? report.algorithms : [];
  const findings = Array.isArray(report.findings) ? report.findings : [];

  return (
    <section className="results" aria-label="Analysis report">
      <header className="results-header">
        <h2>Analysis Report</h2>
        <p className="results-target" aria-label="Scanned target">
          Target: <code>{report.target}</code>
        </p>
      </header>

      <div className="results-summary">
        <div className="summary-card summary-total">
          <span className="summary-label">Total findings</span>
          <span className="summary-value">{counts.total}</span>
        </div>
        {SEVERITY_KEYS.map((key) => (
          <div key={key} className={`summary-card summary-${key}`}>
            <span className="summary-label">{key}</span>
            <span className="summary-value">{bySeverity[key] ?? 0}</span>
          </div>
        ))}
      </div>

      <div className="results-grid">
        <article className="results-card" aria-label="Top-priority finding">
          <h3>Top priority</h3>
          {report.topPriority ? (
            <>
              <div className="top-priority-row">
                <SeverityBadge severity={report.topPriority.severity} />
                <strong className="top-priority-algorithm">{report.topPriority.algorithm}</strong>
              </div>
              <p className="top-priority-message">{report.topPriority.message}</p>
            </>
          ) : (
            <p className="muted">No findings — nothing to prioritise.</p>
          )}
        </article>

        <article className="results-card" aria-label="Unique algorithms observed">
          <h3>Unique algorithms</h3>
          {algorithms.length === 0 ? (
            <p className="muted">None observed.</p>
          ) : (
            <ul className="algorithm-chips">
              {algorithms.map((alg) => (
                <li key={alg} className="algorithm-chip">
                  {alg}
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>

      <article className="results-card findings-card" aria-label="Findings">
        <h3>Findings (most severe first)</h3>
        <FindingsList findings={findings} />
      </article>
    </section>
  );
}
