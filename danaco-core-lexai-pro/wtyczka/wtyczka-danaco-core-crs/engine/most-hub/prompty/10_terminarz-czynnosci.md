---
name: most-hub-prompt-10-terminarz-czynnosci
description: >-
  Recepta presetu HUB `terminarz`: terminarz czynności procesowych jednej
  sprawy — wydobycie z akt zdarzeń rodzących bieg terminu, rejestracja jako
  węzły czasu, przeliczenie z alertami (progi 30/14/7/3/1 dnia). Termin się
  oblicza, nie szacuje — każdy z podstawą prawną z akt. Opisuje zlecenie
  (nadpisanie daty dziś do symulacji), sekwencję tools_pdf_tekst ->
  terminy_zarejestruj -> terminy_skanuj oraz powiązanie z presetami pismo,
  analiza, analiza_pelna i aktualizacja.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# 10 · Terminarz czynności procesowych → preset `terminarz`

**Przycisk:** „Terminarz czynności" · **Preset:** `terminarz` · **Tryb:** RW · **Kierunek:** HUB → Claude → HUB

## Cel
Prowadzić **terminarz czynności procesowych jednej sprawy**: wydobyć z akt zdarzenia rodzące bieg terminu (doręczenia, postanowienia, terminy posiedzeń), zarejestrować je jako węzły czasu i przeliczyć z alertami. Magistrala terminów liczy konkretne daty — „termin się oblicza, nie szacuje".

## Wyzwalacz i zlecenie
```json
{ "id": "2026-06-16T1000_IIKp20426_term", "case_folder": "II_Kp_204-26",
  "sygnatura": "II Kp 100/26", "preset": "terminarz",
  "parametry": { "dzis": "" }, "status": "NOWE" }
```
`dzis` (opcjonalnie): nadpisanie daty bieżącej (ISO) do symulacji.

## Sekwencja narzędzi
`tools_pdf_tekst` → `terminy_zarejestruj` → `terminy_skanuj`

## Prompt inicjujący (recepta wykonania)
> Zbuduj i przelicz terminarz czynności sprawy **{sygnatura}** (`{case_folder}`). Daty wyłącznie z akt; każdy termin z podstawą prawną.
>
> 1. Odczytaj z akt zdarzenia rodzące terminy: `tools_pdf_tekst` na postanowieniach/zawiadomieniach/doręczeniach — ustal datę zdarzenia i rodzaj czynności.
> 2. Dla każdego: `terminy_zarejestruj(termin={nazwa, profil, rezim, data_zdarzenia, termin_dni, podstawa})` — np. zażalenie: 7 dni, art. 460 KPK, od doręczenia postanowienia. Termin o znanej dacie upływu rejestruj z `data_uplywu`.
> 3. `terminy_skanuj` — posortowane węzły czasu z alertami (progi 30/14/7/3/1 dnia) i najbliższym terminem.
> 4. Zwróć terminarz; oznacz każdy alert ≤3 dni jako pilny. Czynności bez podstawy w aktach pomiń — nie dopisuj domyślnych.

## Wynik (outbox)
```json
{ "status": "OK", "etap": "terminy",
  "artefakty": [{"typ":"terminarz","sciezka":".danaco-index:terminy"}],
  "log": ["zarejestrowano 2 wezly czasu", "posiedzenie 17.06.2026 — alert 1 dzien (PILNE)"] }
```

## Auto-load do HUB
`hub_sync_vault` → `vault.cases[]`: `termin`, `termin_label` (najbliższy) + sekcja `terminy`. Kafel sprawy pokazuje „za N dni" i etykietę czynności (jak na ekranie: „za 3 dni — posiedzenie 13:30 sala 56").

## Punkty kontrolne
Brak.

## Powiązanie
Krok `terminy_skanuj` jest też obowiązkowym elementem presetów `pismo`, `analiza`, `analiza_pelna`, `aktualizacja` — terminarz jest zawsze aktualny po każdym z nich.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
