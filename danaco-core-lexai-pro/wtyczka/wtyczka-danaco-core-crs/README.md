---
name: README
description: >-
  Dokument główny pluginu Danaco Core CRS: opisuje czym jest system (maszyna
  rozumowania prawniczego, nie generator tekstu), architekturę 6 agentów
  etapowych (case, akta, ratio, strategia, sad, redakcja) i
  orchestratora-arbitra, bramki DanacoGate 0-9, dwie ścieżki wywołania
  (bazową i delta) oraz tryb pojedynczego etapu, mapę katalogów, pliki prawdy
  (vault/index/log), wymagania instalacyjne (Python, connector MCP),
  zależności zewnętrzne i skrót inwariantów: 3-strike, PETL x3, kanały
  eksportu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Danaco Core CRS

> **Danaco Core CRS** — produkcyjny plugin agentowy do prowadzenia
> postępowań sądowych metodą *senior counsel AI*.

---

## 1. Czym jest Danaco Core CRS

Danaco Core CRS to **plugin agentowy** realizujący pełny cykl pracy nad sprawą
prawną — od wszczęcia (ocena właściwości, terminów, kosztów), przez rekonstrukcję
akt i subsumpcję prawną, strategię oraz konfrontację adwersaryjną, aż po redakcję
pisma procesowego i jego doręczenie. System nie stanowi generatora tekstu — jest
**maszyną rozumowania prawniczego**, w której każdy etap egzekwuje odrębny,
mierzalny standard jakości za pośrednictwem systemu bramek **DanacoGate 0–9**.

**Danaco Core CRS** to nazwa titularna — skrótu **CRS** formalnie się **nie rozwija**;
w opisach, gdy zachodzi potrzeba oddania pełnego brzmienia, przyjmuje się **CRS =
_Case Reasoning System_**. Marka **Danaco Core CRS** obejmuje **cały ekosystem
prawno-technologiczny Danaco** — nie wyłącznie niniejszy plugin-silnik AI, lecz także
warstwę frontend, aplikację chmurową **Danaco HUB** oraz kolejne rozwiązania; niniejszy
plugin pełni w nim funkcję silnika rozumowania. Akcent spoczywa na **reasoning**: celem
nie jest „zredagowanie pisma”, lecz **odtworzenie rozumowania doświadczonego prawnika** —
z kontrolą kontrargumentacji, prowenancją cytatów, prognozą scenariuszy oraz próbą
samodzielnego obalenia własnej linii, zanim uczyni to przeciwnik.

### Co odróżnia Danaco od zwykłego asystenta prawnego (analiza porównawcza)

| Cecha | Zwykły asystent | Danaco Core CRS |
|---|---|---|
| Architektura | Jeden przebieg | 6 agentów etapowych + orchestrator-arbiter |
| Kontrola jakości | Brak / miękka | DanacoGate 0–9, status PASS/FAIL/POMINIĘTA |
| Cytaty prawne | Z pamięci modelu | Prowenancja: każdy cytat = wywołanie bazy LEX, wierność 1:1 + pinpoint |
| Adwersaryjność | Brak | Pętla `strategia ⇄ sad` (PETL×3), próba obalenia własnej linii ≥80% |
| Siła argumentu | Intuicja | Model formalny: S = 0.4·min(ogniwa) + 0.6·geom-EV |
| Sprawa w toku | Od zera | Ścieżka DELTA: re-run różnicowy, zapalnik otwarty |
| Wynik awaryjny | Halucynacja | Reguła 3-strike → takeover chirurgiczny (STAN 2), błędy żyją w logu, nie w PDF |

---

## 2. Architektura agentowa

System dzieli pracę na **warstwy kompetencji**, z których każda odpowiada warstwie
katalogu repozytorium (katalog stanowi mapę domeny, a nie magazyn plików).

```
                        ┌─────────────────────────────────────┐
                        │     ORCHESTRATOR (senior counsel)   │
                        │  routing · bramki · PETL · takeover │
                        │  właściciel plików prawdy · eksport │
                        └───────────────┬─────────────────────┘
                                        │ deleguje (bazowe | delta)
        ┌───────────┬───────────┬───────┴────┬───────────┬───────────┐
        ▼           ▼           ▼            ▼           ▼           ▼
     ┌──────┐   ┌──────┐    ┌──────┐    ┌─────────┐  ┌─────┐    ┌─────────┐
     │ case │──▶│akta │───▶│ratio│───▶│strategia│⇄│ sad │──▶ │redakcja │
     └──────┘   └──────┘    └──────┘    └─────────┘  └─────┘    └─────────┘
      0·1·7      1·2·7       3·7·8         7·9        7·9        1·2·4·5·6·8
        │           │           │            │  PETL×3   │           │
        └───────────┴───────────┴── danaco-agent-vault (per etap) ───┘
                                        │
                      ┌─────────────────┴───────────────────┐
                      │ PLIKI PRAWDY (własność orchestratora)│
                      │ danaco-vault·danaco-index·danaco-log │
                      └──────────────────────────────────────┘
```

### Zasada naczelna: orchestrator nie jest agentem

Orchestrator pełni funkcję **arbitra, kierownika, właściciela plików prawdy oraz
jedynego eksportera**. Nie wytwarza treści domenowej. Treść (fakty, prawo, strategię,
pismo) opracowują agenci etapowi. Orchestrator rozpoznaje stan, deleguje, ocenia na
bramkach, zarządza pętlą sądu próbnego i dokonuje eksportu.

### 1 kontrakt = 1 agent = 1 etap

Każdy etap ma **jednego** agenta i **jeden** kontrakt — dokument z **dwiema
delegaturami**: delegatura bazowa (CZĘŚĆ I) i delegatura delta (CZĘŚĆ II). Brak dublowania. Łącznie
**7 kontraktów**: 6 dualnych agentów + 1 master orchestratora (wielosekcyjny).

### Etapy i bramki

| Etap | Rola | Bramki | Agent |
|---|---|---|---|
| **case** | Wszczęcie, właściwość, terminy, koszty, korelacje | 0·1·7 | `danaco-agent-case` |
| **akta** | OCR, rekonstrukcja, dekompozycja, mapa dowodowa | 1·2·7 | `danaco-agent-akta` |
| **ratio** | Sentinel, podstawy prawne, orzecznictwo, subsumpcja | 3·7·8 | `danaco-agent-ratio` |
| **strategia** | Kontra, armata, trigger, prognoza, ugoda | 7·9 | `danaco-agent-strategia` |
| **sad** | Sąd próbny — teza obalająca, pętla konfrontacji | 7·9 | `danaco-agent-sad` |
| **redakcja** | Brief, język, zarzuty, zabezpieczenie, pismo, doręczenia | 1·2·4·5·6·8 | `danaco-agent-redakcja` |

---

## 3. Dwie ścieżki — jedna infrastruktura

System ma **dwie ścieżki wywołania**, obsługiwane przez tych samych agentów i te
same kontrakty:

### ŚCIEŻKA BAZOWA — nowa sprawa

```
case → akta → ratio → strategia ⇄ sad (PETL×3) → redakcja
```
Pełna analiza od zera. Agenci **tworzą** sekcje vault. Zależności mają charakter
**twardy** (etap B wymaga ukończonego etapu A). Wywołanie: `bazowe` (delegatura bazowa, CZĘŚĆ I).

### ŚCIEŻKA DELTA — sprawa w toku (`danaco-delta`)

Identyczna sekwencja, odmienne wywołanie. Wyzwalana **zapalnikiem** (zdarzeniem:
pismo przeciwnika, rozstrzygnięcie sądu, stagnacja, gotowość ugody…). Zapalnik ma
charakter **otwarty** — orchestrator go nie kwalifikuje. Agenci najpierw **odczytują**
poprzedni wynik (KROK 0), a następnie dostarczają deltę:

```
UTRZYMAJ  · KORYGUJ  · UZUPEŁNIJ  · DODATKOWY  · WYCOFANIE
```
WYCOFANIE (5. tryb, R5) = cięcie strat z obligatoryjną eskalacją do operatora
(art. 203 §1–3 KPC).

### ŚCIEŻKA 3 — pojedynczy etap

Tryb serwisowy: uruchomienie jednego etapu w izolacji (delegatura dobierana na
podstawie obecności agent-vault etapu).

Pełny opis: [`learning/dwie-sciezki-wywolania.md`](learning/dwie-sciezki-wywolania.md).

---

## 4. Mapa katalogów

```
danaco-core-crs/
├── README.md            # Ten plik — dokumentacja główna
├── CHANGELOG.md         # Historia wersji
├── LICENSE              # Licencja zastrzeżona Danaco
├── SKILL.md             # ★ SKILL główny — danaco-core-crs (jedyny punkt wejścia, routing)
│
├── contracts/           # 7 kontraktów: 1 master orchestratora + 6 dual-delegatura
├── stages/              # Etapy operacyjne (case/akta/ratio/strategia/sad/redakcja/delta)
│                        #   per etap: SKILL.md, agent.md, modules/, vault-schema.md, learning/
├── orchestrator/        # Infrastruktura sterowania (routing, bramki, takeover, kanały, log)
├── components/          # 37 komponentów domenowych (8 grup) + registry.md
├── tools/               # Dokumentacja narzędzi danaco-tool-* (parametry, I/O)
├── vault/               # Schematy danych: vault/index/log/agent-vault + versioning
├── references/          # Materiały referencyjne prawnicze i redakcyjne
├── assets/              # Szablony DOCX dla generatora pisma
├── learning/            # Dokumenty edukacyjne cross-etapowe
├── tbd/                 # Elementy wymagające decyzji przed produkcją (znaczniki)
└── meta/                # Metadane: dekompozycja v7, kanon v1.4, mapa 37, słownik
```

Szczegółowa mapa pokrycia 37 komponentów: [`meta/mapa-pokrycia-37.md`](meta/mapa-pokrycia-37.md).

---

## 5. Pliki prawdy i wersjonowanie

| Plik | Rola | Właściciel / prawa zapisu |
|---|---|---|
| `danaco-vault` | Główne repozytorium sprawy | Zapis **wyłącznie** orchestrator |
| `danaco-index` | Katalog akt (portfolio sprawy) | Właściciel `danaco-rejestr` |
| `danaco-log` | Dziennik **nieusuwalny** (append-only) | Orchestrator (append) |
| `danaco-agent-vault` | Plik roboczy agenta (per etap) | Agent etapu (jedyne wyjście) |

Zasada wersjonowania: **1 zadanie = 1 wersja vault**. Vault sądu
(`danaco-agent-vault-sad`) pozostaje **nienadpisywalny w obrębie iteracji** (PETL×3).

---

## 6. Instalacja i wywołanie

### Warianty uruchomienia silnika (MCP)

Plugin działa **w pełni w Claude Desktop z pełną bazą DanacoLex — bez zewnętrznego serwera**. Dwa warianty connectora:

| Wariant | Plik | Kiedy |
|---|---|---|
| **stdio‑lokalny (DOMYŚLNY)** | `.mcp.json` | silnik startuje lokalnie (`engine/bootstrap.py`): venv + zależności + rozpakowanie `lex.db.xz`. Pełna funkcjonalność, bez VPS. |
| **HTTP / HUB‑VPS** | `.mcp.http.json` | integracja z Danaco HUB na VPS (`mcp.danaco-core.pl`, OAuth2). Aktywacja: skopiować jako `.mcp.json`. |

### Wymagania środowiskowe

- **Python 3.10+** (wariant stdio‑lokalny — bootstrap stawia `venv` i instaluje zależności przy pierwszym starcie).
- ~0.5–1 GB miejsca na rozpakowaną bazę `engine/danaco-lex/lex.db` (ze spakowanej `lex.db.xz`).
- Klient: **Claude Desktop / Claude Code / Agent SDK** (realny subagent = realna bramka orchestratora).
- (Tylko wariant HUB) działający serwer `danaco-core` na VPS + OAuth2.

### Instalacja

1. Umieścić katalog pluginu w katalogu pluginów Claude Desktop (lub `claude --plugin-dir ./danaco-core-crs`).
2. Domyślnie aktywny jest connector **stdio‑lokalny** (`.mcp.json`) — przy pierwszym wywołaniu bootstrap przygotuje środowisko Pythona i bazę LEX. Dla trybu HUB/VPS: skopiować `.mcp.http.json` → `.mcp.json`.
3. Zweryfikować integralność: orchestrator wykonuje `danaco-tool-hash` przy każdym wejściu.

### Wywołanie

**Nowa sprawa (bieg bazowy):**
```
danaco-core-crs  · tryb: pełny  · katalog: /srv/danaco/sprawy/<id>
                 · strony: [...]  · cel: pozew o zapłatę  · akta: <ścieżka>
```

**Sprawa w toku (delta):**
```
danaco-delta  · katalog: /srv/danaco/sprawy/<id>
              · zapalnik: "sąd oddalił wniosek dowodowy z dnia ..."
```

**Pojedynczy etap (serwis):**
```
danaco-core-crs  · etap: ratio  · katalog: /srv/danaco/sprawy/<id>
```

Punkt wejścia i pełna logika routingu: [`SKILL.md`](SKILL.md).

---

## 7. Zależności

| Zależność | Rola |
|---|---|
| Baza LEX | Źródło aktualności normatywnej i prowenancji cytatów (bramka 3) |
| Narzędzia OCR/PDF | `danaco-tool-pdf-*`, `danaco-tool-ocr-*` — wczytanie akt |
| Studio generatora pisma | `danaco-studio` (WYŁĄCZNIE etap redakcja) + szablony `assets/` |
| Silniki deep analysis | `danaco-compas` (COVERAGE), `danaco-diagnostic` (6-wymiarowa dekompozycja) |
| HUB | Konsumpcja KANAŁU 2 (vault/index/log) przez panel operatora |

---

## 8. Inwarianty architektury (skrót)

- **DanacoGate 0–9** — bramki; `POMINIĘTA` nigdy nie symuluje PASS.
- **SAD / PETL×3** — werdykty: BRONI SIĘ / UPADA / DO PRZEBUDOWY; FAIL = ≥80% przekonania o obaleniu.
- **3-strike → takeover chirurgiczny** (tylko ognisko, nie cały etap) → STAN 2.
- **3 stany wyjścia:** STAN 1 (PDF + agent) / STAN 2 (orchestrator-za-agenta) / STAN 3 (error).
- **2 kanały:** KANAŁ 1 (PDF dla operatora) ‖ KANAŁ 2 (vault/index/log dla Hub).
- **Subsumpcja:** kotwica 5-elementowa (norma/próg/fakt/dowód/skutek).
- **Most argumentacyjny:** WSKAZUJE NORMĘ + POPIERA AUTORYTETEM.
- **Prowenancja (bramka 3):** każdy cytat = wywołanie LEX, wierność 1:1 z pinpointem.
- **Czystość brandowa:** PDF nie nosi logów ani błędów — błędy żyją w `danaco-log`.

Pełny rejestr inwariantów: [`meta/glossary.md`](meta/glossary.md) i kontrakt master
[`contracts/danaco-contract-orchestrator.md`](contracts/danaco-contract-orchestrator.md).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](LICENSE). Kontakt: support@danaco-core.pl*
