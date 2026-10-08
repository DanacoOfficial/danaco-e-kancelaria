---
name: most-hub-prompt-03-karta-kontrolna
description: >-
  Recepta presetu HUB `karta_sprawy` (alias historyczny `karta`):
  wytworzenie jednostronicowej karty kontrolnej sprawy — reżim i rola,
  terminy i alerty, stan bramek 0-9, kompletność sekcji, otwarte luki
  dowodowe, najbliższe czynności. Szybki status dla prowadzącego, bez pełnej
  analizy: diagnoza stanu wskazująca zwięźle braki (sekcje poza kontraktem,
  bramki DO_POPRAWY, terminy do 7 dni). Opisuje zlecenie i sekwencję
  sprawa_projekcja -> studio_artefakt(karta_kontrolna).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# 03 · Karta kontrolna → preset `karta_sprawy`

**Przycisk:** „Karta kontrolna" · **Preset:** `karta_sprawy` (alias historyczny `karta` — nadal działa, `PRESET_ALIASY` w `danaco_most/skrzynka.py`) · **Tryb:** RW · **Kierunek:** HUB → Claude → HUB

## Cel
Wytworzyć kartę kontrolną sprawy — jednostronicowy przegląd: reżim i rola, terminy i alerty, stan bramek 0–9, kompletność sekcji, otwarte luki dowodowe, najbliższe czynności. Szybki status dla prowadzącego.

## Wyzwalacz i zlecenie
```json
{ "id": "2026-06-16T1016_IIKp20426_karta", "case_folder": "II_Kp_204-26",
  "sygnatura": "II Kp 100/26", "preset": "karta_sprawy", "parametry": {}, "status": "NOWE" }
```

## Sekwencja narzędzi
`sprawa_projekcja` → `studio_artefakt(karta_kontrolna)`

## Prompt inicjujący (recepta wykonania)
> Wytwórz kartę kontrolną sprawy **{sygnatura}** (`{case_folder}`) z bieżącego stanu.
>
> 1. `sprawa_projekcja(katalog_sprawy, sygnatura)` — stan sekcji, bramek, terminów, eksportów.
> 2. `studio_artefakt(dokument="karta_kontrolna", katalog_sprawy, sygnatura, ctx=projekcja)` — PDF do `danaco-canvas/`, wersja + hash w `.danaco-index`.
> 3. Karta ma być diagnozą stanu, nie analizą — wskaż braki (sekcje niespełniające kontraktu, bramki DO_POPRAWY, terminy <=7 dni) zwięźle i konkretnie.

## Wynik (outbox)
```json
{ "status": "OK", "artefakty": [{"typ":"karta_kontrolna","sciezka":"sprawy/II_Kp_204-26/danaco-canvas/karta.pdf"}],
  "log": ["bramki: 0-6 OK, 7 DO_POPRAWY", "termin: posiedzenie za 1 dzien"] }
```

## Auto-load do HUB
`hub_sync_vault` → `vault.cases[]`: `audyt_gate`, `bramy`, `artefakty`. HUB pokazuje status bramek i odnośnik karty.

## Punkty kontrolne
Brak.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
