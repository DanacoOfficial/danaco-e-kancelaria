---
name: danaco-korelacje-tbd
description: >-
  Znacznik otwartej decyzji projektowej: komponent działa już dziś w trybie ograniczonym
  (res iudicata art. 366, litispendencja art. 192 pkt 1, związanie art. 386 § 6 KPC —
  aktywne zawsze), ale pełna część cross-portfolio (wzorce precedensów wewnętrznych,
  sygnał sprzeczności przeciwnika dla P1) czeka na zewnętrzny portfolio-indeks z HUB.
  Do czasu decyzji część cross-portfolio jest jawnie POMINIĘTA na bramce 7, nie
  symuluje PASS. Powiązane: TBD-02 (portfolio-indeks) i TBD-04 (granularność indeksu).
tbd_ref: TBD-02
priorytet: WYSOKI
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# TBD.md — danaco-korelacje: portfolio-indeks

---

## 1. Problem

Moduł case M4 (`danaco-korelacje`) wymaga cross-case / cross-client **indeksu portfolio**,
by ocenić wzorce precedensów wewnętrznych i zasilić silnik obalania wiarygodności
przeciwnika (P1, cross-fact). Indeks NIE istnieje — musi powstać PRZED włączeniem pełnej
części cross-portfolio.

---

## 2. Zakres zależny od TBD (co czeka)

```
DZIAŁA JUŻ TERAZ (bez indeksu — tryb ograniczony):
  ✓ res iudicata (art. 366) — test trójelementowy
  ✓ litispendencja (art. 192 pkt 1)
  ✓ związanie art. 386 §6 KPC
  ✓ historia instancyjna → ogniwa rozstrzygnięte (→ ratio)

CZEKA NA portfolio-indeks (część cross-portfolio = POMINIĘTA):
  ⏳ wzorce precedensów wewnętrznych (inne sprawy tego samego podmiotu)
  ⏳ wzorzec sprzeczności w narracji przeciwnika (sygnał systemowy → P1)
  ⏳ ocena strategiczna wzmacnia[]/osłabia[] z portfolio
```

---

## 3. Wymagania portfolio-indeksu (TBD-02)

```
STRUKTURA WPISU:
  id_sprawy / strony / sygnatura / etap / wynik / powiazania / hash

DOSTĘP:
  HUB → indeks → case   (NIE bezpośrednio przez agenta — agent nie sięga do portfolio sam)

AKTUALIZACJA:
  per zamknięcie sprawy / per eksport etapu

GRANULARNOŚĆ:  → TBD-04 (do ustalenia: per-klient / per-sąd / per-strona / cross-all)
```

---

## 4. Granularność indeksu (TBD-04, ŚREDNI)

Otwarte pytanie projektowe — zakres dopasowania w cross-portfolio:

| Opcja | Znaczenie | Ryzyko |
|---|---|---|
| per-klient | tylko sprawy tego samego klienta | wąskie, może gubić wzorce przeciwnika |
| per-strona | sprawy z udziałem tej samej strony (w tym przeciwnika) | najsilniejszy sygnał P1, ryzyko szumu |
| per-sąd | sprawy przed tym samym sądem/składem | przydatne dla linii orzeczniczych, mniej dla wiarygodności |
| cross-all | pełne portfolio | maksymalny zasięg, koszt obliczeniowy + ryzyko fałszywych korelacji |

Rekomendacja wstępna: **per-strona** jako podstawa sygnału P1 (wzorzec sprzeczności
przeciwnika), z filtrem relacyjnym ograniczającym szum (R6 FILTR-RELACYJNY).

---

## 5. Zachowanie do czasu zamknięcia TBD

```
IF portfolio-indeks NIEDOSTĘPNY:
   → część cross-portfolio = POMINIĘTA (jawna adnotacja na bramce 7)
   → NIE symuluje PASS, NIE blokuje pipeline
   → vault.case.powiazania.cross_portfolio.status = "POMINIĘTA"
```

To zachowanie jest zgodne z inwariantem bramek: POMINIĘTA ≠ PASS, zawsze jawnie
adnotowana.

---

## 6. Warunek zamknięcia TBD

```
✓ HUB udostępnia portfolio-indeks zgodny ze strukturą z §3
✓ Granularność ustalona (TBD-04 rozstrzygnięty)
✓ danaco-tool-korelacje wpięty i przetestowany z LIVE danymi portfolio
✓ M4 przetestowany end-to-end z prawdziwymi powiązaniami cross-case
→ wówczas: cross_portfolio.status przełącza się POMINIĘTA → AKTYWNE
```

---

## Powiązania

- Skill: [`SKILL.md`](SKILL.md) · Kontrakt: [`contract.md`](contract.md)
- Moduł: [`../../../stages/case/modules/danaco-mod-korelacje.md`](../../../stages/case/modules/danaco-mod-korelacje.md)
- Rejestr TBD: `../../../tbd/tbd-02-portfolio-indeks.md` · `../../../tbd/tbd-04-korelacje-granularnosc.md`
- Silnik P1: `danaco-tool-korelacje` (cross-fact, obalanie wiarygodności)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
