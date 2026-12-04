import React, { useMemo, useState } from 'react';
import ProbabilityCell from './ProbabilityCell';
import {
    buildKeyLengthMetrics,
    buildVigenereRankingRows,
    getVigenereVerdict,
} from '../utils/cryptoUtils';

function VerdictCallout({ verdict, data, activeLangName, copied, onCopyText }) {
    if (!verdict) return null;
    const pct = (verdict.winner.probability * 100).toFixed(2);

    if (verdict.kind === 'not_vigenere') {
        return (
            <div className="callout callout--danger" role="status">
                <strong>To najpewniej nie jest szyfr Vigenère’a ({pct}%).</strong>
                <p>
                    Żaden z przetestowanych kluczy (długości 1–{data.key_lengths.length}) nie daje tekstu bardziej
                    zbliżonego do języka ({activeLangName}) niż losowy ciąg liter. Może to być np. szyfr Playfair lub tekst losowy.
                </p>
            </div>
        );
    }

    if (verdict.kind === 'uncertain') {
        return (
            <div className="callout callout--warning" role="status">
                <strong>Wynik niepewny — najwyższa pewność to tylko {pct}%.</strong>
                <p>
                    Szyfrogram jest prawdopodobnie zbyt krótki lub zawiera mało liter alfabetu ({data.letter_count}),
                    aby model NLTK jednoznacznie wskazał klucz. Spróbuj dłuższego tekstu.
                </p>
            </div>
        );
    }

    if (verdict.kind === 'unreliable') {
        return (
            <div className="callout callout--warning" role="status">
                <div className="vigenere-verdict-row">
                    <div>
                        <strong>
                            Najbardziej prawdopodobny klucz: <code>{verdict.winner.key}</code> ({pct}%), ale próbka jest krótka.
                        </strong>
                        <p>
                            Dla długości klucza {verdict.winner.key_length} na jedną kolumnę przypada mniej niż 10 liter
                            (łącznie {data.letter_count} liter alfabetu), więc wynik analizy częstości może wymagać weryfikacji.
                        </p>
                    </div>
                    <button type="button" className="link-button" onClick={() => onCopyText(verdict.winner.text)}>
                        {copied ? 'Skopiowano ✓' : 'Kopiuj tekst'}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="callout callout--success" role="status">
            <div className="vigenere-verdict-row">
                <div>
                    <strong>
                        Złamano klucz: <code>{verdict.winner.key}</code> (długość {verdict.winner.key_length}, pewność {pct}%).
                    </strong>
                    <p>
                        Analiza kolumn (IoC + test Kasiskiego + χ²) i korekta modelem NLTK jednoznacznie odzyskały tekst jawny.
                    </p>
                </div>
                <button type="button" className="link-button" onClick={() => onCopyText(verdict.winner.text)}>
                    {copied ? 'Skopiowano ✓' : 'Kopiuj tekst'}
                </button>
            </div>
        </div>
    );
}

export default function VigenereBreakSection({
    data,
    activeLangInfo,
    selectedCandidateLength,
    onSelectCandidateLength,
    onInspectColumn,
    inspectedColumn,
    confidenceThreshold = 0.8,
}) {
    const [copied, setCopied] = useState(false);

    const rankingRows = useMemo(() => buildVigenereRankingRows(data), [data]);
    const keyLengthMetrics = useMemo(() => buildKeyLengthMetrics(data), [data]);
    const verdict = useMemo(
        () => getVigenereVerdict(data, rankingRows, confidenceThreshold),
        [data, rankingRows, confidenceThreshold],
    );

    const activeCandidate = useMemo(() => {
        if (!data?.candidates?.length) return null;
        return (
            data.candidates.find((c) => c.key_length === selectedCandidateLength) ||
            data.candidates[0]
        );
    }, [data, selectedCandidateLength]);

    const handleCopyText = (text) => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <section className="brute-force-section" aria-label="Wyniki łamania szyfru Vigenère’a">
            <div className="brute-force-header">
                <div>
                    <h3 className="brute-force-title">
                        Wyniki Łamania — Szyfr Vigenère’a (długości 1–{data.key_lengths.length}, {activeLangInfo.name})
                    </h3>
                    <p className="brute-force-subtitle">
                        Szacowanie długości klucza (IoC kolumn + test Kasiskiego), rozkład χ² dla każdej kolumny oraz korekta modelem trygramowym NLTK.
                    </p>
                </div>
                <span className="badge badge--crypto">NLTK + IoC / Kasiski</span>
            </div>

            <VerdictCallout
                verdict={verdict}
                data={data}
                activeLangName={activeLangInfo.name}
                copied={copied}
                onCopyText={handleCopyText}
            />

            <details className="callout callout--info brute-force-explainer">
                <summary><strong>Jak działa ten atak na Vigenère’a? (4 kroki)</strong></summary>
                <p>
                    1. <strong>Długość klucza (L):</strong> szyfrogram jest dzielony na <em>L</em> kolumn (co <em>L</em>-ta litera). Dla właściwego <em>L</em> średni Indeks Koincydencji (IoC) kolumn zbliża się do IoC języka ({data.expected_ioc.toFixed(4)}) zamiast losowego ({data.random_ioc.toFixed(4)}), a test Kasiskiego zlicza odległości między powtarzającymi się trygramami.
                </p>
                <p>
                    2. <strong>Łamanie kolumn (χ²):</strong> każda kolumna jest zwykłym szyfrem Cezara — algorytm szuka przesunięcia najbliższego rozkładowi liter języka.
                </p>
                <p>
                    3. <strong>Korekta NLTK:</strong> dla 3 najlepszych długości klucza model trygramowy NLTK poprawia przesunięcia kolumn, jeśli kontekst sąsiednich liter daje bardziej naturalny tekst.
                </p>
                <p>
                    4. <strong>Ranking softmax:</strong> kandydaci dostają karę za długość klucza (aby np. powtórzone <code>KOTKOT</code> nie wygrywało z krótszym <code>KOT</code>) i konkurują w jednym softmaxie z hipotezą „Nie Vigenère”.
                </p>
            </details>

            <div className="brute-force-table-wrapper">
                <table className="brute-force-table">
                    <thead>
                        <tr>
                            <th scope="col" className="vigenere-th-key">Klucz</th>
                            <th scope="col" style={{ width: '170px' }}>Pewność NLTK</th>
                            <th scope="col" className="brute-force-th-result">Odszyfrowany tekst (Kandydat)</th>
                            <th scope="col" style={{ width: '135px' }}>Kolumny</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rankingRows.map((cand, idx) => {
                            const isTopWinner = idx === 0;
                            if (cand.isNotVigenere) {
                                return (
                                    <tr
                                        key="not-vigenere"
                                        className={`brute-force-row brute-force-row--not-caesar ${isTopWinner ? 'brute-force-row--not-caesar-best' : ''}`}
                                    >
                                        <td className="brute-force-cell-key">
                                            <span className="key-pill key-pill--not-caesar">Nie Vigenère</span>
                                            {isTopWinner && (
                                                <span className="nltk-best-tag nltk-best-tag--danger">#1 NLTK</span>
                                            )}
                                        </td>
                                        <td>
                                            <ProbabilityCell probability={cand.probability} danger />
                                        </td>
                                        <td className="brute-force-cell-result brute-force-cell-result--muted">
                                            Żaden klucz nie daje tekstu bardziej podobnego do języka naturalnego niż losowe litery.
                                        </td>
                                        <td>—</td>
                                    </tr>
                                );
                            }

                            const isSelected = activeCandidate?.key_length === cand.key_length;
                            return (
                                <tr
                                    key={cand.key_length}
                                    className={`brute-force-row ${isTopWinner ? 'brute-force-row--best' : ''} ${isSelected ? 'vigenere-row--selected' : ''}`}
                                >
                                    <td className="brute-force-cell-key">
                                        <span className="key-pill" title={`Długość klucza: ${cand.key_length}`}>
                                            {cand.key}
                                        </span>
                                        <span className="vigenere-len-tag">L={cand.key_length}</span>
                                        {isTopWinner && <span className="nltk-best-tag">#1 NLTK</span>}
                                    </td>
                                    <td>
                                        <ProbabilityCell probability={cand.probability} />
                                    </td>
                                    <td className="brute-force-cell-result">{cand.text}</td>
                                    <td>
                                        <button
                                            type="button"
                                            className={`link-button ${isSelected ? 'vigenere-inspect-btn--active' : ''}`}
                                            onClick={() => onSelectCandidateLength(cand.key_length)}
                                        >
                                            {isSelected ? 'Wybrane ✓' : `Kolumny (${cand.key_length})`}
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <div className="vigenere-diagnostics-grid">
                <div className="vigenere-diag-panel">
                    <div className="vigenere-diag-header">
                        <h4>Szacowanie długości klucza (IoC &amp; Kasiski)</h4>
                        <div className="vigenere-ioc-refs">
                            <span className="metadata-badge">
                                IoC języka: <strong>{data.expected_ioc.toFixed(4)}</strong>
                            </span>
                            <span className="metadata-badge">
                                IoC losowe: <strong>{data.random_ioc.toFixed(4)}</strong>
                            </span>
                            <span className="metadata-badge">
                                Liter: <strong>{data.letter_count}</strong>
                            </span>
                        </div>
                    </div>

                    <div className="vigenere-diag-scroll">
                        <table className="vigenere-mini-table">
                            <thead>
                                <tr>
                                    <th scope="col">L</th>
                                    <th scope="col">Średnie IoC kolumn</th>
                                    <th scope="col">Kasiski</th>
                                </tr>
                            </thead>
                            <tbody>
                                {keyLengthMetrics.map((item) => {
                                    const isSelected = activeCandidate?.key_length === item.key_length;
                                    return (
                                        <tr
                                            key={item.key_length}
                                            className={`vigenere-mini-row ${item.isWinningLength ? 'vigenere-mini-row--winner' : ''} ${isSelected ? 'vigenere-mini-row--selected' : ''}`}
                                            onClick={() => onSelectCandidateLength(item.key_length)}
                                            title="Kliknij, aby zobaczyć analizę kolumn dla tej długości klucza"
                                        >
                                            <td>
                                                <strong>{item.key_length}</strong>
                                                {item.isWinningLength && <span className="nltk-best-tag">#1</span>}
                                            </td>
                                            <td>
                                                <div className="vigenere-ioc-cell">
                                                    <span className="vigenere-mono">{item.average_ioc.toFixed(4)}</span>
                                                    <div className="prob-bar-track">
                                                        <div
                                                            className={`prob-bar-fill ${item.isWinningLength ? '' : 'vigenere-ioc-bar'}`}
                                                            style={{ width: `${item.iocPercent}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <span className={`vigenere-kasiski-badge ${item.isPeakKasiski ? 'vigenere-kasiski-badge--peak' : ''}`}>
                                                    {item.kasiski_votes}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>

                {activeCandidate && (
                    <div className="vigenere-diag-panel">
                        <div className="vigenere-diag-header">
                            <h4>
                                Analiza kolumn dla klucza <code>{activeCandidate.key}</code> (L={activeCandidate.key_length})
                            </h4>
                            <span className="vigenere-diag-hint">
                                Każda kolumna to osobny szyfr Cezara — kliknij „Na wykres”, aby obejrzeć jej rozkład.
                            </span>
                        </div>

                        <div className="vigenere-columns-list">
                            {activeCandidate.columns.map((col) => {
                                const wasRefined = col.shift !== col.frequency_shift;
                                const isInspected =
                                    inspectedColumn &&
                                    inspectedColumn.key === activeCandidate.key &&
                                    inspectedColumn.keyLength === activeCandidate.key_length &&
                                    inspectedColumn.index === col.index;

                                return (
                                    <div
                                        key={col.index}
                                        className={`vigenere-column-card ${isInspected ? 'vigenere-column-card--active' : ''}`}
                                    >
                                        <div className="vigenere-column-card__top">
                                            <div className="vigenere-column-card__meta">
                                                <span className="vigenere-col-idx">Kolumna #{col.index + 1}</span>
                                                <span className="key-pill">{col.key_letter}</span>
                                                <span className="metadata-badge">
                                                    Skok: <strong>+{col.shift}</strong>
                                                </span>
                                                {wasRefined && (
                                                    <span
                                                        className="vigenere-refined-badge"
                                                        title="Model trygramowy NLTK skorygował przesunięcie wybrane przez samo χ²"
                                                    >
                                                        NLTK poprawił z +{col.frequency_shift}
                                                    </span>
                                                )}
                                            </div>
                                            <button
                                                type="button"
                                                className="link-button"
                                                onClick={() => onInspectColumn(activeCandidate, col)}
                                            >
                                                {isInspected ? 'Na wykresie ✓' : 'Na wykres'}
                                            </button>
                                        </div>
                                        <div className="vigenere-column-card__letters">
                                            <span>
                                                {col.letters.length > 44 ? `${col.letters.slice(0, 44)}…` : col.letters}
                                            </span>
                                            <span className="vigenere-col-count">({col.letters.length} lit.)</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
}
