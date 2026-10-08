---
name: most-hub-prompt-11-kalendarz-ogolny
description: >-
  Recepta presetu HUB `kalendarz` (częściowo: sync portfela to
  rozszerzenie): kalendarz całego portfela — agregacja terminów ze
  wszystkich spraw, posortowana wg pilności, z konkretnymi datami i liczbą
  dni pozostałych. Zlecenie portfelowe (case_folder/sygnatura = "*").
  Opisuje sekwencję terminy_portfel, format wyniku z wyróżnieniem alertów do
  7 dni i terminów po dacie oraz lukę: brak celu portfelowego w vault
  (sync-back działa per sprawa).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# 11 · Kalendarz ogólny → preset `kalendarz`

**Przycisk:** „Kalendarz ogólny" · **Preset:** `kalendarz` · **Tryb:** RO · **Kierunek:** HUB → Claude → HUB · **Status:** częściowo (sync portfela = rozszerzenie)

## Cel
Zbudować **kalendarz całego portfela** — agregację terminów ze wszystkich spraw, posortowaną wg pilności, z konkretnymi datami i liczbą dni pozostałych. Autonomiczne pilnowanie czasu na poziomie kancelarii; prezentacja po stronie HUB.

## Wyzwalacz i zlecenie
```json
{ "id": "2026-06-16T0800_portfel_kalendarz", "case_folder": "*",
  "sygnatura": "*", "preset": "kalendarz",
  "parametry": { "dzis": "" }, "status": "NOWE" }
```
Zlecenie portfelowe — `case_folder`/`sygnatura` mogą być `*` (dotyczy wszystkich spraw z `sprawy/`).

## Sekwencja narzędzi
`terminy_portfel`

## Prompt inicjujący (recepta wykonania)
> Zbuduj kalendarz ogólny portfela. To odczyt — nie modyfikujesz spraw.
>
> 1. `terminy_portfel(dzis?)` — przeskanuj wszystkie sprawy z katalogu `sprawy/`, zagreguj węzły czasu i alerty posortowane wg pilności.
> 2. Zwróć gotowy do renderu JSON: pozycje `{sygnatura, case_folder, czynnosc, data_uplywu, dni_pozostale, poziom_alertu}`, posortowane rosnąco po `data_uplywu`.
> 3. Wyróżnij alerty ≤7 dni i terminy po dacie. Podawaj konkretne daty i liczby dni, nie deklaracje.

## Wynik (outbox)
```json
{ "status": "OK", "etap": "kalendarz",
  "artefakty": [{"typ":"kalendarz_portfel","pozycje": [
     {"sygnatura":"II Kp 100/26","czynnosc":"posiedzenie","data_uplywu":"2026-06-17","dni_pozostale":1,"poziom_alertu":"PILNE"}]}],
  "log": ["portfel: N spraw, M terminow", "1 alert PILNY (<=3 dni)"] }
```

## Auto-load do HUB
**Dziś** HUB renderuje kalendarz wprost z `outbox` (odczyt na żądanie). Cykliczne zlecenie `kalendarz` (np. co rano) utrzymuje widok aktualny.

## Punkty kontrolne
Brak.

## Luki / rozszerzenia
Brak celu portfelowego w `vault` (sync‑back działa per sprawa, nie globalnie). Rozszerzenie silnika: `vault.kalendarz[]` + `kalendarz_sync` (lub `hub_sync_vault` poziomu portfela), by kalendarz był trwałym widokiem w `vault`, nie tylko odczytem outboxa.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
