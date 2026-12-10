import React, { useState } from 'react';

const CIPHER_HISTORIES = {
    caesar: {
        title: 'Zasada działania i Historia: Szyfr Cezara',
        badge: 'Rzymska Starożytność',
        howItWorks: {
            title: 'Jak działa Szyfr Cezara? (Wyjaśnienie krok po kroku)',
            summary:
                'Szyfr monoalfabetyczny — każdą literę tekstu przesuwamy w alfabecie o dokładnie taką samą, stałą liczbę pozycji (klucz).',
            content: (
                <>
                    <p>
                        <strong>Szyfr Cezara</strong> to najprostszy szyfr podstawieniowy. Wyobraź sobie alfabet zapisany na okręgu: każda litera ma swój numer (w polskim alfabecie od <strong>0 dla A</strong> do <strong>31 dla Ż</strong>).
                    </p>
                    <div className="callout callout--info">
                        <strong>Algorytm w 3 prostych krokach:</strong>
                        <ol>
                            <li>Wybierz stałą liczbę — <strong>klucz przesunięcia (k)</strong>, np. <code>k = +3</code>.</li>
                            <li>Dla każdej litery tekstu jawnego odlicz w alfabecie <strong>k miejsc w prawo</strong> (a przy deszyfrowaniu — <strong>k miejsc w lewo</strong>).</li>
                            <li>Jeśli dojdziesz do końca alfabetu (litera <strong>Ż</strong>), zawijasz liczenie z powrotem na początek (<strong>A</strong>) — matematycznie zapisujemy to jako resztę z dzielenia: <code>(indeks + k) mod N</code>.</li>
                        </ol>
                    </div>
                    <h4>Przykład słowny (polski alfabet, klucz +3)</h4>
                    <p>
                        Szyfrujemy słowo <strong>KOT</strong>: litera <strong>K</strong> (przesunięta o 3: L, Ł, M) staje się <strong>M</strong>, litera <strong>O</strong> (Ó, P, R) staje się <strong>R</strong>, a <strong>T</strong> (U, W, Y) staje się <strong>Y</strong>. Otrzymujemy szyfrogram <strong>MRY</strong>. Spacje, cyfry i znaki interpunkcyjne nie należą do alfabetu, więc zostają bez zmian.
                    </p>
                </>
            ),
        },
        origin: {
            title: 'Pochodzenie i Juliusz Cezar',
            summary:
                'Szyfr został nazwany na cześć rzymskiego wodza i dyktatora Juliusza Cezara (100–44 p.n.e.), który używał go do ochrony wojskowej korespondencji z dowódcami swoich legionów.',
            content: (
                <>
                    <p>
                        Według rzymskiego historyka Swetoniusza (<em>Żywoty cezarów</em>), Cezar stosował przesunięcie o <strong>3 pozycje</strong> (litera A stawała się D, B stawała się E itd.):
                    </p>
                    <blockquote className="history-quote">
                        „Jeśli miał coś poufnego do przekazania, pisał to szyfrem, to znaczy zmieniając porządek liter tak, aby żadne słowo nie mogło być odczytane. Kto chciałby to odcyfrować, musiał zamienić czwartą literę alfabetu, czyli D, na A i tak dalej.”
                    </blockquote>
                    <p>
                        W starożytnym Rzymie większość wrogów Cezara była niepiśmienna, a nawet piśmienni nie potrafili rozpoznać w zaszyfrowanym tekście języka łacińskiego, co czyniło szyfr wówczas wystarczająco skutecznym.
                    </p>
                </>
            ),
        },
        vulnerability: {
            title: 'Podatności i Słabe Punkty (Brute Force & NLTK)',
            summary:
                'Szyfr Cezara posiada krytyczną słabość: przestrzeń kluczy wynosi zaledwie 25 w alfabecie łacińskim (lub 31 w polskim), co czyni go całkowicie bezbronnym wobec ataku Brute Force.',
            content: (
                <>
                    <div className="callout callout--danger">
                        <strong>Kluczowa luka bezpieczeństwa:</strong>
                        <p>
                            Dla alfabetu angielskiego/łacińskiego istnieje tylko <strong>25 nietrywialnych kluczy</strong> (przesunięcie o 26 daje ten sam tekst). Dla polskiego alfabetu są to <strong>31 klucze</strong>.
                        </p>
                    </div>
                    <h4>Atak siłowy (Brute Force) z modelem językowym NLTK</h4>
                    <p>
                        Kryptoanalityk nie potrzebuje żadnej wiedzy o kluczu. Komputer generuje wszystkie możliwe przesunięcia w ułamku milisekundy, a model trigramowy wytrenowany na korpusie <strong>NLTK (udhr2)</strong> automatycznie oblicza prawdopodobieństwo każdego kandydata i wskazuje właściwy tekst jawny.
                    </p>
                    <h4>Kryptoanaliza częstotliwościowa</h4>
                    <p>
                        Jako szyfr monoalfabetyczny, Szyfr Cezara nie zmienia proporcji występowania liter. Najczęstsza litera w szyfrogramie najprawdopodobniej odpowiada najczęstszej literze w języku (np. <strong>A</strong> lub <strong>E</strong>). Różnica ich pozycji od razu demaskuje wartość klucza.
                    </p>
                </>
            ),
        },
        trivia: {
            title: 'Ciekawostka: ROT13',
            content: (
                <p>
                    Współczesnym wariantem szyfru Cezara jest <strong>ROT13</strong> (przesunięcie o 13 pozycji w 26-literowym alfabecie łacińskim). Ponieważ 13 to dokładnie połowa z 26, ta sama funkcja służy zarówno do szyfrowania, jak i deszyfrowania! Był powszechnie stosowany na forach Usenet do ukrywania spoilerów i puent dowcipów.
                </p>
            ),
        },
        sources: {
            title: 'Źródła i literatura',
            summary: 'Źródła antyczne oraz współczesne opracowania historyczne i kryptograficzne.',
            items: [
                {
                    author: 'Gajusz Swetoniusz Trankwillus',
                    title: 'Żywoty cezarów (De vita Caesarum), ks. I: Boski Juliusz, rozdz. 56',
                    details: 'ok. 121 n.e. — najstarszy zachowany opis szyfru przesuwającego stosowanego przez Juliusza Cezara.',
                    url: 'https://pl.wikipedia.org/wiki/Szyfr_Cezara',
                },
                {
                    author: 'Kasjusz Dion',
                    title: 'Historia rzymska (Historia Romana), ks. XL, rozdz. 9',
                    details: 'III w. n.e. — relacja potwierdzająca użycie szyfru w korespondencji wojskowej Cezara.',
                },
                {
                    author: 'David Kahn',
                    title: 'Łamacze kodów. Historia tajnopisów od starożytności do Internetu (The Codebreakers)',
                    details: 'Wydawnictwa Naukowo-Techniczne / Scribner (1996) — rozdział poświęcony kryptografii starożytnej.',
                },
                {
                    author: 'Simon Singh',
                    title: 'Księga szyfrów (The Code Book)',
                    details: 'Wydawnictwo Albatros (2001) — omówienie szyfru Cezara i podstaw kryptoanalizy częstotliwościowej.',
                },
            ],
        },
    },
    vigenere: {
        title: 'Zasada działania i Historia: Szyfr Vigenère’a',
        badge: 'Renesans i Złamanie w XIX w.',
        howItWorks: {
            title: 'Jak działa Szyfr Vigenère’a? (Wyjaśnienie krok po kroku)',
            summary:
                'Szyfr polialfabetyczny — zamiast jednego stałego przesunięcia używa powtarzanego słowa kluczowego, dzięki czemu każda litera może mieć inne przesunięcie.',
            content: (
                <>
                    <p>
                        <strong>Szyfr Vigenère’a</strong> to ulepszony Szyfr Cezara. Zamiast jednej liczby jako klucza podajemy <strong>słowo kluczowe</strong> (np. <code>KLUCZ</code>). Każda litera tego słowa wyznacza inne przesunięcie (jej pozycję w alfabecie: A = 0, Ą = 1, B = 2 itd.).
                    </p>
                    <div className="callout callout--info">
                        <strong>Algorytm w 3 prostych krokach:</strong>
                        <ol>
                            <li>Zapisz słowo kluczowe cyklicznie pod kolejnymi literami wiadomości (np. <code>KLUCZKLUCZ...</code>), pomijając spacje i znaki interpunkcyjne.</li>
                            <li>Każdą literę wiadomości zaszyfruj jak w Szyfrze Cezara, używając jako przesunięcia numeru litery klucza stojącej dokładnie pod nią: <code>(indeks_tekstu + indeks_klucza) mod N</code>.</li>
                            <li>Przy deszyfrowaniu wykonaj operację odwrotną — odejmij indeks litery klucza: <code>(indeks_szyfrogramu - indeks_klucza) mod N</code>.</li>
                        </ol>
                    </div>
                    <h4>Dlaczego to takie skuteczne?</h4>
                    <p>
                        Jeśli w tekście jawnym litera <strong>A</strong> pojawi się kilka razy, to pod literą klucza <strong>K</strong> zamieni się w <strong>K</strong>, a pod literą <strong>L</strong> zamieni się w <strong>L</strong>. Dzięki temu pojedyncza litera nie ma już jednego stałego odpowiednika, co „spłaszcza” wykres częstotliwości.
                    </p>
                </>
            ),
        },
        origin: {
            title: '„Szyfr nie do złamania” (Le Chiffre Indéchiffrable)',
            summary:
                'Przez ponad 300 lat Szyfr Vigenère’a uchodził za absolutnie niemożliwy do złamania (le chiffre indéchiffrable). Dopiero w XIX wieku opracowano metody jego skutecznej kryptoanalizy.',
            content: (
                <>
                    <p>
                        Choć nosi nazwisko francuskiego dyplomaty <strong>Blaise&apos;a de Vigenère</strong> (który opisał go w 1586 roku), prawdziwym twórcą idei polialfabetycznego szyfrowania ze słowem kluczowym był włoski kryptograf <strong>Giovan Battista Bellaso</strong> w 1553 roku, bazujący na tablicy <em>Tabula Recta</em> opata Johannesa Trithemiusa.
                    </p>
                    <p>
                        W odróżnieniu od szyfrów monoalfabetycznych, ta sama litera tekstu jawnego (np. „A”) może w zależności od pozycji w słowie kluczowym zostać zaszyfrowana jako różne litery, a ta sama litera szyfrogramu może oznaczać zupełnie inne znaki źródłowe.
                    </p>
                </>
            ),
        },
        vulnerability: {
            title: 'Jak analiza częstotliwościowa pozwala złamać Vigenère’a',
            summary:
                'Wykrycie powtórzeń w tekście i analiza częstotliwościowa pozwalają najpierw poznać długość hasła, a następnie rozbić szyfr na niezależne szyfry Cezara.',
            content: (
                <>
                    <div className="callout callout--info">
                        <strong>Metodologia łamania szyfru w 2 krokach:</strong>
                        <ol>
                            <li>Odgadnięcie długości klucza <em>L</em> (Metoda Kasiskiego / Test Friedmana).</li>
                            <li>Rozbicie szyfrogramu na <em>L</em> podtekstów i analiza częstotliwości każdego z nich.</li>
                        </ol>
                    </div>
                    <h4>Test Kasiskiego (1863 r.)</h4>
                    <p>
                        Major pruski Friedrich Kasiski zauważył, że powtarzające się fragmenty tekstu jawnego zaszyfrowane tym samym fragmentem cyklicznego klucza dają identyczne sekwencje w szyfrogramie. Odległości pomiędzy powtórzeniami są wielokrotnościami długości klucza!
                    </p>
                    <h4>Test Friedmana (Indeks Koincydencji)</h4>
                    <p>
                        William Friedman w latach 20. XX wieku wprowadził miarę statystyczną – <strong>indeks koincydencji (IoC)</strong>. W języku naturalnym prawdopodobieństwo wylosowania dwóch takich samych liter wynosi ~0.060-0.068. W tekście zaszyfrowanym Vigenèrem spada ono ku wartości losowej (~0.038).
                    </p>
                </>
            ),
        },
        trivia: {
            title: 'Wojna Secesyjna i Charles Babbage',
            content: (
                <p>
                    Szyfr Vigenère&apos;a był szeroko używany m.in. przez Konfederację w trakcie Wojny Secesyjnej (1861–1865). Angielski polimat <strong>Charles Babbage</strong> złamał ten szyfr już w 1854 roku, jednak armia brytyjska utrzymała jego metodę w ścisłej tajemnicy ze względów militarnych podczas Wojny Krymskiej.
                </p>
            ),
        },
        sources: {
            title: 'Źródła i literatura',
            summary: 'Traktaty renesansowe oraz klasyczne publikacje z dziedziny kryptoanalizy.',
            items: [
                {
                    author: 'Giovan Battista Bellaso',
                    title: 'La cifra del Sig. Giovan Battista Bellaso',
                    details: 'Wenecja (1553) — pierwsza publikacja opisująca szyfrowanie polialfabetyczne z użyciem słowa kluczowego.',
                },
                {
                    author: 'Blaise de Vigenère',
                    title: 'Traicté des chiffres, ou secrètes manières d\'escrire',
                    details: 'Paryż (1586) — traktat popularyzujący tablice polialfabetyczne i szyfr z autokluczem.',
                    url: 'https://pl.wikipedia.org/wiki/Szyfr_Vigen%C3%A8re%E2%80%99a',
                },
                {
                    author: 'Johannes Trithemius',
                    title: 'Polygraphiae libri sex',
                    details: '1518 — najstarsze drukowane źródło opisujące tablicę Tabula Recta.',
                },
                {
                    author: 'Friedrich Wilhelm Kasiski',
                    title: 'Die Geheimschriften und die Dechiffrir-Kunst',
                    details: 'Berlin (1863) — pierwsza opublikowana metoda ustalania długości klucza szyfru Vigenère’a.',
                },
                {
                    author: 'William F. Friedman',
                    title: 'The Index of Coincidence and Its Applications in Cryptography',
                    details: 'Riverbank Publication No. 22 (1922) — wprowadzenie indeksu koincydencji (IoC).',
                },
            ],
        },
    },
    playfair: {
        title: 'Zasada działania i Historia: Szyfr Playfair',
        badge: 'Epoka Wiktoriańska i I Wojna Światowa',
        howItWorks: {
            title: 'Jak działa Szyfr Playfair? (Wyjaśnienie krok po kroku)',
            summary:
                'Szyfr digraficzny — zamiast pojedynczych liter szyfruje całe pary znaków (digramy) przy użyciu kwadratowej siatki 5×5 zbudowanej ze słowa kluczowego.',
            content: (
                <>
                    <p>
                        <strong>Szyfr Playfair</strong> działa na parach liter. Aby zmieścić 26 liter alfabetu łacińskiego w tabeli <strong>5×5 (25 pól)</strong>, litera <strong>J</strong> jest zawsze traktowana jak <strong>I</strong>.
                    </p>
                    <div className="callout callout--info">
                        <strong>Algorytm w 3 prostych krokach:</strong>
                        <ol>
                            <li><strong>Budowa siatki 5×5:</strong> Wpisz do tabeli unikalne litery ze słowa kluczowego (np. <code>ENIGMA</code>), a puste pola dopełnij pozostałymi literami alfabetu A–Z (bez J).</li>
                            <li><strong>Podział tekstu na pary (digramy):</strong> Usuń spacje i podziel wiadomość na pary po 2 litery. Jeśli w parze trafią się dwie takie same litery (np. <code>SS</code> w <em>MESSAGE</em>), rozdziel je literą <strong>X</strong> (powstaje <code>SX</code>). Jeśli na końcu zostanie samotna litera, dopisz do niej <strong>X</strong> (lub <strong>Q</strong> dla pary <code>XX</code>).</li>
                            <li><strong>Zaszyfrowanie każdej pary na siatce:</strong>
                                <ul>
                                    <li><em>Ten sam wiersz</em> — każdą literę zamień na sąsiada po prawej (zawijając wiersz).</li>
                                    <li><em>Ta sama kolumna</em> — każdą literę zamień na sąsiada poniżej (zawijając kolumnę).</li>
                                    <li><em>Prostokąt</em> — utwórz prostokąt z obu liter i zamień każdą na drugi róg w tym samym wierszu.</li>
                                </ul>
                            </li>
                        </ol>
                    </div>
                    <h4>Deszyfrowanie</h4>
                    <p>
                        Przy deszyfrowaniu wykonujemy dokładnie te same kroki, tylko w wierszu przesuwamy się o 1 pole w <strong>lewo</strong>, a w kolumnie o 1 pole w <strong>górę</strong>. Reguła prostokąta jest symetryczna — działa identycznie w obie strony!
                    </p>
                </>
            ),
        },
        origin: {
            title: 'Charles Wheatstone i Baron Playfair (1854 r.)',
            summary:
                'Pierwszy w historii praktyczny szyfr digraficzny (szyfrujący pary liter zamiast pojedynczych znaków), wynaleziony w 1854 roku przez fizyka Charlesa Wheatstone’a.',
            content: (
                <>
                    <p>
                        Choć algorytm wymyślił <strong>Charles Wheatstone</strong>, nazwa pochodzi od jego przyjaciela, szkockiego barona <strong>Lyona Playfaira</strong>, który intensywnie promował ten szyfr wśród brytyjskich elit rządowych i wojskowych.
                    </p>
                    <p>
                        Brytyjskie Ministerstwo Spraw Zagranicznych początkowo odrzuciło szyfr, twierdząc, że jest „zbyt skomplikowany dla dyplomatów”. Wheatstone udowodnił wówczas, że trzech na czterech chłopców z pobliskiej szkoły podstawowej potrafi nauczyć się go w 15 minut. Szyfr służył armii brytyjskiej w II wojnie burskiej, I wojnie światowej oraz częściowo podczas II wojny światowej.
                    </p>
                </>
            ),
        },
        vulnerability: {
            title: 'Podatności Szyfru Playfair (Analiza Digramów)',
            summary:
                'Szyfrowanie par liter niszczy klasyczny wykres częstotliwości pojedynczych znaków, ale pozostawia wyraźne ślady statystyczne w parach liter (digramach).',
            content: (
                <>
                    <div className="callout callout--info">
                        <strong>Dlaczego jest silniejszy niż Cezar, ale wciąż łamliwy?</strong>
                        <p>
                            Zamiast 25 pojedynczych liter, kryptoanalityk musi analizować <strong>600 możliwych digramów</strong> (par znaków). Mimo to struktura siatki 5x5 nakłada sztywne ograniczenia matematyczne.
                        </p>
                    </div>
                    <h4>Brak samopodstawień i symetria</h4>
                    <p>
                        Żadna litera w Playfair nigdy nie zaszyfruje się sama w siebie, a jeśli para <strong>AB</strong> daje <strong>XY</strong>, to odwrócona para <strong>BA</strong> zawsze da <strong>YX</strong>! Ułatwia to rekonstrukcję wierszy i kolumn macierzy 5x5 na podstawie typowych dwuznaków języka (np. ang. <em>TH, HE, IN, ER</em>).
                    </p>
                    <h4>Wspinaczka górska (Simulated Annealing)</h4>
                    <p>
                        Współczesne komputery łamią szyfr Playfair bez znajomości klucza w kilka sekund, stosując algorytmy optymalizacyjne (np. symulowane wyżarzanie) oceniane modelami n-gramowymi języka naturalnego.
                    </p>
                </>
            ),
        },
        trivia: {
            title: 'Ciekawostka: Ocalenie Johna F. Kennedy’ego (PT-109)',
            content: (
                <p>
                    W sierpniu 1943 roku podczas walk na Pacyfiku kuter torpedowy <strong>PT-109</strong> dowodzony przez przyszłego prezydenta USA <strong>Johna F. Kennedy’ego</strong> został staranowany przez japoński niszczyciel. Australijski strażnik wybrzeża nadał meldunek ratunkowy o rozbitkach zaszyfrowany właśnie <strong>szyfrem Playfair</strong>, co pozwoliło bezpiecznie uratować załogę!
                </p>
            ),
        },
        sources: {
            title: 'Źródła i literatura',
            summary: 'Opracowania historyczne dotyczące szyfru Wheatstone’a–Playfaira i epizodu PT-109.',
            items: [
                {
                    author: 'Charles Wheatstone & Lyon Playfair',
                    title: 'Dokumentacja szyfru digraficznego z siatką 5×5',
                    details: '1854 — opis oryginalnej metody opracowanej przez Charlesa Wheatstone’a i promowanej przez Lorda Playfaira.',
                    url: 'https://pl.wikipedia.org/wiki/Szyfr_Playfair',
                },
                {
                    author: 'David Kahn',
                    title: 'The Codebreakers: The Comprehensive History of Secret Communication from Ancient Times to the Internet',
                    details: 'Scribner (1996) — historia zastosowań wojskowych podczas wojen burskich oraz I i II wojny światowej.',
                },
                {
                    author: 'Simon Singh',
                    title: 'Księga szyfrów (The Code Book)',
                    details: 'Wydawnictwo Albatros (2001) — analiza własności digramowych szyfru Playfair.',
                },
                {
                    author: 'Robert J. Donovan',
                    title: 'PT 109: John F. Kennedy in World War II',
                    details: 'McGraw-Hill (1961) — relacja z nadania meldunku ratunkowego szyfrem Playfair na Pacyfiku w 1943 r.',
                },
            ],
        },
    },
};

export default function CipherHistoryInfo({ cipherType = 'caesar' }) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [openSections, setOpenSections] = useState({
        howItWorks: true,
        origin: true,
        vulnerability: false,
        trivia: false,
        sources: false,
    });

    const data = CIPHER_HISTORIES[cipherType];
    if (!data) return null;

    const toggleSection = (key) => {
        setOpenSections((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
    };

    return (
        <>
            <button
                type="button"
                className="secondary-button"
                onClick={() => setIsModalOpen(true)}
                style={{ marginTop: '0.5rem', width: 'auto', minWidth: '200px' }}
            >
                Zasada działania i historia
            </button>

            {isModalOpen && (
                <div
                    className="modal-overlay"
                    onClick={() => setIsModalOpen(false)}
                >
                    <div
                        className="modal-content"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            className="modal-close-btn"
                            onClick={() => setIsModalOpen(false)}
                            aria-label="Zamknij okno edukacyjne"
                        >
                            ✖
                        </button>

                        <aside className="cipher-history-panel" aria-label="Zasada działania i informacje historyczne" style={{ boxShadow: 'none', border: 'none', padding: 0 }}>
                            <div className="cipher-history-panel__header" style={{ marginBottom: '1.5rem', paddingRight: '2rem' }}>
                                <span className="badge badge--history">{data.badge}</span>
                                <h3 className="history-panel-title" style={{ fontSize: '1.5rem', marginTop: '0.5rem' }}>{data.title}</h3>
                                <p className="history-panel-subtitle">
                                    Poznaj dokładny sposób działania algorytmu krok po kroku, jego kontekst historyczny oraz matematyczne słabości.
                                </p>
                            </div>

                            <div className="accordion-list">
                                {data.howItWorks && (
                                    <div className={`accordion-item ${openSections.howItWorks ? 'accordion-item--open' : ''}`}>
                                        <button
                                            type="button"
                                            className="accordion-trigger"
                                            onClick={() => toggleSection('howItWorks')}
                                            aria-expanded={openSections.howItWorks}
                                        >
                                            <div className="accordion-title-box">
                                                <span className="accordion-title">{data.howItWorks.title}</span>
                                                <span className="accordion-summary">{data.howItWorks.summary}</span>
                                            </div>
                                            <span className="accordion-arrow">{openSections.howItWorks ? '▲' : '▼'}</span>
                                        </button>
                                        {openSections.howItWorks && (
                                            <div className="accordion-body">
                                                {data.howItWorks.content}
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className={`accordion-item ${openSections.origin ? 'accordion-item--open' : ''}`}>
                                    <button
                                        type="button"
                                        className="accordion-trigger"
                                        onClick={() => toggleSection('origin')}
                                        aria-expanded={openSections.origin}
                                    >
                                        <div className="accordion-title-box">
                                            <span className="accordion-title">{data.origin.title}</span>
                                            <span className="accordion-summary">{data.origin.summary}</span>
                                        </div>
                                        <span className="accordion-arrow">{openSections.origin ? '▲' : '▼'}</span>
                                    </button>
                                    {openSections.origin && (
                                        <div className="accordion-body">
                                            {data.origin.content}
                                        </div>
                                    )}
                                </div>

                                <div className={`accordion-item accordion-item--vulnerability ${openSections.vulnerability ? 'accordion-item--open' : ''}`}>
                                    <button
                                        type="button"
                                        className="accordion-trigger"
                                        onClick={() => toggleSection('vulnerability')}
                                        aria-expanded={openSections.vulnerability}
                                    >
                                        <div className="accordion-title-box">
                                            <span className="accordion-title">{data.vulnerability.title}</span>
                                            <span className="accordion-summary">{data.vulnerability.summary}</span>
                                        </div>
                                        <span className="accordion-arrow">{openSections.vulnerability ? '▲' : '▼'}</span>
                                    </button>
                                    {openSections.vulnerability && (
                                        <div className="accordion-body">
                                            {data.vulnerability.content}
                                        </div>
                                    )}
                                </div>

                                <div className={`accordion-item ${openSections.trivia ? 'accordion-item--open' : ''}`}>
                                    <button
                                        type="button"
                                        className="accordion-trigger"
                                        onClick={() => toggleSection('trivia')}
                                        aria-expanded={openSections.trivia}
                                    >
                                        <div className="accordion-title-box">
                                            <span className="accordion-title">{data.trivia.title}</span>
                                        </div>
                                        <span className="accordion-arrow">{openSections.trivia ? '▲' : '▼'}</span>
                                    </button>
                                    {openSections.trivia && (
                                        <div className="accordion-body">
                                            {data.trivia.content}
                                        </div>
                                    )}
                                </div>

                                {data.sources && (
                                    <div className={`accordion-item ${openSections.sources ? 'accordion-item--open' : ''}`}>
                                        <button
                                            type="button"
                                            className="accordion-trigger"
                                            onClick={() => toggleSection('sources')}
                                            aria-expanded={openSections.sources}
                                        >
                                            <div className="accordion-title-box">
                                                <span className="accordion-title">{data.sources.title}</span>
                                                <span className="accordion-summary">{data.sources.summary}</span>
                                            </div>
                                            <span className="accordion-arrow">{openSections.sources ? '▲' : '▼'}</span>
                                        </button>
                                        {openSections.sources && (
                                            <div className="accordion-body">
                                                <ol className="history-sources-list">
                                                    {data.sources.items.map((source, idx) => (
                                                        <li key={idx} className="history-source-item">
                                                            <span className="history-source-author">{source.author}</span>
                                                            {', '}
                                                            <span className="history-source-title">{source.title}</span>
                                                            {source.details && (
                                                                <span className="history-source-details"> — {source.details}</span>
                                                            )}
                                                            {source.url && (
                                                                <a
                                                                    href={source.url}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="history-source-link"
                                                                >
                                                                    Źródło ↗
                                                                </a>
                                                            )}
                                                        </li>
                                                    ))}
                                                </ol>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </aside>
                    </div>
                </div>
            )}
        </>
    );
}
