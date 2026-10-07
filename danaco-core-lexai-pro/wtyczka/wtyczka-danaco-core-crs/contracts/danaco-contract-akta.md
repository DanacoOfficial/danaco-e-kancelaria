---
name: danaco-contract-akta
description: >-
  Kontrakt agenta etapu akta: rekonstrukcja faktyczno-dowodowa sprawy (chronologia,
  mapa faktów i dowodów, analiza argumentacyjna) oraz silnik hipotezy obalającej
  wiarygodność przeciwnika (P1) z korelacją krzyżową faktów i pinpointem
  adwersaryjnym (R3). Definiuje delegaturę bazową (budowa wiedzy o sprawie po
  danaco-case) oraz delegaturę delta (weryfikacja wobec nowego materiału i zapalnika)
  dla agenta danaco-agent-akta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt Agenta Etapu Akta

> **Zasada:** 1 kontrakt = 1 agent = 1 etap = 1 dokument z 2 delegaturami.
> Struktura wg [`_schema.md`](_schema.md): CZĘŚĆ I (delegatura bazowa) + CZĘŚĆ II (delta).
> **Etap kluczowy systemu:** tu mieszka **silnik hipotezy obalającej wiarygodność**
> przeciwnika (P1, M4 BLOK B) — najważniejsza zdolność adwersaryjna pluginu.

---

## 0. Rola etapu i metodyka (learning)

`danaco-akta` zamienia surowy plik dokumentów w **ustrukturyzowaną, adwersaryjną wiedzę
o sprawie**. To nie jest „streszczenie akt”. To trzy zadania metodyczne naraz:

1. **Rekonstrukcja faktu** (M3, 3 warstwy) — co się zdarzyło, w jakiej kolejności, co
   jest udowodnione, a co sporne. Bez rzetelnej rekonstrukcji subsumpcja w ratio jest
   budowana na piasku (art. 6 KC — kto twierdzi, ten dowodzi).
2. **Dekonstrukcja narracji przeciwnika** (M4 BLOK A) — przeciwnik nie przedstawia
   faktów neutralnie; eksponuje korzystne, przemilcza niewygodne. Zadaniem agenta jest
   *rozłożyć* tę narrację na 6 wymiarów z parami adwersaryjnymi (P4 v7): co eksponuje vs.
   co przemilcza.
3. **Obalenie wiarygodności** (M4 BLOK B — P1, NAJWAŻNIEJSZE) — to jest przewaga, która
   wygrywa sprawy. Nie wystarczy polemizować z prawem; trzeba **wykazać, że przeciwnik
   kłamie albo manipuluje**, korelując fakty z różnych dokumentów i ujawniając
   sprzeczności systemowe. To z tego rodzi się *armata* (strategia) i *zarzut* (redakcja).

**Dlaczego to najtrudniejszy etap (learning):** rozumowanie prawnicze często zatrzymuje
się na subsumpcji („norma + fakt = skutek”). Ale przeciwnik też subsumuje — i robi to na
swoją korzyść. Realna przewaga rodzi się dopiero, gdy podważymy **fundament faktyczny**
narracji przeciwnika: jeśli jego fakt A jest niemożliwy do pogodzenia z dokumentem D2,
cała jego konstrukcja prawna upada bez względu na jakość jego argumentacji. Dlatego
silnik hipotezy obalającej (P1) jest sercem systemu, a `danaco-akta` — jego siedzibą.

| Pole NAGŁÓWKA | Wartość |
|---|---|
| Etap | `danaco-akta` |
| Agent | `danaco-agent-akta` |
| Vault roboczy | `danaco-agent-vault` (sekcja: `akta`) |
| Pipeline | SEKWENCYJNY — 6 modułów (M1–M6) |
| Bramki | 1 (terminy z akt), 2 (pokrycie+pinpoint), 7 (spójność grafu) |
| Pozycja w sekwencji | DRUGI — po `danaco-case` |
| Zależność | **TWARDA** — czyta `vault.case` + `danaco-index` |

<!-- DANACO:KONTRAKT:START — generowane z danaco_kontrakty; nie edytuj recznie -->
### 0a. Kontrakt agregowany etapu (źródło: `danaco_kontrakty`, auto-generowane)

> Sekcja generowana z `etapy_runtime.kontrakt_etapu('akta')` — suma kontraktów
> wszystkich komponentów wgranych do tego etapu. Nie edytuj ręcznie: zmiana progu w
> `danaco_wspolne/progi.py` lub reguły/zakazu w `danaco-kontrakty/*.yaml` propaguje
> się tu przez `skrypty/generuj_instrukcje.py`. Uzupełnia (nie zastępuje) mandatową
> strukturę `_schema.md` — atrybucja per komponent zachowana w tabeli progów.

**Bramki (suma z komponentów etapu):** 2, 7

#### Reguły jakościowe (suma kontraktów komponentów)
- Każdy fakt z pinpointem dowodowym (D-XX / karta akt).
- Entity tracking: osoby, podmioty, kwoty, daty; timeline as proof.
- Dekonstrukcja narracji przeciwnika w 6 wymiarach: sprzeczności inter dicta, różnice wersji, przemilczenia, wytrychy proceduralne, błędy sądu, nieadekwatność dowodu.
- Każdy fakt → węzeł grafu; relacja dowód→fakt (udowadnia).

#### Zakazy (suma kontraktów komponentów)
- Brak faktu bez dowodu = FAKT_NIEUDOWODNIONY (blokada Gate 2).

#### Progi liczbowe (wymuszane, z atrybucją per komponent)
| Komponent | Próg | Wartość (min.) |
|---|---|---|
| DanacoDiagnostic | min_faktow | 30 |
| DanacoDiagnostic | min_dowodow | 15 |
| DanacoDiagnostic | min_korelacji_krossdok | 5 |
| DanacoDiagnostic | min_znalezisk_dekonstrukcji | 18 |
| DanacoDiagnostic | min_znalezisk_per_wymiar | 3 |
| DanacoDiagnostic | liczba_wymiarow_dekonstrukcji | 6 |
<!-- DANACO:KONTRAKT:END -->

---

## CZĘŚĆ I — DELEGATURA BAZOWA ETAPU

### ① Warunek wejścia (bazowe)

Po ukończeniu `danaco-case`. Zależność TWARDA. Agent otrzymuje katalog akt z
`danaco-index` oraz metrykę sprawy z `vault.case` (strony, reżim, sygnatura).

### ② Specyfikacja wejścia

```
Z danaco-vault/case (READ): strony, sygnatura, reżim_procesowy
Z danaco-index (READ):       katalog akt z hashami (i streszczeniami przy wznowieniu)
Z VPS:                       pliki akt (PDF, skany, dokumenty)
```

---

### ③ Moduły operacyjne

#### M1 — Wczytanie techniczne i ewidencja

**Cel:** OCR, ekstrakcja tekstu i tabel, ewidencja dokumentów, kontrola kompletności.

**Skille agenta:**

- Wczytanie i analiza struktury każdego pliku PDF (warstwa tekstowa vs. skan).
- OCR skanów bez warstwy tekstowej (`danaco-tool-ocr-pdf` / `danaco-tool-ocr-obraz`).
- Ekstrakcja tabel i danych strukturalnych.
- Ewidencja dokumentów: nazwa + data + typ + treść kluczowa + hash SHA-256.
- **COMPAS** — weryfikacja kompletności akt i identyfikacja niespójności (silnik COVERAGE).

**Narzędzia:**

| Narzędzie | Wywołanie | Cel |
|---|---|---|
| `danaco-tool-pdf-analiza` | READ | Analiza struktury i metadanych |
| `danaco-tool-pdf-tekst` | READ | Ekstrakcja tekstu z warstwy |
| `danaco-tool-pdf-tabele` | READ | Ekstrakcja tabel |
| `danaco-tool-ocr-pdf` | READ | OCR skanów bez warstwy |
| `danaco-tool-ocr-obraz` | READ | OCR zdjęć i skanów |
| `danaco-tool-compas` | ANALIZA | COVERAGE — kompletność i niespójności |
| `danaco-tool-hash` | weryfikacja | Sumy kontrolne |

**Bramki:** —

---

#### M2 — Streszczenia per-dokument [NOWY — danaco-streszczenia — ⚠ TBD-01]

**Cel:** Streszczenie każdego dokumentu — podstawa filtra relacyjnego delegatury delta.

**Skille agenta — per każdy dokument w katalogu:**

- Temat dokumentu (1 zdanie).
- Treść kluczowa (bullet: fakty / twierdzenia / wnioski).
- Klasyfikacja: pismo procesowe / orzeczenie / dowód / inne.
- Kluczowe cytaty dosłowne z pinpointem (dokument : strona : akapit).
- Streszczenia zapisane w `danaco-index` jako sekcja per dokument.

**Narzędzia:** `[danaco-streszczenia — ⚠ narzędzie per-dokument: TBD-01]` · `danaco-tool-sprawa-zapisz` (WRITE)

**Bramki:** —

**Uwaga:** streszczenia per-dokument są **paliwem twardego warunku powrotu do akt** w
delegaturze delta (filtr relacyjny R6). Gdy `danaco-streszczenia` = TBD-01 (brak),
delegatura delta zawsze przechodzi do KROK 1 (powrót do akt) — bez streszczeń nie ma
płytkiego pokrycia, na którym można oprzeć FALSE.

---

#### M3 — Rekonstrukcja 3-warstwowa

**Cel:** Trójwymiarowa analiza akt jako podstawa dla ratio i strategii.

**PROGI ILOŚCIOWE (P2 — minima egzekwowane bramką 2):**

```
≥ 30 dokumentów wczytanych (OCR jeśli konieczne)
≥ 15 przeanalizowanych z pinpointem per twierdzenie
≥  5 kluczowych (decydujące dla wyniku sprawy)
≥ 18 pinpointów faktycznych w W2 (dokument:strona:akapit)
≥  3 zidentyfikowane sprzeczności między dokumentami
Niespełnienie → bramka 2 FAIL (pokrycie dowodowe niewystarczające)
```

**Skille agenta:**

```
W1 — CHRONOLOGIA (oś czasu):
    → każde zdarzenie procesowe z datą i uczestnikiem
    → luki w chronologii (okresy bez czynności — sygnał stagnacji / przemilczenia)
    → sekwencja przyczynowo-skutkowa zdarzeń

W2 — MAPA FAKTÓW I DOWODÓW:
    → każde twierdzenie faktyczne z przypisaniem do dokumentu i strony (pinpoint)
    → status dowodowy: udowodnione / sporne / nieudowodnione
    → mapowanie teza→dowód→pinpoint (art. 6 KC — ciężar dowodu)
    → luki dowodowe: fakty bez dowodu / dowody bez faktu

W3 — ANALIZA ARGUMENTACYJNA:
    → linie argumentacyjne stron (odrębnie: wnioskodawca / oponent)
    → spójność argumentacji (wewnętrzna + chronologiczna)
    → punkty zapalnikowe konfliktu (osie sporu)
```

**Narzędzia:** `danaco-tool-diagnostic` (ANALIZA, 6 wymiarów) · `danaco-tool-sprawa-podgraf` (WRITE) · `danaco-tool-gate-audyt` (bramki 2, 7)

**Bramki:** 2 (pokrycie dowodowe + pinpoint — KRYTYCZNA), 7 (spójność grafu).

---

#### M4 — Dekompozycja narracji przeciwnika + SILNIK HIPOTEZY OBALAJĄCEJ [P1 — najważniejszy moduł systemu]

**Cel:** 6-wymiarowa dekonstrukcja narracji (P4) + falsyfikowalna hipoteza
niewiarygodności (P1) z dowodzeniem pinpointowym (R3).

##### BLOK A — Dekompozycja 6-wymiarowa (pary adwersaryjne v7 — P4)

Per każdy wymiar: co strona przeciwna **eksponuje** kontra co **przemilcza** (para):

| Wymiar | Co eksponuje | Co przemilcza | Ocena |
|---|---|---|---|
| FAKTYCZNY | Fakty korzystne | Fakty niekorzystne | Prawdziwe / fałszywe / sporne |
| PRAWNY | Normy wygodne | Normy niewygodne | Kwalifikacja trafna / błędna / wybiórcza |
| DOWODOWY | Dowody mocne | Dowody słabe / brakujące | Dopuszczalność + siła |
| CHRONOLOGICZNY | Kolejność korzystna | Realna kolejność | Oś spójna / przestawiona / z lukami |
| PODMIOTOWY | Rola sprzyjająca | Rola niekorzystna | Wiarygodność oceniona |
| CELOWOŚCIOWY | Cel jawny | Cel ukryty (interes) | Strategia narracyjna |

##### BLOK B — SILNIK HIPOTEZY OBALAJĄCEJ WIARYGODNOŚĆ [P1 — `danaco-tool-korelacje`]

To jest **rdzeń przewagi adwersaryjnej systemu**. Realizuje TOP-priorytet: silnik
obalania WIARYGODNOŚCI przeciwnika z korelacji faktów (cross-fact). Narzędziem
wykonawczym jest `danaco-tool-korelacje`.

```
KROK 1 — KORELACJA-KRZYŻOWA-FAKTÓW (danaco-tool-korelacje):
    → zestawienie faktów z RÓŻNYCH dokumentów / oświadczeń przeciwnika
    → identyfikacja sprzeczności wewnątrzdokumentowych (dokument A vs. dokument B)
    → identyfikacja sprzeczności chronologicznych (fakt F1 vs. oś W1 z M3)
    → identyfikacja sprzeczności z materiałem dowodowym (twierdzenie vs. dowód z W2)

KROK 2 — IDENTYFIKACJA WZORCA SPRZECZNOŚCI:
    → czy sprzeczności mają charakter SYSTEMOWY (wzorzec, nie przypadkowy błąd)?
    → wzorzec systemowy = sygnał strategicznego, świadomego zniekształcenia narracji
    → (jeśli portfolio-indeks dostępny: czy wzorzec powtarza się w innych sprawach
      tego podmiotu? — spięcie z case M4 cross-portfolio)

KROK 3 — FALSYFIKOWALNA HIPOTEZA NIEWIARYGODNOŚCI:
    FORMAT:
      „Strona [X] twierdzi [A], lecz dokumenty [D1/D2] dowodzą [B].
       Twierdzenie [A] jest fałszywe / niemożliwe do pogodzenia z [B].
       Hipoteza: strona świadomie zniekształca [aspekt] w celu [cel]."
    FALSYFIKOWALNOŚĆ: hipoteza MUSI być obalalna → podać warunek obalenia
                      (np. „obalona, jeśli D2 dotyczy innego okresu niż A").
    JEDEN WZORZEC = JEDNA HIPOTEZA (nie łączyć niezależnych wzorców w jedną).

KROK 4 — DOWODZENIE HIPOTEZY:
    → per każda hipoteza: lista dowodów obciążających (pinpoint 1:1 z W2)
    → siła dowodowa: ilość sprzeczności × waga każdej (proste / kluczowe / druzgocące)
    → wniosek dowodowy zamykający hipotezę, gdy brak dowodu wprost (art. 248 KPC i in.)

BRAMKA JAKOŚCI (egzekwowana przez bramki 7 + 2):
    ≥ 3 sprzeczności zidentyfikowanych        (bramka 2: pokrycie)
    ≥ 1 falsyfikowalna hipoteza               (bramka 7: spójność grafu narracji)
    per hipoteza: ≥ 2 dowody obciążające z pinpointem (bramka 2)
```

**R-PINPOINT-ADWERSARYJNY (R3 — obowiązkowy dla każdej hipotezy):**

```
FORMAT dla każdego twierdzenia przypisanego przeciwnikowi:
    [PODMIOT: "nazwa/oznaczenie strony"] twierdzi: "[VERBATIM cytat lub streszczenie]"
    → ŹRÓDŁO: dokument : strona : akapit (pinpoint 1:1)
    → STATUS: verbatim / streszczenie wierne / streszczenie syntetyczne
    FORMAT VERBATIM wymagany, gdy twierdzenie ma stać się zarzutem apelacyjnym.

REGUŁA TWARDA: bez pełnego pinpointu hipoteza NIE nadaje się ani do armaty,
    ani do zarzutu. Pułapka: strona na rozprawie powie „tego nie twierdziłem"
    → rozsadzenie zarzutu. Pinpoint verbatim jest tarczą przed tym ryzykiem.
```

##### BLOK C — Wynik strategiczny

- Identyfikacja **najsłabszego punktu narracji** → fundament dla **armaty** w strategia M2 (R10).
- Identyfikacja **wzorca niewiarygodności** → przekazywany do **ratio M4** per kotwicę.
- Eksport: `{hipotezy_niewiarygodnosci: [{teza, dowody_pinpoint[], warunek_obalenia, siła}]}`

**Narzędzia:**

| Narzędzie | Wywołanie | Cel |
|---|---|---|
| `danaco-tool-diagnostic` | ANALIZA | Silnik dekompozycji 6-wymiarowej (BLOK A) |
| `danaco-tool-korelacje` | ANALIZA | **Cross-fact correlation — silnik hipotezy (BLOK B, P1)** |
| `danaco-tool-sprawa-podgraf` | WRITE | Węzły narracji + węzły hipotez |
| `danaco-tool-gate-audyt` | weryfikacja | Bramki 2, 7 |

**Bramki:** **2 (pokrycie dowodowe hipotez — KRYTYCZNA), 7 (spójność grafu narracji).**

---

#### M5 — Harmonogram procesowy

**Cel:** Kalendarz terminów z akt — baza zarządzania sprawą w czasie.

**Skille agenta:**

- Ekstrakcja wszystkich terminów z dokumentów akt (materialne + procesowe + administracyjne).
- Weryfikacja terminów wyznaczonych przez sąd (zarządzenia, postanowienia).
- Obliczenie terminów pochodnych (termin na zażalenie, na odpowiedź na pozew, na środek zaskarżenia).
- Budowa harmonogramu — oś czasu od wszczęcia.
- Identyfikacja terminów krytycznych: ryzyko prekluzji (art. 205³, art. 235² KPC).

**Narzędzia:** `danaco-tool-lex-szukaj` (READ) · `danaco-tool-terminy-rejestr` (WRITE) · `danaco-tool-gate-audyt` (bramka 1)

**Bramki:** 1 (terminy z akt — KRYTYCZNA).

---

#### M6 — Mapa dowodowa i ciężar dowodu

**Cel:** Rozkład ciężaru dowodu per reżim; identyfikacja luk; projekcja wniosków dowodowych.

**Skille agenta:**

- Rozkład ciężaru dowodu per reżim: art. 6 KC; art. 77 KPA; + lex specialis (np. art. 6
  PUiN, art. 12 ustawy prawo prasowe, domniemania ustawowe przerzucające ciężar).
- Mapping: każda teza → środek dowodowy → stopień udowodnienia.
- Identyfikacja luk: fakty kluczowe bez dowodu (ryzyko przegranej).
- Projekcja wniosków dowodowych zamykających luki (świadkowie / biegły / oględziny /
  dokumenty / zobowiązanie do przedłożenia — art. 248 KPC).
- Weryfikacja dopuszczalności środków dowodowych per reżim.

**Narzędzia:** `danaco-tool-proof` (mapa tez i dowodów) · `danaco-tool-lex-szukaj` (READ) · `danaco-tool-gate-audyt` (bramki 2, 7)

**Bramki:** 2 (pokrycie + pinpoint — KRYTYCZNA), 7 (spójność grafu).

---

### ④ Specyfikacja wyjścia (delegatura bazowa)

```
danaco-agent-vault (akta):
    index_dokumentow:          katalog z hashami i streszczeniami per-dokument
    rekonstrukcja_warstwy:     W1 (chronologia) + W2 (mapa faktów) + W3 (argumentacja)
    dekompozycja_narracji:     6-wymiarowa analiza strony przeciwnej (pary adwers. v7)
    hipotezy_niewiarygodnosci: [{teza, dowody_pinpoint[], warunek_obalenia, siła}]
    harmonogram:               oś czasu terminów + terminy krytyczne
    mapa_dowodowa:             ciężar + luki + wnioski dowodowe
    meta:                      {timestamp, agent: danaco-agent-akta, wywołanie: bazowe, hash}

Artefakt PDF (autor: orchestrator):
    Analiza akt — rekonstrukcja / narracja / harmonogram / mapa dowodowa
```

### ⑤ Bramki finalne (delegatura bazowa)

| Nr | Przedmiot | Waga | Przy FAIL |
|---|---|---|---|
| 1 | Terminy z akt | KRYTYCZNA | STOP eksportu |
| 2 | Pokrycie dowodowe + pinpoint (progi P2 + hipotezy P1) | KRYTYCZNA | STOP / retry |
| 7 | Spójność grafu sprawy (w tym graf narracji) | Wysoka | Retry agenta |

Po 3× FAIL na bramce krytycznej → **takeover chirurgiczny (R2)** → STAN 2.

---

## CZĘŚĆ II — DELEGATURA DELTA ETAPU

### ① Warunek wejścia (delta)

Orchestrator nadaje wywołanie `delta`. Agent `danaco-agent-akta` posiada poprzedni wynik
w `danaco-vault` (sekcja: akta).

### ② KROK 0 — OBOWIĄZKOWY

```
1. READ danaco-vault (sekcja: akta) — poprzedni wynik
2. READ opis_zapalnika z promptu orchestratora
3. READ klasa_zapalnika + cel_adwersaryjny (PRZECIWNIK / SĄD / ORGAN)
4. TEST twardego warunku powrotu do akt (v2 — trójstanowy, §3 _schema):
       FALSE / UNCERTAIN / TRUE
   UWAGA: IF streszczenia M2 = TBD-01 (brak) → zawsze KROK 1 (powrót do akt)
   Szczegóły: ../stages/delta/twardy-warunek-akt.md
```

### ③ Twardy warunek powrotu do akt (R6 — if/then)

Dla akta to **najczęstszy przypadek powrotu** — nowe dokumenty lub niekorzystny wyrok
niemal zawsze wymagają sięgnięcia do surowych akt z pełną głębią (3-krotne filtrowanie
każdego zdania, dekonstrukcja do przecinka). Klasa C (niekorzystny wyrok) → zawsze G3.

### ④ Zadania delta (weryfikacja, nie budowa od zera)

**ZAWSZE:**

- Wczytanie NOWYCH dokumentów (jeśli są) + OCR jeśli konieczne.
- Streszczenie per nowy dokument.
- Weryfikacja rekonstrukcji 3-warstwowej wobec nowych dokumentów:
  - W1: czy chronologia / oś czasu wymaga uzupełnienia;
  - W2: czy mapa faktów / dowodów wymaga aktualizacji;
  - W3: czy analiza argumentacyjna wymaga korekty.
- Weryfikacja dekompozycji narracji: czy nowe dokumenty zmieniają profil narracyjny
  strony przeciwnej (a jeśli tak — **rewizja hipotez niewiarygodności** przez `danaco-tool-korelacje`).

**WARUNEK SZCZEGÓLNY — zapalnik = niekorzystne rozstrzygnięcie sądu (klasa C):**

```
→ agent analizuje uzasadnienie wyroku/postanowienia jako NARRACJĘ ADWERSARYJNĄ
  (sąd jako NIEFORMALNY przeciwnik — ten sam aparat 6-wymiarowy, inny podmiot):
    Wymiar FAKTYCZNY: jakie fakty sąd uznał — zgodnie z aktami? / niezgodnie?
    Wymiar PRAWNY: jak sąd zastosował prawo — trafnie? / błędna kwalifikacja?
    Wymiar DOWODOWY: jakie dowody sąd uwzględnił / pominął / odrzucił
    Wymiar CHRONOLOGICZNY: czy oś czasu odtworzona przez sąd jest spójna?
    Wymiar PODMIOTOWY: jak sąd ocenił wiarygodność stron
    Wymiar CELOWOŚCIOWY: logika wewnętrzna wyroku — co uzasadnia wynik?
→ identyfikacja błędów, sprzeczności, przemilczeń i uchybień sądu
  (fundament dla zarzutów zaskarżeniowych w delegaturze delta ratio i redakcja)
```

### ⑤ Wynik delta

| Kwalifikacja | Warunek | Zakres zmiany |
|---|---|---|
| `UTRZYMAJ` | Akta niezmienione, streszczenia aktualne, narracja bez nowych danych | Brak (log) |
| `KORYGUJ` | Sekcja (np. mapa dowodowa) wymaga aktualizacji | Sekcja + wyjaśnienie |
| `UZUPEŁNIJ` | Nowe dokumenty + zaktualizowane streszczenia + uzupełniona narracja | Append |
| `DODATKOWY` | Nowy byt (np. analiza uzasadnienia wyroku jako odrębna sekcja) | `vault.akta_dodatkowy` |
| `WYCOFANIE` (R5) | Materiał akt obala fundament linii; warunki kumulatywne | Oryginał UTRZYMAJ + wycofanie; STOP + eskalacja |

### ⑥ Vault roboczy delta

`danaco-agent-vault-delta` — WRITE, nowy per sesja. NIE nadpisuje wyniku bazowego.

### ⑦ Bramki finalne (delegatura delta — na sekcjach zmienionych)

| Nr | Przedmiot | Waga | Przy FAIL |
|---|---|---|---|
| 1 | Nowe terminy z nowych dokumentów | KRYTYCZNA | STOP |
| 2 | Pokrycie dowodowe zmienionych sekcji | KRYTYCZNA | STOP / retry |
| 7 | Spójność grafu po aktualizacji | Wysoka | Retry |

---

## Powiązania

- Wzorzec: [`_schema.md`](_schema.md)
- Poprzedni etap: [`danaco-contract-case.md`](danaco-contract-case.md) (czytany: `vault.case`)
- Następny etap: [`danaco-contract-ratio.md`](danaco-contract-ratio.md) (czyta `vault.akta` — mapa dowodowa, hipotezy)
- Konsument hipotez: `danaco-contract-strategia.md` (armata z BLOK C — R10)
- Master: [`danaco-contract-orchestrator.md`](danaco-contract-orchestrator.md)
- Delta: `../stages/delta/twardy-warunek-akt.md` · `../stages/delta/sad-jako-adwersarz.md`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
