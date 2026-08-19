import { useCallback, useEffect, useMemo, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import DashboardView from './components/DashboardView.jsx';
import InventoryView from './components/InventoryView.jsx';
import ScanForm from './components/ScanForm.jsx';
import ResultsDashboard from './components/ResultsDashboard.jsx';
import DependencyGraphView from './components/DependencyGraphView.jsx';
import DsaLabView from './components/DsaLabView.jsx';
import CatalogView from './components/CatalogView.jsx';
import LoadingIndicator from './components/LoadingIndicator.jsx';
import ErrorBanner from './components/ErrorBanner.jsx';
import EmptyState from './components/EmptyState.jsx';
import { scan, checkHealth } from './api/spartanClient.js';
import { DEFAULT_OBSERVATIONS } from './constants/observationOptions.js';
import './App.css';

function unique(arr) {
  return Array.from(new Set(arr));
}

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [target, setTarget] = useState('host:example.com');
  const [selected, setSelected] = useState(DEFAULT_OBSERVATIONS);
  const [customAlgorithm, setCustomAlgorithm] = useState('');
  const [customError, setCustomError] = useState('');
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [health, setHealth] = useState(null);

  // Probe backend reachability on mount so the header status reflects reality.
  useEffect(() => {
  let cancelled = false;

  const checkBackend = async () => {
    const result = await checkHealth();

    if (!cancelled) {
      setHealth(result);
    }
  };

  checkBackend();

  const interval = setInterval(checkBackend, 10000);

  return () => {
    cancelled = true;
    clearInterval(interval);
  };
}, []);

  const handleToggleObservation = useCallback((algorithm) => {
    setSelected((prev) =>
      prev.includes(algorithm) ? prev.filter((a) => a !== algorithm) : [...prev, algorithm],
    );
  }, []);

  const handleAddCustomObservation = useCallback(() => {
    const name = customAlgorithm.trim();
    if (name.length === 0) {
      setCustomError('Please enter a non-empty algorithm name.');
      return;
    }
    if (name.length > 128) {
      setCustomError('Algorithm name must be at most 128 characters.');
      return;
    }
    setCustomError('');
    setSelected((prev) => unique([...prev, name]));
    setCustomAlgorithm('');
  }, [customAlgorithm]);

  const handleClearAll = useCallback(() => {
    setTarget('');
    setSelected([]);
    setCustomAlgorithm('');
    setCustomError('');
    setReport(null);
    setError(null);
  }, []);

  const submitScan = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setReport(null);
    const result = await scan(
      target.trim(),
      selected.map((algorithm) => ({ algorithm })),
    );
    setIsLoading(false);
    if (result.ok) {
      setReport(result.data);
    } else {
      setError(result.error);
      // On error, re-probe the backend health so the header pill does not
      // get stuck showing "online" if the backend has gone away.
      const h = await checkHealth();
      setHealth(h);
    }
  }, [target, selected]);

  const handleRetry = useCallback(() => {
    if (!isLoading) submitScan();
  }, [isLoading, submitScan]);

  const handleDismissError = useCallback(() => {
    setError(null);
  }, []);

  const showResults = useMemo(() => Boolean(report), [report]);

  return (
    <div className="app-shell">
      <Navbar activeTab={activeTab} onSelectTab={setActiveTab} health={health} />

      <main className="app-main">
        {activeTab === 'dashboard' && (
          <DashboardView
            report={report}
            onNavigateToScan={() => setActiveTab('analyzer')}
            target={target}
            selected={selected}
          />
        )}

        {activeTab === 'inventory' && (
          <InventoryView
            report={report}
            onScanTarget={(t, algs) => {
              setTarget(t);
              setSelected(algs);
              setActiveTab('analyzer');
            }}
          />
        )}

        {activeTab === 'analyzer' && (
          <div className="view-container analyzer-view">
            <header className="view-header">
              <h2>Readiness Analyzer &amp; Local Observation Scanner</h2>
              <p>
                Configure target observations and execute end-to-end cryptographic risk analysis.
              </p>
            </header>

            <ScanForm
              target={target}
              onTargetChange={setTarget}
              selected={selected}
              onToggleObservation={handleToggleObservation}
              customAlgorithm={customAlgorithm}
              onCustomAlgorithmChange={setCustomAlgorithm}
              onAddCustomObservation={handleAddCustomObservation}
              customError={customError}
              onClearAll={handleClearAll}
              onSubmit={submitScan}
              isLoading={isLoading}
            />

            {isLoading ? <LoadingIndicator /> : null}

            {error && !isLoading ? (
              <ErrorBanner error={error} onRetry={handleRetry} onDismiss={handleDismissError} />
            ) : null}

            {showResults && !isLoading ? <ResultsDashboard report={report} /> : null}

            {!showResults && !isLoading && !error ? <EmptyState /> : null}
          </div>
        )}

        {activeTab === 'graph' && <DependencyGraphView report={report} />}

        {activeTab === 'dsa' && <DsaLabView />}

        {activeTab === 'catalog' && <CatalogView />}
      </main>

      <footer className="app-footer">
        <p>
          SPARTAN v0.1 — Cybersecurity Readiness &amp; DSA Analysis Platform. No network scanning.
        </p>
      </footer>
    </div>
  );
}

export default App;
