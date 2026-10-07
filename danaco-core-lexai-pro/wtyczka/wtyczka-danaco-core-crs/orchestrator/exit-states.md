---
name: exit-states
description: >-
  Specyfikacja trzech stanow wyjscia eksportu orchestratora: STAN 1 (agent etapowy ukonczyl prace, bramki PASS), STAN 2 (orchestrator wykonal takeover po 3x FAIL agenta, PDF czysty, wykonal: danaco_orchestrator) i STAN 3 (error terminalny, brak PDF, wpis w logu). Zawiera tabele stanow, mapowanie na kanaly PDF i vault/index/log, regule jeden-wynik-jeden-autor, zasade czystosci brandowej PDF, ASCII-mape przejsc, reguly brzegowe ES-1 do ES-6 oraz analogie kancelaryjne stanow.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Stany Wyjścia STAN 1 / STAN 2 / STAN 3

> Inwariant: **jeden wynik = jeden autor** (`wykonał:`) · czystość brandowa PDF.

---

## 1. Cel i rola

Stan wyjścia to **końcowa klasyfikacja każdego eksportu orchestratora**. Mówi operatorowi
i Hubowi *jak* powstał wynik: normalnie (agent), awaryjnie (orchestrator przejął ognisko),
czy nie powstał wcale (error). Stan jest **jawny w metadanych i logu**, nigdy w treści
pisma — to fundament czystości brandowej.

### Dlaczego trzy stany

System produkuje pisma o skutkach prawnych. Operator musi wiedzieć, czy trzyma w ręku
produkt w pełni wytworzony przez agenta etapowego (najwyższe zaufanie), czy fragment
powstał awaryjnie w trybie takeover (do świadomego przejrzenia), czy też operacja w ogóle
nie dała pisma (błąd do obsłużenia). Zacieranie tej granicy = ryzyko, że operator złoży do
sądu pismo, którego prowenancji nie zweryfikował.

---

## 2. Tabela stanów wyjścia

| Stan | Artefakt PDF | Vault/Index/Log | Adnotacja (metadane/log) |
|---|---|---|---|
| **STAN 1 — normalny** | ✓ kompletny | ✓ nowa wersja | `wykonał: danaco-agent-[etap]` / `wywołanie: [bazowe\|delta]` |
| **STAN 2 — awaryjny** | ✓ kompletny | ✓ nowa wersja | `wykonał: danaco_orchestrator` (takeover, ognisko) |
| **STAN 3 — error** | ✗ brak | ✓ z error logiem | `Error log: [przyczyna]` |

```
Zasada czystości brandowej:
  PDF NIGDY nie nosi zapisów technicznych, logów ani błędów.
  Błędy żyją WYŁĄCZNIE w danaco-log.
```

---

## 3. STAN 1 — Normalny (autor: agent)

**Warunek:** etap (lub całe pismo) ukończony przez `danaco-agent-[etap]`, wszystkie
właściwe bramki PASS (lub POMINIĘTA nieblokujące), finał Gate = DOPUSZCZONE.

```
PDF:        kompletny, brandowany Danaco
Vault:      nowa wersja (integracja danaco-agent-vault → vault.[etap])
Adnotacja:  wykonał: danaco-agent-[etap]
            wywołanie: bazowe | delta
            (delta dodatkowo: zapalnik: [opis])
```

To **stan docelowy** — każdy bieg dąży do STAN 1. Autorstwo merytoryczne należy do agenta
etapowego; orchestrator jedynie ocenił, zintegrował i wyeksportował.

---

## 4. STAN 2 — Awaryjny (autor: orchestrator-za-agenta)

**Warunek:** po 3× FAIL agenta na module/sekcji orchestrator wykonał **takeover
chirurgiczny** (patrz `takeover.md`). Ognisko wyprodukowane przez orchestratora, reszta
etapu UTRZYMANA z najlepszej próby agenta.

```
PDF:        kompletny, brandowany Danaco (czysty — bez śladu awarii)
Vault:      nowa wersja
Adnotacja:  wykonał: danaco_orchestrator         ◄── flaga UX
            ognisko: [nazwa modułu / sekcji]
            prowenancja_fresh: TRUE  (FALSE = blokada eksportu)
            wywołanie: bazowe | delta
```

**Flaga UX:** zmiana pola `wykonał` na `danaco_orchestrator` jest sygnałem dla operatora
(widocznym w Hub/metadanych, **nie w PDF**), że fragment powstał awaryjnie i wart jest
świadomego przejrzenia. Mimo to PDF pozostaje czysty i kompletny — operator dostaje
pełnowartościowe pismo, a informację o trybie czerpie z warstwy zarządczej.

> **Reguła jeden-wynik-jeden-autor:** dla danego etapu pole `wykonał` ma JEDNĄ wartość —
> albo agent (STAN 1), albo orchestrator (STAN 2). Nie ma „współautorstwa" w metadanych,
> mimo że treściowo reszta etapu pochodzi od agenta (to żyje w `ognisko:` jako informacja
> pomocnicza, nie jako drugi autor).

---

## 5. STAN 3 — Error terminalny (brak PDF)

**Warunek:** operacja nie może dać poprawnego pisma — np. hash_mismatch repo, bramka
KRYTYCZNA/BLOKUJĄCA nieusuwalna mimo retry i takeover, finał Gate = ZABLOKOWANE, lub
propagacja porażki twardej (STOP biegu).

```
PDF:        BRAK (nie powstaje żaden artefakt papierowy)
Vault:      zapisany do punktu zatrzymania + error_log
Index:      ostatni wierny stan
Log:        wpis ERROR / ZATRZYMANIA / ZABLOKOWANE z przyczyną
Adnotacja:  Error log: [przyczyna]
```

**Dlaczego brak PDF, a nie „PDF z ostrzeżeniem":** czystość brandowa jest bezwzględna.
Pismo z błędem technicznym/halucynacją autorytetu, nawet opatrzone ostrzeżeniem, mogłoby
trafić do sądu — ryzyko nie do zaakceptowania. Lepiej brak pisma + jawny błąd w logu (do
obsłużenia przez operatora) niż wadliwe pismo na papierze brandowym.

---

## 6. Mapa przejść do stanów (ASCII)

```
                       bieg pipeline / finał Gate
                                 │
         ┌───────────────────────┼────────────────────────┐
         ▼                       ▼                         ▼
  wszystkie bramki         3× FAIL agenta →         hash_mismatch /
  PASS + DOPUSZCZONE       takeover OK              ZABLOKOWANE /
  (agent kończy)           (orchestrator ognisko)   STOP twardy /
         │                       │                  takeover FAIL
         ▼                       ▼                         │
      STAN 1                  STAN 2                        ▼
   (autor: agent)       (autor: orchestrator)            STAN 3
         │                       │                    (error, brak PDF)
         ▼                       ▼                         │
   PDF + vault            PDF + vault                 vault do punktu
   wykonał: agent         wykonał: orchestrator       + error_log
                          prowenancja_fresh:TRUE       brak PDF
```

---

## 7. Relacja stanów do kanałów wyjścia

| Stan | KANAŁ 1 (PDF) | KANAŁ 2 (vault/index/log) |
|---|---|---|
| STAN 1 | ✓ czysty, brandowany | ✓ nowa wersja, `wykonał: agent` |
| STAN 2 | ✓ czysty, brandowany | ✓ nowa wersja, `wykonał: orchestrator`, ognisko, prowenancja_fresh |
| STAN 3 | ✗ (nieobecny) | ✓ paczka z error_log, adnotacja ZABLOKOWANE/STOP |

Szczegóły kanałów: `kanaly-wyjscia.md`.

---

## 8. Reguły brzegowe

| # | Reguła |
|---|---|
| ES-1 | PDF nigdy nie zawiera logów/błędów/adnotacji technicznych — czystość bezwzględna. |
| ES-2 | Jeden etap = jedna wartość `wykonał:` (agent XOR orchestrator). |
| ES-3 | STAN 2 wymaga `prowenancja_fresh: TRUE`; FALSE = blokada eksportu (→ STAN 3). |
| ES-4 | STAN 3 nie produkuje PDF — zawsze zostawia wierny vault do punktu + error_log. |
| ES-5 | Flaga STAN 2 żyje w metadanych/Hub, nie w treści pisma. |
| ES-6 | Każdy stan generuje dokładnie 1 wpis `danaco-log` (1 eksport = 1 wpis). |

---

## 9. Treść learningowa — jak czytać stany

**Analogia kancelaryjna:** STAN 1 to pismo podpisane przez prowadzącego prawnika
(agent). STAN 2 to pismo, gdzie senior counsel (orchestrator) musiał własnoręcznie
poprawić jeden akapit, bo młodszy trzykrotnie go zepsuł — pismo jest gotowe i czyste, ale
w aktach wewnętrznych jest notatka „akapit X — senior". STAN 3 to sytuacja, gdzie pisma
nie da się złożyć (brak właściwości sądu, halucynowane orzeczenie nie do zweryfikowania) —
zamiast wadliwego pisma, kancelaria odnotowuje problem do rozstrzygnięcia z klientem.

**Pułapka „STAN 2 jest gorszy, więc ukryjmy go w PDF":** odwrotnie. STAN 2 to *informacja
zarządcza dla operatora* — ukrycie jej w PDF nic nie daje (operator i tak dostaje czyste
pismo), a ujawnienie jej w warstwie Hub pozwala świadomie przejrzeć fragment awaryjny.
Czystość PDF i jawność metadanych to dwa niezależne wymogi — oba spełnione naraz.

**Pułapka „lepszy wadliwy PDF niż żaden":** nie w prawie. Pismo z fałszywym autorytetem
jest gorsze niż brak pisma — eksponuje klienta na rozprawie i podważa wiarygodność całej
linii. STAN 3 (brak PDF + jawny błąd) jest *bezpieczniejszy* niż wadliwy artefakt.

---

## 10. Powiązania

- `SKILL.md` — kompetencja #7 (exit states).
- `takeover.md` — droga do STAN 2.
- `propagacja-porazki.md` — droga do STAN 3 (STOP twardy) i do STAN 3 selektywnego (miękka).
- `gate-system.md` — finał Gate: DOPUSZCZONE→STAN 1, ZABLOKOWANE→STAN 3.
- `kanaly-wyjscia.md` — jak stan mapuje się na kanały eksportu.
- `../contracts/danaco-contract-orchestrator.md` — SEKCJA 5 (artefakty, autorstwo).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
