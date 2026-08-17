import SeverityBadge from './SeverityBadge.jsx';

function formatEvidence(evidence) {
  if (evidence === null || evidence === undefined) return null;
  if (typeof evidence === 'string') return evidence;
  try {
    return JSON.stringify(evidence);
  } catch (_e) {
    return String(evidence);
  }
}

export default function FindingsList({ findings }) {
  if (!Array.isArray(findings) || findings.length === 0) {
    return <p className="muted">No findings to display.</p>;
  }

  return (
    <ol className="findings-list" aria-label="Sorted findings">
      {findings.map((f, idx) => {
        const evidence = formatEvidence(f.evidence);
        return (
          <li key={f.id || `${f.algorithm}-${idx}`} className="finding-card">
            <header className="finding-card-header">
              <SeverityBadge severity={f.severity} />
              <h3 className="finding-algorithm">{f.algorithm}</h3>
              {f.id ? (
                <span className="finding-id" aria-label="Finding id">
                  {f.id}
                </span>
              ) : null}
            </header>
            <p className="finding-message">{f.message}</p>
            {f.recommendation ? (
              <p className="finding-recommendation">
                <span className="finding-field-label">Recommendation:</span> {f.recommendation}
              </p>
            ) : null}
            {evidence ? (
              <p className="finding-evidence">
                <span className="finding-field-label">Evidence:</span>{' '}
                <code className="finding-evidence-code">{evidence}</code>
              </p>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
