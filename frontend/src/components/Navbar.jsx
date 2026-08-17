import { useCallback } from 'react';
import { TABS } from '../constants/tabs.js';

export default function Navbar({ activeTab, onSelectTab, health }) {
  const reachable = health && health.ok;

  const handleTabClick = useCallback(
    (tabId) => {
      onSelectTab(tabId);
    },
    [onSelectTab],
  );

  return (
    <header className="app-header" role="banner">
      <div className="header-top">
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
      </div>

      <nav className="header-nav" aria-label="Main Navigation">
        <ul className="nav-tabs" role="tablist">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <li key={tab.id} role="presentation">
                <button
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`nav-tab ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleTabClick(tab.id)}
                >
                  <span className="tab-icon" aria-hidden="true">
                    {tab.icon}
                  </span>
                  <span className="tab-label">{tab.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
