---
name: CHANGELOG
description: >-
  Rejestr zmian repozytorium pluginu w formacie Keep a Changelog z wersjonowaniem semantycznym. Dokumentuje wersję 1.2.0 (widżety pulpitu HUB, kontrakt vault-pulpit), 1.1.0 (model artefaktów jako opracowanie orchestratora renderowane na brandingu Danaco) i 1.0.0 (architektura agentowa: 6 etapów, orchestrator-arbiter, DanacoGate 0-9, pętla PETL x3, reguła 3-strike, pliki prawdy). Zawiera konwencję MAJOR.MINOR.PATCH i zasadę, że changelog opisuje architekturę pluginu, nie historię spraw.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# CHANGELOG — Danaco Core CRS

> Historia wersji repozytorium produkcyjnego pluginu.
> Format wzorowany na *Keep a Changelog*; wersjonowanie semantyczne (MAJOR.MINOR.PATCH).

---

## [1.2.0] — Widżety pulpitu HUB i kontrakt vault-pulpit — 30.06.2026

Rozszerzenie integracji orchestrator↔HUB o kompletny zapis sekcji pulpitu po każdym etapie.

### Dodane

- **Widżety pulpitu HUB**: mapa dowodowa, strategia, terminy rozpraw, ryzyko i prognoza,
  sprawy powiązane — nowe widżety wyświetlające dane z vault w interfejsie HUB.
- **Kontrakt vault-pulpit** `contracts/danaco-contract-vault-pulpit.md` — schematy
  7 sekcji pulpitu (`stan_sprawy`, `dowody`, `ryzyka`, `scoring`, `synteza_strategiczna`,
  `kalendarium`, `sprawy_powiazane`) z polityką zapisu OVERWRITE/APPEND+DEDUP.
- **Instrukcja zapisu sekcji pulpitu w SKILL orchestratora** — sekcja
  „SEKCJE PULPITU HUB — OBOWIĄZKOWY ZAPIS" dodana do `orchestrator/SKILL.md`:
  orchestrator wywołuje `sprawa_zapisz_sekcje` po każdym etapie dla wszystkich 7 sekcji.
- **Wyrównanie POLA_SYNC**: nazwy pól sekcji pulpitu zsynchronizowane z POLA_SYNC
  w `serwer_hub.py` / `sync_back.py` (zero-diff między vault a frontowym modelem danych HUB).

---

## [1.1.0] — Model warstwy artefaktów (opracowanie orchestratora) — 29.06.2026

Przebudowa modelu 5 artefaktów (karta sprawy · mapa sprawy · analiza prawna ·
memorandum · draft pisma) z „wygenerowanego vault" (zrzutu pól) na **OPRACOWANIE
orchestratora**: orchestrator autoruje treść (synteza + analiza całości etapów),
a silnik ją **tylko renderuje** na brandingu Danaco. Bez zmian w pozostałych
warstwach (selftest 96 narzędzi, walidatory 6/6 i 11/11 bez regresji).

### Dodane

- **Renderer artefaktu** `danaco_studio.generatory_artefaktow.renderuj_artefakt(ctx, ścieżka)`
  — składa opracowanie orchestratora (`ctx.bloki`) na brandingu Danaco Core CRS.
- **Prymitywy skanowalne** bloków: `teza` (wyróżniony lead), `lista_def`
  (pogrubiony lead + treść), `blok` (separowany pasaż na długą treść — mowa
  końcowa, analiza dowodu, cytat + wywód) — obok `tabela`/`tabela_meta`/`lista`.
- **Ścieżka `bloki` w `studio.generuj`** — gdy ctx zawiera `bloki`, dispatch idzie
  przez renderer (z wersjonowaniem, rejestracją eksportu i SHA-256); wstecznie
  zgodne — bez `bloki` działa klasyczna ścieżka generatorów.

### Zasady redakcyjne artefaktów (kontrakt jakości)

- **Separacja, nie skracanie** — maksimum podziału (tabele / lista_def / blok),
  ale treść obszerna z natury (mowa końcowa, analiza dowodu, cytat orzeczenia +
  wywód) zachowana w całości w układzie separowanym, nie jako ciągła proza.
- **Rozdział tożsamości warstw** — każdy artefakt trzyma swoją warstwę i nie
  powiela cudzych sekcji (karta = ewidencja; mapa = sprawa w pigułce; analiza =
  warstwa prawna; memorandum = warstwa sali; draft = konspekt A–G).
- **Mowa końcowa = oratoria** (perswazyjna proza z elementami retorycznymi), nie
  szkielet pisma procesowego.
- **Zakres sekcyjny elastyczny** — orchestrator dobiera sekcje pod etap sprawy;
  bez „nie dotyczy", bez prognozowania w przód.
- **Nagłówki formalne**, zakaz technikaliów i wewnętrznych kodów w treści.

### Poprawione

- Usunięto zbędne pionowe linie akcentu z `teza`/`blok` (separacja przez lead i
  odstępy); pozostawiono pojedynczy akcent pionowy przy podtytule dokumentu.

---

## [1.0.0] — Wersja produkcyjna (architektura agentowa)

Pierwsze wydanie produkcyjne. Całkowita przebudowa z monolitu 34 komponentów do
**architektury agentowej 6 etapów + orchestrator-arbiter**, zgodnie z dekompozycją
etapów v7 i kanonem nazewnictwa v1.4 + v3.

### Dodane — fundament architektury

- **SKILL główny `danaco*`** — jedyny punkt wejścia z deterministycznym routingiem
  (3 ścieżki: bazowa / delta / pojedynczy etap). Wchłania komponenty `danaco-entry`
  (rozpoznanie stanu wejścia) i `danaco-dissect` (pełny pipeline nowej sprawy).
- **Orchestrator jako senior counsel AI** — arbiter, kierownik, właściciel plików
  prawdy, jedyny eksporter. NIE jest agentem; nie produkuje treści domenowej.
- **Warstwa kontraktowa (7 kontraktów)** — 1 master orchestratora (wielosekcyjny,
  6 sekcji: PIPELINE BAZOWY / GATE / SAD-KONFRONTACJA / DELTA / ARTEFAKTY / PLIKI-PRAWDY)
  + 6 kontraktów agentów dualnych (delegatura bazowa + delegatura delta).
- **6 etapów operacyjnych** — case (0·1·7) → akta (1·2·7) → ratio (3·7·8) →
  strategia (7·9) ⇄ sad (7·9) → redakcja (1·2·4·5·6·8).

### Dodane — mechanizmy jakości

- **DanacoGate 0–9** — system bramek; status PASS / FAIL (retry ×3) / POMINIĘTA
  (jawna adnotacja, nigdy nie symuluje PASS).
- **SAD — pętla konfrontacji PETL×3** — sąd próbny izolowany (otrzymuje wyłącznie
  linię wiodącą + armatę); werdykty BRONI SIĘ / UPADA / DO PRZEBUDOWY;
  FAIL = ≥80% przekonania o obaleniu; koniunkcja warunków (a)–(d);
  `danaco-agent-vault-sad` nienadpisywalny per iteracja (append-only).
- **Reguła 3-strike → takeover chirurgiczny** — po 3×FAIL orchestrator przejmuje
  rolę agenta wyłącznie w ognisku (moduł/sekcja), nie całościowo; wynik = STAN 2.
- **3 stany wyjścia** — STAN 1 (PDF + autor agent) / STAN 2 (orchestrator-za-agenta,
  flaga UX) / STAN 3 (error terminalny).
- **2 kanały wyjścia** — KANAŁ 1 (PDF dla operatora) ‖ KANAŁ 2 (vault/index/log
  dla Hub), wersjonowane jako jedyne źródła prawdy.

### Dodane — metodyka prawnicza

- **Subsumpcja: kotwica 5-elementowa** (norma / próg / fakt / dowód / skutek)
  per teza per wariant (A/B/C).
- **Most argumentacyjny** — funkcja zdania: WSKAZUJE NORMĘ + POPIERA AUTORYTETEM.
- **Prowenancja cytatu (bramka 3)** — każdy cytat = wywołanie bazy LEX,
  wierność 1:1 z pinpointem; nigdy z pamięci agenta.
- **Model siły linii** — S = 0.4·min(ogniwa) + 0.6·geom-EV (geometryczna wartość
  oczekiwana, nie średnia arytmetyczna — ujawnia najsłabsze ogniwo).
- **Metryki temporalne** — atrybut normy (wejście w życie / nowelizacje /
  uchylenie); prawo intertemporalne egzekwowane w ratio.

### Dodane — ścieżka DELTA (sprawa w toku)

- **Zapalnik otwarty** (nieenumeratywny) — orchestrator nie klasyfikuje; przekazuje
  opis surowy do agentów.
- **Pięć trybów wyniku delty** — UTRZYMAJ / KORYGUJ / UZUPEŁNIJ / DODATKOWY /
  WYCOFANIE (R5 — 5. tryb: cięcie strat + obligatoryjna eskalacja, art. 203 KPC).
- **Twardy warunek powrotu do akt** — decyzja binarna/trójstanowa kodowana w
  kontrakcie (nie uznaniowa), poprzedzona filtrem relacyjnym (R6).
- **Przypadki szczególne** — sąd jako adwersarz, stagnacja procesowa.
- **Moduły warunkowe delta** — egzekucja / klauzula / terminy / ugoda /
  zabezpieczenie / incydent (osobna kategoria if/then, nie część re-runu).

### Dodane — pliki prawdy i dane

- Schematy `danaco-vault`, `danaco-index`, `danaco-log` oraz 7 agent-vault.
- Zasada wersjonowania: 1 zadanie = 1 wersja vault.
- `danaco-agent-vault-delta` (per sesja) i `danaco-agent-vault-sad` (per iteracja).

### Dodane — R-SERIE v4.3 i 9 TOP POPRAWEK

- **R1–R10:** SENTINEL-TEMPORALNY · TAKEOVER-CHIRURGICZNY · PINPOINT-ADWERSARYJNY ·
  RYZYKO-OGONA · WYCOFANIE · TWARDY-WARUNEK-v2+FILTR-RELACYJNY ·
  RANKING-SIŁY-KONTEKSTOWY · PRZESIANIE-DWUTOROWE+DZIENNIK · WALIDACJA-PROCESOWA ·
  ARMATA-SALWA.
- **P1–P9:** silnik hipotezy obalającej wiarygodność (cross-fact, `danaco-tool-korelacje`) ·
  progi ilościowe egzekwowane · OCENA case M4 · pary adwersaryjne v7 · most
  argumentacyjny · macierz reżim×podstawa · PETL koniunkcja (a)–(d) · formuła S ·
  macierz etap×artefakt.

### Zmienione — kanon nazewnictwa (v1.4 + v3)

- Komponent `danaco-case` → `danaco-wszczecie` (kolizja z etapem `danaco-case`).
- Komponent `danaco-ratio` → `danaco-subsumpcja` (kolizja z etapem `danaco-ratio`).
- Schemat `danaco-kontrakt-*` → `danaco-contract-*` (unifikacja do aliasu `contract`).

### Archiwizowane (logika przeniesiona)

- Dawny kontrakt punktu wejścia + `danaco-kontrakt-delta.md` → logika przeniesiona do
  `danaco-contract-orchestrator.md` (singleton wielosekcyjny).
- Komponenty `danaco-entry` i `danaco-dissect` → logika przeniesiona do głównego `SKILL.md`.

### Znane elementy TBD (przed pełną produkcją)

- [WYSOKI] `danaco-streszczenia` per-dokument · portfolio-indeks → case.
- [KRYTYCZNY] formalne JSON Schema vault per etap · spec API narzędzi ·
  kryteria testów akceptacyjnych per kontrakt/delegatura.
- Pełny rejestr: [`tbd/README.md`](tbd/README.md).

---

## Konwencja wersjonowania

- **MAJOR** — zmiana inwariantów architektury (np. liczba etapów, model bramek).
- **MINOR** — nowy komponent / moduł / narzędzie bez naruszenia inwariantów.
- **PATCH** — korekta treści metodycznej, learning, dokumentacji, kanonu nazw.

Każda zmiana w `danaco-vault` żyje w `danaco-log` (nieusuwalnym) — changelog
repozytorium dotyczy **architektury pluginu**, nie historii spraw.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](LICENSE). Kontakt: support@danaco-core.pl*
