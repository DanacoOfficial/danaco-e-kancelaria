---
name: most-hub-prompt-04-analiza-prawna
description: >-
  Recepta presetu HUB `analiza`: dokument „Danaco Core — Analiza prawna" —
  streszczenie, podstawy z LEX, subsumpcja, dekonstrukcja narracji
  przeciwnika, argumentacja nieoczywista, kontra, wnioski i rekomendacja.
  Lżejsza od pełnej analizy, z opcją pojedynczego etapu (parametry.klaster).
  Opisuje zlecenie, sekwencję orchestrator_petla/orchestrator_etap ->
  terminy_skanuj -> studio_analiza_prawna. Cytaty przechodzą kontrolę
  wierności lex_wiernosc_cytatu (bramka 8).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# 04 · Analiza prawna → preset `analiza`

**Przycisk:** „Analiza prawna" · **Preset:** `analiza` · **Tryb:** RW · **Kierunek:** HUB → Claude → HUB

## Cel
Wytworzyć dokument „Danaco Core — Analiza prawna": streszczenie, podstawy z LEX, subsumpcja, dekonstrukcja narracji przeciwnika, argumentacja nieoczywista, kontra, wnioski i rekomendacja. Lżejsza od „Pełnej analizy" — bez pełnego kompletu artefaktów, z opcją pojedynczego etapu.

## Wyzwalacz i zlecenie
```json
{ "id": "2026-06-16T1020_IIKp20426_analiza", "case_folder": "II_Kp_204-26",
  "sygnatura": "II Kp 204/26", "preset": "analiza",
  "parametry": { "klaster": "" }, "status": "NOWE" }
```
`parametry.klaster` (opcjonalnie): uruchom JEDEN etap zamiast pełnej pętli (np. `DanacoLex`, `DanacoDiagnostic`, `DanacoSubsumpcja`, `DanacoContra`).

## Sekwencja narzędzi
`orchestrator_petla` (lub `orchestrator_etap` przy `klaster`) → `terminy_skanuj` → `studio_analiza_prawna`

## Prompt inicjujący (recepta wykonania)
> Sporządź analizę prawną sprawy **{sygnatura}** (`{case_folder}`). Narzędzia `danaco-core`; podstawy wyłącznie z LEX z prowenancją; styl ekspercki Danaco (most argumentacyjny teza→norma→autorytet→skutek, pełny pinpoint cytatu, bez hedgingu).
>
> 1. Jeśli `parametry.klaster` jest pusty — `orchestrator_petla` po sekwencji analitycznej; jeśli podany — `orchestrator_etap(klaster)` i oceń jakość po każdym komponencie.
> 2. `terminy_skanuj` — przelicz terminy (krok obowiązkowy każdego pipeline'u).
> 3. `studio_analiza_prawna(...)` — zbierz {streszczenie, lex, subsumpcja, dekonstrukcja, kreatywna, contra, wnioski, rekomendacja} w brandowany PDF do `danaco-canvas/`.
> 4. Każdą tezę oprzyj na przepisie + orzeczeniu/linii. Cytaty przejdź przez `lex_wiernosc_cytatu` (Gate 8); „naciągany" usuń.

## Wynik (outbox)
```json
{ "status": "OK", "etap": "DanacoStudio",
  "artefakty": [{"typ":"analiza_prawna","sciezka":"sprawy/II_Kp_204-26/danaco-canvas/analiza.pdf"}],
  "log": ["petla: 6 etapow DALEJ", "cytaty: 5 WIERNY, 0 naciaganych"] }
```

## Auto-load do HUB
`hub_sync_vault` → `vault.cases[]`: `etap`, `audyt_gate`, `artefakty`.

## Punkty kontrolne
Brak domyślnie (pełna pętla może podnieść `WIODACA_LINIA`/`WERDYKT_SEDZIEGO`, gdy uruchomiona jako tok strategiczny).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
