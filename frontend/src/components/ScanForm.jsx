import { OBSERVATION_PRESETS } from '../constants/observationOptions.js';

function isUnknownAlgorithm(name) {
  return !OBSERVATION_PRESETS.some((p) => p.algorithm === name);
}

export default function ScanForm({
  target,
  onTargetChange,
  selected,
  onToggleObservation,
  customAlgorithm,
  onCustomAlgorithmChange,
  onAddCustomObservation,
  customError,
  onClearAll,
  onSubmit,
  isLoading,
}) {
  const canSubmit = !isLoading && target.trim().length > 0 && selected.length > 0;

  return (
    <section className="scan-form" aria-label="Scan configuration">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!canSubmit) return;
          onSubmit();
        }}
      >
        <div className="field">
          <label htmlFor="target-input">Target</label>
          <input
            id="target-input"
            type="text"
            value={target}
            onChange={(e) => onTargetChange(e.target.value)}
            placeholder="e.g. host:example.com or lib:openssl-1.0.1"
            maxLength={512}
            required
            disabled={isLoading}
            aria-describedby="target-help"
          />
          <small id="target-help" className="field-help">
            Free-form label for the asset you want to analyse.
          </small>
        </div>

        <fieldset className="field" disabled={isLoading}>
          <legend>Local Observation Scan — v0.1</legend>
          <p className="field-help">
            These are demo inputs mirroring the backend catalog. v0.1 does not scan the network.
          </p>
          <ul className="observation-list" aria-label="Observation presets">
            {OBSERVATION_PRESETS.map((opt) => {
              const checked = selected.includes(opt.algorithm);
              return (
                <li key={opt.algorithm}>
                  <label className={`observation-option ${checked ? 'is-checked' : ''}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleObservation(opt.algorithm)}
                    />
                    <span className="observation-label">{opt.label}</span>
                    <span className="observation-hint">{opt.hint}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </fieldset>

        <div className="field">
          <label htmlFor="custom-algorithm">Custom algorithm name (optional)</label>
          <div className="custom-row">
            <input
              id="custom-algorithm"
              type="text"
              value={customAlgorithm}
              onChange={(e) => onCustomAlgorithmChange(e.target.value)}
              placeholder="e.g. ChaCha20-Poly1305 (will be reported as unknown)"
              maxLength={128}
              disabled={isLoading}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onAddCustomObservation}
              disabled={isLoading || customAlgorithm.trim().length === 0}
            >
              Add
            </button>
          </div>
          {customError ? <p className="field-error">{customError}</p> : null}
          {selected.some(isUnknownAlgorithm) ? (
            <p className="field-help">
              <span className="unknown-pill">unknown</span>
              Custom algorithms will be reported by the engine as <code>unknown</code> (info-level).
            </p>
          ) : null}
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={!canSubmit}>
            {isLoading ? 'Scanning…' : 'Start Scan'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onClearAll} disabled={isLoading}>
            Reset
          </button>
        </div>
      </form>
    </section>
  );
}
