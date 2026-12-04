import React from 'react';

/**
 * Przycisk przełączający oznaczanie spacji kropkami w tekście.
 */
export default function RedSpacesToggleButton({ enabled, onToggle }) {
    return (
        <button
            type="button"
            className={`red-spaces-toggle-btn ${enabled ? 'red-spaces-toggle-btn--active' : ''}`}
            onClick={onToggle}
            aria-pressed={enabled}
            title="Włącz lub wyłącz oznaczanie spacji kropkami w tekście"
        >
            {enabled ? 'Kropki zamiast spacji: Wł.' : 'Kropki zamiast spacji: Wył.'}
        </button>
    );
}
