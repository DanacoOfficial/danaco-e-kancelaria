---
name: danaco-sentinel-contract
description: >-
  Kontrakt wywołania komponentu danaco-sentinel — moduł zerowy M0 etapu danaco-ratio.
  Sonda go/no-go przed pracą prawną: weryfikuje dostępność i spójność bazy Danaco LEX
  (LEX_TRACE) oraz aktualność norm i orzeczeń na dzień zdarzenia/zapalnika (R1, R9),
  sprzężona z DEADLINE-GATE. Wydaje werdykt GO albo NO-GO (eskalacja do
  orchestrator-checkpoint). Aktywacja: bieg bazowy i delta ZAWSZE. Mechanizm odrębny od bramek
  DanacoGate — zasila kontrolę R1 (w M1/M4) i bramkę 1; sam nie ma własnej bramki.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — danaco-sentinel

## Rola
Sonda go/no-go przed pracą prawną: dostępność i spójność bazy LEX (`LEX_TRACE`) oraz
walidacja procesowa aktualności norm i orzeczeń **na dzień**, sprzężona z DEADLINE-GATE.

## Etap i moduł
Etap: `danaco-ratio` · Moduł: `danaco-mod-sentinel` (**M0** — moduł zerowy, przed
właściwą pracą). Mechanizm **go/no-go**, **NIE** bramka 0–9.

## Warunek aktywacji (bieg bazowy / delta)
- **bieg bazowy:** **ZAWSZE** — pierwszy krok etapu ratio (warunek wejścia w pracę prawną).
- **delta:** **ZAWSZE** — w KROKU 0 delty, przed każdym modułem; aktualność na dzień
  `zapalnik.data`. R9 wykrywa nowelizację/uchylenie między wersją bazową a zapalnikiem.

## Wywołanie
Delegowany przez orchestratora / `danaco-agent-ratio` jako **M0**, kontrakt
`kontrakt_etap` (etap ratio), **przed** kompletacją podstaw (M1). W trybie sprawy każde
wywołanie LEX przekazuje `katalog_sprawy` + `sygnatura`.

## Kontrakt I/O

**Wejście (READ):**
- `vault.case`: `zdarzenie.data`, terminy (w tym prekluzyjne), `rezim_procesowy`.
- `zapalnik.data` (delta) — dzień, na który liczona jest aktualność.
- Pula norm/orzeczeń kandydujących (wstępna, z mapy faktów akta — W2).

**Wyjście:**
- Werdykt `{ go_no_go: GO | NO-GO, aktualnosc: per_norma[], deadline_gate: OK | FAIL }`.
- **GO** → przepuszczenie pipeline ratio (M1); **NO-GO** → eskalacja
  `orchestrator-checkpoint` (STOP etapu).
- `danaco-log` — wpis werdyktu i ewentualnej eskalacji.
- Sygnały: RECOVERY / AKTUALIZACJA / TEMPORALNY_FAIL (→ M1 · R1) / DEADLINE FAIL (→ bramka 1).

## Kontrole per-modułowe (bramki DanacoGate + kontrola wewnętrzna)
| Kontrola | Status | Uwaga |
|---|---|---|
| (go/no-go) | mechanizm odrębny | LEX_TRACE OK + R9 spełniony |
| R1 (temporalna) | **zasilana**, nie egzekwowana tu | egzekucja w M1/M4 (kontrola twarda), NIE bramka DanacoGate 0 (ta należy do `danaco-wszczecie`/`danaco-forum`) |
| Bramka 1 (DEADLINE-GATE) | **zasilana** | tylko gdy aktywny termin (prekluzyjny) |

> Sentinel **nie posiada** własnej bramki DanacoGate — wydaje sygnały zasilające kontrolę
> R1 w M1 i bramkę 1 (terminy) w case/akta.

## Narzędzia (kontrakt wywołania)
`kontrakt_etap`, `danaco-tool-sentinel` (`LEX_TRACE`), `danaco-tool-lex-aktualnosc`,
`danaco-tool-lex-prowenancja-orzeczenia`, `danaco-tool-orchestrator-checkpoint`.

**Koperta zwrotki:** `{ ok, dane | blad{kod, opis, szczegoly}, wersja, ostrzezenia? }` —
`ostrzezenia` typu `TRACE_NIEZAPISANY` traktuj jako sygnał korekty wywołania (brak
`katalog_sprawy`).

## Zależności
- **Wymaga:** `vault.case` (data zdarzenia, terminy, reżim).
- **Zasila:** M1 `danaco-mod-podstawy` (R1 twardy) · bramka 1 (terminy) · `danaco-log`.
- **Poprzednik etapowy:** `danaco-akta` (dostarcza pulę norm/orzeczeń przez W2).

## Błędy i obsługa
| Sytuacja | Kod (przykł.) | Reakcja |
|---|---|---|
| baza LEX niedostępna/niespójna | `LEX_TRACE_BRAK` | **NO-GO** → orchestrator-checkpoint (STOP) |
| ślad bez sprawy | `TRACE_NIEZAPISANY` | dopnij `katalog_sprawy`, powtórz wywołanie |
| norma uchylona | `TEMPORALNY_FAIL` | flaga R1 → M1 (norma usuwana z puli) |
| termin prekluzyjny miniony | `DEADLINE_FAIL` | sygnał do bramki 1 (KRYTYCZNA) |

## Zasady specyficzne
- Uruchamiany **przed** pracą prawną — nigdy w trakcie ani po.
- NO-GO eskaluje do operatora; braku bazy **nie uzupełnia z pamięci**.
- Aktualność weryfikowana **na dzień** zapalnika/czynności.
- Norma uchylona → TEMPORALNY_FAIL; termin prekluzyjny miniony → DEADLINE FAIL (bramka 1).
- **Concurrent state (wywołania współbieżne):** M0 jest **serializowany per sprawa** —
  dwa równoległe wywołania delta na tej samej `sygnatura` NIE mogą wykonywać LEX_TRACE
  równocześnie. Orchestrator kolejkuje wywołania M0: drugie czeka na wynik pierwszego.
  Jeśli pierwsze zwróciło GO → drugie reużywa werdyktu (TTL: czas trwania sesji delta).
  Jeśli pierwsze zwróciło NO-GO → drugie jest automatycznie blokowane (NO-GO propagowany).
  Cel: uniknięcie race condition na stanie bazy LEX i zduplikowanych wpisów `danaco-log`.

## Zakazy
- Rozpoczęcie pracy prawnej bez wyniku **GO**.
- Uzupełnianie braku bazy treścią z pamięci.
- Użycie normy uchylonej lub po terminie prekluzyjnym.
- Traktowanie sentinela jako bramki 0–9 (i „zaliczanie PASS").

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
