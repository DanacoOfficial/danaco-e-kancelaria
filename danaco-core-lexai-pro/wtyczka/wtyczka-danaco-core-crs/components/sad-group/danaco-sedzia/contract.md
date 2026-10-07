---
name: danaco-sedzia-contract
description: >-
  Kontrakt wywołania komponentu danaco-sedzia — silnik próbnego sądu etapu danaco-sad
  (grupa sad-group), moduły M1 danaco-mod-atak-analiza → M2 danaco-mod-atak-teza. Bierze
  linię wiodącą strategii i próbuje ją obalić jednym ciosem 4-elementowym
  (KONTRTEZA/OGNISKO/PODSTAWA/SKUTEK) w punkt nośny osi pisma, zasilając bramki własne
  7 i 9 oraz bramki wejścia armaty 3 i 8. Wywoływany wyłącznie przez danaco-orchestrator;
  agent wykonujący: danaco-agent-sad.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania komponentu: danaco-sedzia

> Komponent: [`SKILL.md`](SKILL.md) · Etap: [`../../../stages/sad/SKILL.md`](../../../stages/sad/SKILL.md)
> Master pętli (nadrzędny): [`../../../contracts/danaco-contract-orchestrator.md`](../../../contracts/danaco-contract-orchestrator.md) — SEKCJA 3 (SAD-KONFRONTACJA)

Ten plik to **kontrakt WYWOŁANIA** komponentu `danaco-sedzia`: precyzuje warunek aktywacji (bieg bazowy/delta), kontrakt I/O, bramki per-modułowe, zależności i obsługę błędów. Jest podrzędny wobec kontraktu etapu `danaco-contract-sad` i mastera `danaco-contract-orchestrator` (SEKCJA 3) — w razie sprzeczności wygrywa kontrakt etapu, a nad nim master.

---

## 2. Warunek aktywacji

### 2.1 BIEG BAZOWY — delegatura I (nowa sprawa)

```
PRECONDITIONS (wszystkie TRUE):
  P-R1  danaco-strategia ukończona → vault/strategia.{linia_wiodaca, armata} != null
  P-R2  R10 ARMATA-SALWA zakończony:  gate(3, armata)=PASS  ∧  gate(8, armata)=PASS
  P-R3  orchestrator zainicjował iterację (orchestrator_router → orchestrator_deleguj)
  P-R4  iteracja_N ≤ 3  (PETL max ×3)

IF NOT P-R1 → STOP: brak WEJŚCIA A — komponent nie startuje
IF NOT P-R2 → STOP: armata bez prowenancji NIE wchodzi do PETL
              → retry armaty (max ×2) → po ×2: takeover chirurgiczny armaty (R2)
IF iteracja_N > 3 → przejście do protokołu 3×FAIL (WARIANT A/B/C — master SEKCJA 3)
```

### 2.2 DELTA — delegatura II (sprawa w toku)

```
PRECONDITIONS:
  P-D1  orchestrator rozpoznał ŚCIEŻKĘ 2 (danaco-delta aktywna)
  P-D2  KROK 0 DELTA wykonany:
          READ vault-sad (sesja bazowa)  ∧  READ vault-delta/strategia-delta
          ∧  odczyt {opis_zapalnika, klasa_zapalnika}
  P-D3  R6 — test twardego warunku powrotu do akt (binary; domniemanie FALSE)

ROZSTRZYGNIĘCIE (zasada delta, 5 trybów + przypadek szczególny):
  UTRZYMAJ    : linia=UTRZYMAJ ∧ zapalnik ∌ fundament → konfrontacja AKTUALNA (brak iteracji)
  KORYGUJ     : linia zmieniona częściowo            → nowa iteracja_delta_N
  UZUPEŁNIJ   : nowy wątek additive do linii         → nowa iteracja_delta_N
  DODATKOWY   : nowa równoległa linia                → nowa iteracja_delta_N
  WYCOFANIE(R5): linia wycofana (EV<0 ∧ 3×FAIL ∧ res iudicata) → konfrontacja bezprzedmiotowa (adnotacja vault-delta + STOP + checkpoint operatora)
  [klasa C]   : rozstrzygnięcie sądu                 → REPLIKA SĄDU II INSTANCJI (iteracja_delta_N)
```

---

## 3. Kontrakt I/O

### 3.1 WEJŚCIE

| Klucz | Źródło | Tryb | Wymagalność | Bramka |
|---|---|---|---|---|
| `linia_wiodaca` | `vault/strategia` (główna — NIE ewentualna) | READ | OBLIGATORYJNE | izolacja A |
| `armata` | `vault/strategia` | READ | OBLIGATORYJNE (po R10) | 3 + 8 (pre) |
| `lex.*` | Baza LEX (przez narzędzia) | READ | per cios | 3 |
| `vault-sad[bazowy]` | `danaco-agent-vault-sad` | READ | [delta] | — |
| `strategia-delta` | `vault-delta` | READ | [delta] | — |
| `{zapalnik, klasa}` | prompt orchestratora | READ | [delta] | — |

**Kontrakt izolacji (twardy):** komponent NIE MA dostępu do `linie_zapasowe`, `petitum_ewentualne`, `argumentacja_warunkowa`, `kontrargumentacja`, `prognoza`, `ugoda`, `danaco-agent-vault` innych etapów. Naruszenie izolacji = unieważnienie testu (cios mógł trafić w peryferia widząc całość).

### 3.2 WYJŚCIE

```
danaco-agent-vault-sad (APPEND-ONLY, OSOBNY PLIK):
  iteracja_[N] | iteracja_zap_[N] | iteracja_delta_[N]:
    ── treść komponentu (danaco-agent-sad) ──
    kontrteza   : teza sprzeczna, falsyfikowalna
    ognisko     : pinpoint w osi (paragraf/fakt/norma/kotwica)
    podstawa    : {norma|orzeczenie, brzmienie/ratio, pinpoint, metryka_temporalna}  (1:1 LEX)
    skutek      : konsekwencja procesowa konkretna + podstawa
    kryteria    : {a,b,c,d}  ← DEKLARACJA agenta (nie rozstrzygnięcie)
    ── utrwala orchestrator (sedzia-werdykt) ──
    werdykt     : BRONI SIĘ | UPADA | DO PRZEBUDOWY
    przekonanie_%: liczba 0–100
    timestamp   : ISO
```

**Autor treści = agent (`wykonał: danaco-agent-sad`); autor werdyktu = orchestrator.** Komponent NIGDY nie zapisuje pola `werdykt`/`przekonanie_%` — to wyłączna kompetencja orchestratora (`danaco-tool-sedzia-werdykt`).

---

## 4. Bramki per-modułowe

| Bramka | Moduł | Warunek PASS | FAIL → akcja | POMINIĘTA? |
|---|---|---|---|---|
| **3** prowenancja (armata) | pre-M1 | Każdy cytat armaty = LEX 1:1 z pinpointem | STOP wejścia → retry armaty ×2 → takeover R2 | NIE — KRYTYCZNA STOP |
| **8** wierność (armata) | pre-M1 | Most arg.: WSKAZUJE NORMĘ + POPIERA AUTORYTETEM | jw. — BLOKADA STOP | NIE — KRYTYCZNA STOP |
| **3** prowenancja (podstawa ciosu) | M2 | Cytat podstawy = `lex-wiernosc` 1:1 + pinpoint | STOP przekazania → retry M2 | NIE |
| **7** cios w punkt nośny | M2 | Cios trafia w OGNIWO NOŚNE osi (nie peryferia) | Cios nieważny jako test → retry M1/M2 | Jeśli cel=peryferia → cios nieważny |
| **8** wierność (podstawa ciosu) | M2 | Most arg. dla podstawy adwersaryjnej | STOP przekazania | NIE dla podstawy adwersaryjnej |
| **9** werdykt per iteracja | post-M2 | Werdykt wystawiony + zapis w vault-sad | Iteracja niezamknięta → brak proof → STOP inicjacji redakcji | Pominięcie = brak proof_przejscia |

> M1 (`atak-analiza`) to **analiza wstępna** — własnych bramek finalnych nie ma; bramki 7/9 audytuje M2 na kompletnym ciosie. Jeśli M1 nie znajdzie punktu nośnego → sygnał do orchestratora (linia spoista = kandydat BRONI SIĘ, lub rozproszona = przebudowa); decyzja: orchestrator.

---

## 5. Zależności

### 5.1 Narzędzia (serwer danaco-core)

| Narzędzie | Typ | Moduł | Rola |
|---|---|---|---|
| `danaco-tool-sprawa-odczytaj` | READ | M1 | sekcje `linia_wiodaca` + `armata` (WYŁĄCZNIE) |
| `danaco-tool-sedzia-szkielet` | ANALIZA | M1, M2 | szkielet 4-elem. → dopracowanie ciosu |
| `danaco-tool-lex-szukaj` | READ | M2 | podstawa normatywna/orzecznicza |
| `danaco-tool-lex-wiernosc` | READ | M2 | cytat podstawy 1:1 (bramka 3, NIGDY z pamięci) |
| `danaco-tool-sedzia-werdykt` | WRITE | post-M2 | werdykt per iteracja (orchestrator) |
| `danaco-tool-gate-audyt` | AUDYT | post-M2 | bramki 7, 9 |
| `danaco-tool-orchestrator-checkpoint` | STEROW. | PASS/3×FAIL | STOP konsultacyjny (operator) |
| `danaco-tool-orchestrator-log` | WRITE | post-M2 | wpis do `danaco-log` (orchestrator) |

### 5.2 Zależności kierunkowe

```
UPSTREAM (dostawca):   danaco-strategia → {linia_wiodaca, armata}  [bez tego komponent nie startuje]
DOWNSTREAM (odbiorca):  PASS → danaco-redakcja        |  FAIL → danaco-strategia (ujawnienie tezy)
ARBITER (zarządza):    danaco-orchestrator (SEKCJA 3 mastera — pętla, ocena, werdykt)
DOSSIER (czytelnik):   takeover R2 (3-strike) — pełna seria iteracji vault-sad
```

---

## 6. Obsługa błędów i przypadki brzegowe

| Sytuacja | Wykrycie | Reakcja kontraktowa |
|---|---|---|
| Armata bez prowenancji | gate(3\|8, armata)=FAIL | STOP przed PETL → retry armaty ×2 → takeover chirurgiczny armaty (R2) |
| Brak punktu nośnego (M1) | M1 nie wskazuje ogniwa nośnego | Sygnał do orchestratora: linia spoista (→BRONI SIĘ) lub rozproszona (→przebudowa) |
| Cios trafia w peryferia | gate(7)=FAIL | Cios nieważny jako test → retry M1/M2 |
| Cytat „z pamięci" | gate(3, podstawa)=FAIL | STOP przekazania → retry M2 z `lex-wiernosc` |
| Iteracja niezamknięta | brak werdyktu (gate 9) | Brak proof_przejscia → STOP inicjacji redakcji |
| 3×FAIL linii wiodącej | iteracja_3 = UPADA/DO PRZEBUDOWY | WARIANT A (linia zapasowa) / B (PRZEPUŚĆ + checkpoint operatora) / C (STOP konsultacyjny) — master SEKCJA 3 |
| PASS, lecz lepszy koncept | orchestrator identyfikuje | STOP konsultacyjny (checkpoint → operator) mimo PASS |
| Delta: linia UTRZYMAJ, zapalnik ∌ fundament | R6 = FALSE | UTRZYMAJ — konfrontacja poprzednia aktualna, brak nowej iteracji |
| Delta: WYCOFANIE (R5) | strategia-delta = WYCOFANIE | Konfrontacja bezprzedmiotowa — adnotacja w vault-delta |

---

## 7. Postconditions (gwarancje wyjścia)

```
PO PASS (BRONI SIĘ):
  ✓ vault-sad zawiera iteracja_N z werdyktem BRONI SIĘ + proof_iteracji
  ✓ danaco-log: wpis "SAD PASS, iteracja N, przekonanie %"
  ✓ orchestrator inicjuje danaco-agent-redakcja (chyba że STOP konsultacyjny)

PO FAIL (iteracja 1–2):
  ✓ vault-sad zawiera iteracja_N z werdyktem UPADA/DO PRZEBUDOWY + ognisko
  ✓ orchestrator UJAWNIA tezę danaco-agent-strategia (NIE agentowi sad)
  ✓ strategia produkuje linia_wzmocniona_N → iteracja N+1

PO 3×FAIL:
  ✓ vault flaga ryzyka + danaco-log wpis + (WARIANT B) checkpoint operatora
  ✓ PDF bez adnotacji "3×FAIL" (zasada czystości brandowej)

INWARIANT KOŃCOWY:
  vault-sad APPEND-ONLY zachowany — żadna istniejąca iteracja niezmodyfikowana
```

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
