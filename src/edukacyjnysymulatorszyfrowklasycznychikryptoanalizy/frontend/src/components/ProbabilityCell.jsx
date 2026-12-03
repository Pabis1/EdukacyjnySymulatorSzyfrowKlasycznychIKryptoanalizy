import React from 'react';

export default function ProbabilityCell({ probability, danger = false }) {
    const pct = (probability * 100).toFixed(2);
    return (
        <div className="prob-cell">
            <span className={`prob-text ${danger ? 'prob-text--danger' : ''}`}>{pct}%</span>
            <div className="prob-bar-track">
                <div
                    className={`prob-bar-fill ${danger ? 'prob-bar-fill--danger' : ''}`}
                    style={{ width: `${Math.min(100, Math.max(2, Number(pct)))}%` }}
                />
            </div>
        </div>
    );
}
