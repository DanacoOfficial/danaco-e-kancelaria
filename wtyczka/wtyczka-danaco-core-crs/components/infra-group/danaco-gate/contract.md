---
name: danaco-gate-contract
description: >-
  Kontrakt wywołania komponentu danaco-gate — warstwa audytu wbudowana w cały pipeline
  (case→akta→ratio→strategia⇄sad→redakcja): dziesięć niezależnych bramek (0–9), z których
  każda zamienia miękką ocenę pisma na twarde, audytowalne kryterium wierności prowenancji,
  terminu i argumentacji. Nie tworzy treści — ocenia gotowy wynik; bez agenta merytorycznego.
  Orchestrator wywołuje finał 0–9 po M5 redakcji, agent wywołuje audyt na poziomie modułu
  (podzbiór bramek).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — danaco-gate

## 1. Rola w pipeline

System kontroli jakości 0–9 wbudowany w cały pipeline (`case→akta→ratio→strategia⇄sad→redakcja`).
Nie tworzy treści — ocenia gotowy wynik. Dziesięć bramek: 0 reżim/dopuszczalność, 1 terminy/koszty,
2 pokrycie+pinpoint, 3 prowenancja LEX, 4 formalia/brief, 5 zarzuty, 6 warstwa językowa (most arg.),
7 spójność grafu, 8 wierność cytatu, 9 synteza/werdykt.

**UPRAWNIENIE:** orchestrator wywołuje **finał Gate 0–9** (po M5 redakcji — pełny re-audyt);
agent wywołuje `gate-audyt` **per-modułowo** (podzbiór). Nie uruchamiaj wprost w sprawie.

## 2. Warunek aktywacji (bieg bazowy / delta)

**WARUNKOWY.** Wywoływany z modułu agenta (podzbiór) lub z orchestratora (finał). Identyczny
mechanizm w biegu bazowym i delcie — w delcie finał re-audytuje pismo po pełnym re-runie sekwencji.

| Wywołanie | Kto | Bramki |
|---|---|---|
| podzbiór per moduł | agent etapowy | właściwy zestaw etapu (patrz mapa) |
| finał 0–9 | wyłącznie orchestrator | pełne 0–9 po M5 redakcji |
| R-ARMATA-SALWA | orchestrator | 3 + 8 przed PETL |

## 3. Kontrakt I/O

**Wejście:** artefakt modułu (podzbiór) lub gotowe pismo + vault + brief (finał);
`ktore=[N,...]`, `katalog_sprawy`, `sygnatura`.

**Narzędzie MCP:** `danaco-tool-gate-audyt(katalog_sprawy, sygnatura, ktore=[N,...])` →
per bramka PASS/FAIL/POMINIĘTA + uzasadnienie. Koperta: `{ok, dane|blad{...}, wersja, ostrzezenia?}`.

**Wyjście:** raport audytu (per bramka) → `danaco-index` + `danaco-log`; (finał) werdykt
zbiorczy rozstrzygający kanały eksportu.

## 4. Bramki per-modułowe (mapa stosowania)

| Etap | Bramki podzbioru | Przy FAIL krytycznym |
|---|---|---|
| case | 0 · 1 · 7 | STOP etapu / eksportu / retry |
| akta | 1 · 2 · 7 | STOP eksportu / retry |
| ratio | 0 · 2 · 3 · 7 · 8 | STOP etapu (0 temporalna) / STOP eksportu (2) / BLOKADA PDF (3) / retry |
| strategia | 7 · 9 | retry |
| sad | 7 · 9 (per iteracja PETL) | retry |
| redakcja | 1 · 2 · 4 · 5 · 6 · 8 → **FINAŁ 0–9** | wg wagi |

Wagi: KRYTYCZNA (retry ×3 → takeover → STAN 2) · BLOKUJĄCA (brak retry, blokada PDF) ·
Wysoka (retry ×3 → takeover) · Średnia/BLOKUJĄCA (ocena orchestratora).

## 5. Zależności

- `danaco-orchestrator` — wywołuje finał, rozstrzyga kanały eksportu, eskaluje wagi w takeover.
- agenci `danaco-agent-[etap]` — wywołują podzbiory per moduł.
- `danaco-lex` / prowenancja — bramki 3 i 8 (cytat = wywołanie bazy 1:1).
- `danaco-rejestr` — bramka 7 (spójność grafu, `sprawa-graf-waliduj`).
- `danaco-styl` — bramka 6 (most argumentacyjny: WSKAZUJE NORMĘ + POPIERA AUTORYTETEM).

## 6. Błędy i reguły brzegowe

- **POMINIĘTA ≠ PASS:** bramka bez danych → POMINIĘTA + obowiązkowa adnotacja przyczyny.
  Traktowanie POMINIĘTA jako PASS = zakaz bezwzględny.
- **Bramka 3 BLOKUJĄCA — brak retry:** eksport PDF mimo FAIL na bramce 3 lub na KRYTYCZNEJ
  bez wyczerpania retry/takeover = zakaz.
- **GS-5 (takeover):** bramki 3 i 8 stają się KRYTYCZNE STOP-bez-retry.
- **Finał wyłącznie orchestrator, wyłącznie po M5 redakcji.**
- **DO POPRAWY:** wskazanie KONKRETNEGO etapu + korekt; nigdy „popraw ogólnie".
- **ZABLOKOWANE:** STOP, brak PDF, paczka vault/index/log z `error_log`, wpis `danaco-log(ZABLOKOWANE, przyczyna)`.

## 7. Wyjście kontraktu (proof)

Artefakt: **raport audytu** (per bramka: status + uzasadnienie). W finale: werdykt zbiorczy
DOPUSZCZONE / DO POPRAWY / ZABLOKOWANE rozstrzygający kanały (KANAŁ 1 PDF / KANAŁ 2 vault).
Wynik trafia do `danaco-index` i `danaco-log`.

## Plik spec
Pełny opis: [`SKILL.md`](SKILL.md). Definicja progów/algorytmu: [`../../../orchestrator/gate-system.md`](../../../orchestrator/gate-system.md). Tool-doc: [`../../../tools/orchestrator/danaco-tool-gate-audyt.md`](../../../tools/orchestrator/danaco-tool-gate-audyt.md). Registry: [`../../../meta/mapa-pokrycia-37.md`](../../../meta/mapa-pokrycia-37.md).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
