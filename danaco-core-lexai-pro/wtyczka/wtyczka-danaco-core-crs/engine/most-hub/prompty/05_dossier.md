---
name: most-hub-prompt-05-dossier
description: >-
  Recepta presetu HUB `dossier`: dossier „na salę" — memorandum robocze
  prowadzącego z mowy końcowej (rama, stan faktyczny, subsumpcja, rozprawa z
  przeciwnikiem, petitum), planu przesłuchań, banku ripost na linię
  przeciwnika, mapy dowodów i listy przepisów pod ręką. Opisuje zlecenie,
  sekwencję sprawa_projekcja -> studio_memorandum_rozprawa ->
  studio_artefakt(memorandum). Każda riposta ma oparcie w przepisie lub
  orzeczeniu; PDF trafia do danaco-canvas/.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# 05 · Dossier → preset `dossier`

**Przycisk:** „Dossier" · **Preset:** `dossier` · **Tryb:** RW · **Kierunek:** HUB → Claude → HUB

## Cel
Wytworzyć dossier „na salę" — memorandum robocze prowadzącego: mowa końcowa (rama, stan faktyczny, subsumpcja, rozprawa z przeciwnikiem, petitum), plan przesłuchań, bank ripost na linię przeciwnika, mapa dowodów oraz lista przepisów pod ręką do szybkiego `lex_pakiet`.

## Wyzwalacz i zlecenie
```json
{ "id": "2026-06-16T1024_IIKp20426_dossier", "case_folder": "II_Kp_204-26",
  "sygnatura": "II Kp 204/26", "preset": "dossier",
  "parametry": { "linia_przeciwnika": [] }, "status": "NOWE" }
```

## Sekwencja narzędzi
`sprawa_projekcja` → `studio_memorandum_rozprawa` → `studio_artefakt(memorandum)`

## Prompt inicjujący (recepta wykonania)
> Złóż dossier rozprawowe sprawy **{sygnatura}** (`{case_folder}`) z bieżącego stanu.
>
> 1. `sprawa_projekcja(...)` — pobierz graf, wiodącą linię, dowody i przepisy sprawy.
> 2. `studio_memorandum_rozprawa(...)` — scal mowę końcową, plan przesłuchań, bank ripost na `linia_przeciwnika` (z parametrów lub z sekcji `contra`), mapę dowodów i listę przepisów do `lex_pakiet`.
> 3. `studio_artefakt(dokument="memorandum", ...)` — brandowany PDF do `danaco-canvas/`, wersja + hash.
> 4. To materiał roboczy prowadzącego — konkret i operacyjność ważniejsze niż ozdobność; każda riposta ma oparcie (przepis/orzeczenie).

## Wynik (outbox)
```json
{ "status": "OK", "artefakty": [{"typ":"memorandum","sciezka":"sprawy/II_Kp_204-26/danaco-canvas/dossier.pdf"}],
  "log": ["memorandum: 4 ripost, 6 przepisow pod reke"] }
```

## Auto-load do HUB
`hub_sync_vault` → `vault.cases[].artefakty`. HUB pokazuje odnośnik dossier.

## Punkty kontrolne
Brak.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
