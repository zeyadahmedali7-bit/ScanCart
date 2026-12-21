import React from 'react';

/**
 * ScanStatus
 * ----------
 * Shows the outcome of the most recent scan:
 *   idle     → instructions
 *   scanning → loading animation
 *   success  → detected class, confidence bar, probabilities
 *   unknown  → "Unknown item" message
 *   error    → error message
 */
export default function ScanStatus({ status, result, icons, displayNames }) {
  if (status === 'idle') {
    return (
      <div className="scan-status scan-status--idle">
        <div className="scan-status-icon">🎯</div>
        <div className="scan-status-text">
          Hold a grocery item in the camera frame, then press <kbd>SPACE</kbd>.
        </div>
      </div>
    );
  }

  if (status === 'scanning') {
    return (
      <div className="scan-status scan-status--scanning">
        <div className="scanning-dots">
          <span /><span /><span />
        </div>
        <div className="scan-status-text">Analysing item with AI ensemble…</div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="scan-status scan-status--error">
        <div className="scan-status-icon">⚠️</div>
        <div className="scan-status-text">
          {result?.error || 'Could not reach the backend. Is the server running?'}
        </div>
      </div>
    );
  }

  if (status === 'unknown') {
    return (
      <div className="scan-status scan-status--unknown">
        <div className="scan-status-icon">❓</div>
        <div className="scan-status-text">
          Item not recognised. Try holding it closer and in better lighting.
        </div>
        {result && (
          <div className="confidence-bar-row">
            <span className="confidence-label">Confidence</span>
            <div className="confidence-bar-track">
              <div
                className="confidence-bar-fill confidence-bar-fill--low"
                style={{ width: `${Math.round((result.confidence || 0) * 100)}%` }}
              />
            </div>
            <span className="confidence-pct">
              {Math.round((result.confidence || 0) * 100)}%
            </span>
          </div>
        )}
      </div>
    );
  }

  if (status === 'success' && result) {
    const cls         = result.predicted_class;
    const pct         = Math.round((result.confidence || 0) * 100);
    const icon        = icons[cls]        || '🛒';
    const displayName = displayNames[cls] || cls;

    // Top-3 probabilities for the mini breakdown bar
    const sortedProbs = result.probabilities
      ? Object.entries(result.probabilities)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
      : [];

    return (
      <div className="scan-status scan-status--success">
        <div className="scan-success-row">
          <div className="scan-success-icon">{icon}</div>
          <div>
            <div className="scan-success-class">{displayName}</div>
            <div className="scan-success-sub">Item added to basket</div>
          </div>
        </div>

        {/* Main confidence bar */}
        <div className="confidence-bar-row">
          <span className="confidence-label">Confidence</span>
          <div className="confidence-bar-track">
            <div
              className="confidence-bar-fill"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="confidence-pct">{pct}%</span>
        </div>

        {/* Top-3 probability breakdown */}
        {sortedProbs.length > 0 && (
          <div className="prob-breakdown">
            {sortedProbs.map(([name, prob]) => (
              <div key={name} className="prob-row">
                <span className="prob-icon">{icons[name] || '🛒'}</span>
                <span className="prob-name">{displayNames[name] || name}</span>
                <div className="prob-bar-track">
                  <div
                    className={`prob-bar-fill ${name === cls ? 'prob-bar-fill--top' : ''}`}
                    style={{ width: `${Math.round(prob * 100)}%` }}
                  />
                </div>
                <span className="prob-pct">{Math.round(prob * 100)}%</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return null;
}
