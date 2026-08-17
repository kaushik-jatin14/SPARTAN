// ErrorBanner — user-friendly error message with an optional retry handler.
// Never displays a stack trace; only the backend's normalised error message.

export default function ErrorBanner({ error, onRetry, onDismiss }) {
  if (!error) return null;
  const message = typeof error === 'string' ? error : error.message || 'Something went wrong.';
  return (
    <div className="error-banner" role="alert">
      <div className="error-banner-content">
        <strong className="error-banner-title">Scan failed</strong>
        <p className="error-banner-message">{message}</p>
      </div>
      <div className="error-banner-actions">
        {typeof onRetry === 'function' ? (
          <button type="button" className="btn btn-secondary" onClick={onRetry}>
            Retry
          </button>
        ) : null}
        {typeof onDismiss === 'function' ? (
          <button type="button" className="btn btn-ghost" onClick={onDismiss}>
            Dismiss
          </button>
        ) : null}
      </div>
    </div>
  );
}
