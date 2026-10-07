---
name: danaco-delta
description: >-
  Punkt wejścia dla spraw w toku (ścieżka 2) i najczęściej uruchamiany etap systemu. Orchestrator odczytuje opis zapalnika, weryfikuje stan sprawy (projekcja, diff, log), ustala klasę zapalnika (A–E / OTWARTA) i cel adwersaryjny, rozstrzyga twardy warunek powrotu do akt (R6 trójstanowy), po czym inicjuje pełny re-run pipeline z wywołaniem delta: case → akta → ratio → strategia ⇄ sad (PETL×3) → redakcja. Agenci jak w biegu bazowym. Wyniki: UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-delta — Re-run Deterministyczny w Toku Sprawy

> Powiązania: [`agent.md`](agent.md) · [`zapalnik.md`](zapalnik.md) · [`zasada-delta.md`](zasada-delta.md) · [`twardy-warunek-akt.md`](twardy-warunek-akt.md) · [`pipeline-delta.md`](pipeline-delta.md) · [`sad-jako-adwersarz.md`](sad-jako-adwersarz.md) · [`stagnacja-procesowa.md`](stagnacja-procesowa.md) · [`vault-schema.md`](vault-schema.md) · [`conditional-modules/README.md`](conditional-modules/README.md) · kontrakt: [`../../contracts/danaco-contract-orchestrator.md`](../../contracts/danaco-contract-orchestrator.md) (SEKCJA 4)

---

## 0. Czym jest delta i czym NIE jest

`danaco-delta` jest **etapem warunkowym** — w praktyce **najczęściej uruchamianym**. Nie jest osobnym
etapem z własnymi modułami analitycznymi. Realizuje **pełny re-run** całego pipeline z delegaturą
delta przez **tych samych agentów**, co ścieżka bazowa. Kontrakty per etap są **identyczne** (te same
dokumenty: CZĘŚĆ I = delegatura bazowa, CZĘŚĆ II = delta) — orchestrator zmienia wyłącznie **wywołanie**.

```
NIE jest:                                  JEST:
  ✗ osobnym agentem                          ✓ inną delegaturą tych samych agentów
  ✗ selektywną poprawką jednego etapu        ✓ pełnym re-runem case→redakcja
  ✗ klasyfikatorem zdarzeń do listy          ✓ rozpoznaniem zapalnika z opisu (otwarte)
  ✗ modułem warunkowym if/then               ✓ rdzeniem pipeline (moduły = osobna kategoria)
```

**Zasada naczelna (z kontraktu orchestratora, SEKCJA 4.2):**
DETERMINIZM jest w **ODPOWIEDZI** (zawsze pełny re-run, stała struktura),
NIE w **WYZWALACZU** (rozpoznanie szerokie). Jedna infrastruktura — różne parametry wejściowe.

---

## 1. Cel etapu

Aktualizacja pełnej analizy sprawy o **nowe okoliczności** przy zachowaniu **ciągłości** poprzednich
wyników (addytywność: UTRZYMAJ / KORYGUJ / UZUPEŁNIJ / DODATKOWY / WYCOFANIE). Produktem nie jest
„nowa sprawa", lecz **nowa wersja vault** tej samej sprawy + ewentualne nowe pisma — z pełnym
zachowaniem wersjonowania i dziennika (`danaco-log`).

---

## 2. Kiedy aktywowany (warunek wejścia — ŚCIEŻKA 2)

```
SPRAWA W TOKU:  danaco-vault istnieje
            AND min. 1 ukończony etap (vault.[etap] niepusty)
            AND cokolwiek NOWEGO wymagającego czynności procesowej
                (w tym: STAGNACJA = brak czynności przez nieuzasadniony czas)
```

Rozpoznanie ścieżki należy do orchestratora (SEKCJA 2 kontraktu, KROK 2, Warunek 3):
`IF vault.[etap] istnieje → wywołanie: delta`. Patrz: [`zapalnik.md`](zapalnik.md) (zasada otwarta).

---

## 3. Sekwencja działań orchestratora (przed inicjacją agentów)

```
KROK 1  danaco-tool-sprawa-projekcja  → odczyt AKTUALNEGO vault (projekcja JSON)
KROK 2  danaco-tool-sprawa-diff       → delta między bieżącą a poprzednią wersją vault
KROK 3  danaco-tool-orchestrator-log (READ) → ostatnia czynność + data
                                         (TEST STAGNACJI dla klasy E — patrz stagnacja-procesowa.md)
KROK 4  Orchestrator USTALA parametry zapalnika:
            opis_zapalnika     (string — przekazywany WSZYSTKIM agentom delta)
            klasa_zapalnika    (A / B / C / D / E / OTWARTA — parametr FOKUSU, nie zawęża etapów)
            cel_adwersaryjny   (PRZECIWNIK / SĄD / ORGAN — per klasa)
KROK 5  TWARDY WARUNEK powrotu do akt (R6: v2 trójstanowy + filtr relacyjny)
            → FALSE / UNCERTAIN / TRUE  (kompetencja orchestratora — patrz twardy-warunek-akt.md)
KROK 6  Inicjacja agentów DELTA w sekwencji (KROK 7 niżej)
```

> **Krytyczne:** klasa zapalnika jest **parametrem fokusu**, NIE zawężeniem zakresu. Re-run jest
> **zawsze pełny** — `case → akta → ratio → strategia ⇄ sad → redakcja`. Klasa C/E zmienia jedynie
> **cel adwersaryjny** (sąd/organ zamiast strony przeciwnej) — patrz [`sad-jako-adwersarz.md`](sad-jako-adwersarz.md).

---

## 4. Co orchestrator przekazuje KAŻDEMU agentowi DELTA

```
  kontrakt:          danaco-contract-[etap]  CZĘŚĆ II  (delegatura delta)
  wywołanie:         delta
  opis_zapalnika:    opis nowych okoliczności (string)
  klasa_zapalnika:   A / B / C / D / E / OTWARTA
  cel_adwersaryjny:  PRZECIWNIK / SĄD / ORGAN
  sprawa_diff:       wynik danaco-tool-sprawa-diff (JSON)
  vault_section:     poprzedni wynik etapu (danaco-vault, sekcja [etap])
  warunek_akt:       FALSE / UNCERTAIN / TRUE + gradacja G1/G2/G3 (jeśli TRUE)
```

Każdy agent wykonuje **KROK 0 DELTA** (obligatoryjny — patrz [`agent.md`](agent.md)) zanim sięgnie po
jakikolwiek moduł.

---

## 5. Pipeline delta (ZAWSZE pełny)

```
case-delta → akta-delta → ratio-delta → strategia-delta ⇄ sad-delta (PETL×3) → redakcja-delta
```

Szczegóły zadań per etap: [`pipeline-delta.md`](pipeline-delta.md).
Pętla `strategia-delta ⇄ sad-delta` działa jak w biegu bazowym (PETL×3, koniunkcja warunków (a)–(d), FAIL =
≥80% przekonania o obaleniu). Vault sad-delta: seria `iteracja_delta_N` — **NIENADPISYWALNA**.

---

## 6. Segregacja uprawnień (poziom etapu)

```
READ:   danaco-vault / danaco-index / danaco-log (VPS) — wszystkie sekcje (każdy agent delta)
WRITE:  danaco-agent-vault-delta — sekcja delta-[etap] per sesja (agent etapu)
        danaco-vault — WYŁĄCZNIE orchestrator (integracja wyników, 5 trybów)
        danaco-log   — WYŁĄCZNIE orchestrator (1 wpis per eksport)
BRAK:   agent NIE pisze do danaco-vault ani do vault innego etapu
studio_analiza_prawna: TAK wyłącznie danaco-agent-redakcja (delta) / NIE pozostałe
```

---

## 7. Integracja wyników (orchestrator — 5 trybów)

| Tryb | Zachowanie vault | Wpis log |
|---|---|---|
| **UTRZYMAJ** | sekcja BEZ ZMIAN | „zweryfikowano [etap] — brak delty" |
| **KORYGUJ** | sekcja ZASTĄPIONA; poprzednia → archiwum | „koryguj [etap] — sekcja: [lista]" |
| **UZUPEŁNIJ** | sekcja POWIĘKSZONA (append, ten sam wątek) | „uzupełnij [etap] — addytywne: [opis]" |
| **DODATKOWY** | oryginał NIENARUSZONY + nowa sekcja `vault.[etap]_dodatkowy` | „dodatkowy [etap] — nowa sekcja: [opis]" |
| **WYCOFANIE** (R5) | oryginał UTRZYMAJ + sekcja `wycofanie` + **STOP + eskalacja operatora** | „wycofanie [etap] — eskalacja checkpoint" |

```
MERGE: danaco-vault (nowa wersja) = poprzednia + delta (per reguły wyżej)
LOG:   1 wpis per eksport orchestratora (NIEUSUWALNY)
INDEX: aktualizacja IF nowe dokumenty
```

Pełna definicja trybów: [`zasada-delta.md`](zasada-delta.md). WYCOFANIE wymaga warunków
**kumulatywnych** (EV<0 AND 3×FAIL PETL bez linii zapasowej AND res iudicata zarządzalna) i
**obligatoryjnej** eskalacji `danaco-tool-orchestrator-checkpoint` → Danaco Chat.

---

## 8. Bramki jakości (delegatura delta)

Delta **nie wprowadza nowych bramek** — dziedziczy bramki etapów (DanacoGate 0–9), lecz stosuje je do
**zmienionych** sekcji. Status: PASS / FAIL (retry ×3) / POMINIĘTA (jawna adnotacja — NIE symuluje PASS).

| Bramka | W delcie krytyczna gdy | Skutek FAIL |
|---|---|---|
| 0 reżim | zapalnik zmienia reżim/instancję (środek zaskarżenia) | retry; po 3× takeover chirurgiczny (R2) |
| 1 terminy | nowe terminy z zapalnika | retry; ryzyko prekluzji (art. 217 §2, 381 KPC) |
| 2 pokrycie akt | TWARDY WARUNEK pominięty | KRYTYCZNA — retry z przypomnieniem warunku |
| 3 prowenancja cytatu | nowe orzeczenia/podstawy | KRYTYCZNA — cytat 1:1 z bazy LEX |
| 7 spójność grafu | nowe powiązania (wątek równoległy) | retry |
| 8 kalibracja | nowa prognoza po recalibration | KRYTYCZNA w sad-delta |

> Po 3×FAIL z tej samej przyczyny → **takeover chirurgiczny orchestratora (R2)** — wynik STAN 2
> (flaga UX: `wykonał: danaco_orchestrator`).

---

## 9. Wynik i kanały wyjścia

```
KANAŁ 1 (operator):  PDF — TYLKO gdy delta wytworzyła nowy/zmieniony artefakt (KORYGUJ/UZUPEŁNIJ/
                     DODATKOWY/WYCOFANIE). UTRZYMAJ = brak nowego PDF.
KANAŁ 2 (Hub):       danaco-vault (nowa wersja) + danaco-index + danaco-log — ZAWSZE.
```

Stany wyjścia: STAN 1 (PDF + autor agent) / STAN 2 (orchestrator-za-agenta po takeover) / STAN 3
(error terminalny w log, NIE w PDF).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
