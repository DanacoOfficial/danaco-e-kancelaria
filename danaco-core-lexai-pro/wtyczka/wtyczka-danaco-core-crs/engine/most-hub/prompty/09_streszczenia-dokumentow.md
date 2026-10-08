---
name: most-hub-prompt-09-streszczenia-dokumentow
description: >-
  Recepta presetu HUB `streszczenia` (częściowo: sync do vault to
  rozszerzenie): streszczenie każdego dokumentu akt — nazwa, typ, data,
  strony, sygnatura wewnętrzna, zwięzłe streszczenie i znaczenie dowodowe.
  Materiał do szybkiej orientacji w teczce. Opisuje zlecenie (zakres
  wszystkie/nowe), sekwencję tools_pdf_analiza ->
  tools_pdf_tekst/tools_ocr_pdf -> tools_hash -> sprawa_zapisz_sekcje.
  Zakres nowe pomija dokumenty już opisane (idempotencja po hashu).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# 09 · Streszczenia dokumentów → preset `streszczenia`

**Przycisk:** „Streszczenia dokumentów" · **Preset:** `streszczenia` · **Tryb:** RW · **Kierunek:** HUB → Claude → HUB · **Status:** częściowo (sync = rozszerzenie)

## Cel
Wytworzyć **streszczenie każdego dokumentu akt** — uporządkowaną listę: nazwa, typ, data, strony, sygnatura wewnętrzna, zwięzłe streszczenie i znaczenie dowodowe. Materiał do szybkiej orientacji w teczce i do dalszej diagnostyki.

## Wyzwalacz i zlecenie
```json
{ "id": "2026-06-16T0950_IIKp20426_stresz", "case_folder": "II_Kp_204-26",
  "sygnatura": "II Kp 100/26", "preset": "streszczenia",
  "parametry": { "zakres": "wszystkie" }, "status": "NOWE" }
```
`zakres`: `wszystkie` (cała teczka) | `nowe` (tylko dokumenty bez streszczenia).

## Sekwencja narzędzi
`tools_pdf_analiza` → `tools_pdf_tekst` / `tools_ocr_pdf` → `tools_hash` → `sprawa_zapisz_sekcje(streszczenia_dokumentow)`

## Prompt inicjujący (recepta wykonania)
> Streść dokumenty akt sprawy **{sygnatura}** (`{case_folder}`). Streszczenie ma być wierne treści — bez dopowiadania faktów spoza dokumentu.
>
> 1. Dla każdego pliku w `sprawy/{case_folder}/`: `tools_pdf_analiza` (typ, liczba stron, natywny/skan), następnie `tools_pdf_tekst` lub `tools_ocr_pdf`.
> 2. `tools_hash` na każdym pliku — odcisk prowenancji do listy.
> 3. Dla każdego dokumentu zbuduj rekord: `{nazwa, typ, data, strony, hash, streszczenie (3–6 zdań), znaczenie_dowodowe}`.
> 4. Zapisz całość: `sprawa_zapisz_sekcje(sekcja="streszczenia_dokumentow", dane=[...])`.
> 5. `zakres=nowe` — pomiń dokumenty już mające rekord (po `hash`); idempotencja.

## Wynik (outbox)
```json
{ "status": "OK", "etap": "streszczenia",
  "artefakty": [{"typ":"streszczenia_dokumentow","liczba":7,"sciezka":".danaco-index:streszczenia_dokumentow"}],
  "log": ["7 dok.: 5 natywnych, 2 OCR", "sekcja streszczenia_dokumentow zapisana"] }
```

## Auto-load do HUB
Sekcja zapisana w `.danaco-index`. **Dziś** HUB czyta ją przez `sprawa_odczytaj_sekcje`/`sprawa_projekcja`. Po rozszerzeniu — lista trafi do `vault` przez sync‑back.

## Punkty kontrolne
Brak.

## Luki / rozszerzenia
`hub_sync_vault` nie odbija jeszcze listy streszczeń do `vault`. Rozszerzenie silnika: pole `streszczenia_dokumentow[]` w sync‑back (liczba + skrót), by kafel sprawy pokazywał stan streszczeń bez dodatkowego odczytu sekcji.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
