// SeverityBadge — text + icon + colour.
// Colour is NOT the only signal; the textual label and an inline icon make
// the meaning accessible in any rendering context.

const ICONS = {
  critical: '!',
  high: '!!',
  medium: '~',
  low: '.',
  info: 'i',
};

const LABELS = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  info: 'Info',
};

export default function SeverityBadge({ severity }) {
  const sev = typeof severity === 'string' ? severity.toLowerCase() : 'info';
  const label = LABELS[sev] || sev;
  const icon = ICONS[sev] || '?';
  return (
    <span
      className={`severity-badge severity-${sev}`}
      role="status"
      aria-label={`Severity: ${label}`}
    >
      <span className="severity-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="severity-label">{label}</span>
    </span>
  );
}
