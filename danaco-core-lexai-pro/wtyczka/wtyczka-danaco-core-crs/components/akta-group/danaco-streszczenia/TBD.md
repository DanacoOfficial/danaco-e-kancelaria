---
name: danaco-streszczenia-tbd
description: >-
  Znacznik otwartej decyzji projektowej: docelowe narzędzie ma sporządzać zwięzłe,
  indeksowalne streszczenie każdego dokumentu akt (moduł M2, etap danaco-akta), które
  zasila danaco-index i stanowi paliwo twardego warunku powrotu do akt (filtr relacyjny
  R6) w delegaturze delta. Do czasu wdrożenia działa trybem zastępczym z adnotacją
  TBD-01 w danaco-log. Źródło decyzji: ../../../tbd/tbd-01-streszczenia-impl.md.
tbd_ref: TBD-01
priorytet: WYSOKI
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# TBD.md — `danaco-streszczenia` (znacznik decyzji TBD-01)

> Metodyka komponentu: [`SKILL.md`](SKILL.md) · Kontrakt: [`contract.md`](contract.md).

---

## Element

`danaco-streszczenia` — narzędzie per-dokument · etap **akta**, moduł **M2**
(`danaco-mod-streszczenia`) · komponent **NOWY** (mapa 37, SPEC 3264:
`🆕 NOWY · ⚠ narzędzie per-dok`).

## Priorytet

**WYSOKI** — paliwo filtra relacyjnego delty (R6).

## Co blokuje

Pełne wdrożenie etapu **akta** M2 w obu delegaturach:
- **bieg bazowy, M2** — zasilenie `danaco-index` warstwą poznawczą (streszczenia per dokument);
- **delta KROK 0** — szybki shallow-scan: czy fakt zapalnika ma pokrycie w
  streszczeniach (filtr przed deep-scan; podstawa decyzji FALSE twardego warunku R6).

Bez tego narzędzia delegatura delta **zawsze** przechodzi do głębokiego powrotu do
akt (R6 = TRUE), bo nie ma płytkiego pokrycia, na którym można bezpiecznie orzec FALSE.

## Problem

Moduł M2 wymaga narzędzia generującego streszczenia per-dokument zapisywane w
`danaco-index`. Komponent figuruje w mapie 37 jako 🆕 NOWY — nie istnieje jako
narzędzie MCP. Do czasu wdrożenia M2 działa **trybem zastępczym** (agent: ekstrakcja
`danaco-tool-pdf-tekst` → streszczenie wg 5-polowego schematu → zapis
`danaco-tool-sprawa-zapisz`), z **obowiązkową adnotacją TBD-01 w `danaco-log`**.

## Wymagania docelowego narzędzia

- **Streszczenie per-dokument**, 5 pól: `temat` (1 zdanie) · `tresc_kl[]` (fakty/
  twierdzenia/wnioski) · `klasyfikacja` (pozew/odpowiedź/postanowienie/dowód/inne) ·
  `cytaty[]` z **pinpointem** (`dokument:strona:akapit`) · `powiazania[]` (relacje).
- **Zapis w `danaco-index`** (warstwa poznawcza per dokument) — **NIE** w
  `danaco-agent-vault`. Streszczenie jest rekordem indeksu sprawy, dostępnym dla
  delty i Hub.
- **Format parsowalny przez Hub** — zgodny z docelowym JSON Schema `danaco-index`
  (zależność: **TBD-06 ← TBD-01**; pole streszczeń to wyraźna zależność).
- **Wymagane przez delegaturę delta** — KROK 0 shallow-scan (filtr R6, trójstan
  FALSE/UNCERTAIN/TRUE).

## Decyzje do podjęcia

1. **Forma realizacji:** odrębne narzędzie MCP `danaco-streszczenia`, czy moduł
   wewnątrz `danaco-agent-akta` wołający istniejące narzędzia ekstrakcji + zapis indeksu.
2. **Granularność cytatów:** limit liczby / długości fragmentu per dokument.
3. **Polityka aktualizacji w delcie:** KORYGUJ vs. UZUPEŁNIJ rekordu indeksu przy
   ponownym streszczeniu dokumentu już ujętego.

## Powiązania

- **Zależy od:** kontraktu pola streszczeń w `danaco-index` (sekcja indeksu).
- **Blokuje:** zamknięcie **TBD-06** (formalne JSON Schema `danaco-index` zawiera
  pole streszczeń), pełne wdrożenie KROKU 0 delty akta.
- **Współpracuje z:** `danaco-tool-pdf-tekst` / `danaco-tool-ocr-pdf` (wejście
  tekstowe), `danaco-tool-sprawa-zapisz` (zapis indeksu).

## Warunek zamknięcia TBD

Narzędzie zaimplementowane + moduł akta M2 przetestowany z żywymi aktami (PDF-y
realnej sprawy); streszczenia zapisane w `danaco-index` i odczytane przez KROK 0
delty (shallow-scan działa, R6 orzeka FALSE tam, gdzie powinien).

## Status

- [ ] Do decyzji przed produkcją (tryb zastępczy aktywny + adnotacja TBD-01)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
