---
name: most-hub-prompt-06-pismo-procesowe
description: >-
  Recepta presetu HUB `pismo`: kompilacja pisma procesowego we wzorcu A-I z twardym checkpointem briefu (11 elementów, moduł M1 redakcji) przed dalszą redakcją i audytem bramek na wyjściu. Opisuje zlecenie z profil_pisma i punkt_kontrolny, przepływ: agent buduje brief -> CZEKA_NA_OPERATORA -> preset akcept_brief (hub_brief_akceptuj) -> studio_draft z pełną treścią -> gate_audyt (fail-closed, komplet 0-8).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# 06 · Pismo procesowe → preset `pismo`

**Przycisk:** „Pismo procesowe" · **Preset:** `pismo` · **Tryb:** RW · **Kierunek:** HUB → Claude → HUB

## Cel
Skompilować pismo procesowe we wzorcu A–I (komparycja, petitum, uzasadnienie, bibliografia) z wymuszeniem struktury i jakości, z **twardym checkpointem briefu** przed redakcją oraz audytem bramek na wyjściu. Dla sprawy z ekranu: zażalenie na postanowienie o odmowie wszczęcia śledztwa → `profil_pisma = zazalenie`.

## Wyzwalacz i zlecenie
```json
{ "id": "2026-06-16T1030_IIKp20426_pismo", "case_folder": "II_Kp_204-26",
  "sygnatura": "II Kp 204/26", "preset": "pismo",
  "parametry": { "profil_pisma": "zazalenie", "punkt_kontrolny": true }, "status": "NOWE" }
```
`profil_pisma` ∈ {pozew, apelacja, **zazalenie**, skarga_kasacyjna, skarga_wsa, odpowiedz_na_pozew, sprzeciw, wniosek, odwolanie, subsydiarny_akt_oskarzenia, oswiadczenie}. `punkt_kontrolny` (domyślnie `true` dla presetu `pismo`): flaga zlecenia — nie parametr żadnego narzędzia — czytana przez agenta/`hub_plan()`, rozstrzyga, czy agent zatrzymuje się po zbudowaniu briefu.

## Sekwencja narzędzi
`terminy_skanuj` → *(moduł M1 redakcji: budowa i checkpoint briefu)* → `studio_draft` (z pełną treścią, po akceptacji) → `gate_audyt`

## Prompt inicjujący (recepta wykonania)
> Skompiluj pismo profilu **{profil_pisma}** w sprawie **{sygnatura}** (`{case_folder}`). Narzędzia `danaco-core`; styl ekspercki Danaco; podstawy z LEX z prowenancją.
>
> 1. `terminy_skanuj` — sprawdź dopuszczalność i termin pisma (krok obowiązkowy). Po terminie → `CZEKA_NA_OPERATORA` z alertem.
> 2. Zbuduj **brief** (moduł M1 redakcji, 11 elementów — strona, adresat, sygnatura, przedmiot, linia wiodąca, dowód, termin, reżim, ograniczenia, fakultatywne, cel strategiczny) z materiału vault: `sprawa_projekcja(...)` / `sprawa_odczytaj_sekcje(...)` do odczytu, `sprawa_zapisz_sekcje(sekcja="brief", dane={...})` do zapisu — to WPISUJE brief do `.danaco-index`, skąd maszyna stanów (`DanacoMost`) automatycznie ustawia go na `DO_AKCEPTACJI`.
> 3. **ZATRZYMAJ tok**, jeśli zlecenie niesie `punkt_kontrolny=true` (domyślne dla `pismo`): wynik `status: CZEKA_NA_OPERATORA`; sync ustawi w inbox `OCZEKUJE_AKCEPTACJI_BRIEFU`. Pismo NIE powstaje przed akceptacją operatora — `studio_draft` w ogóle nie jest jeszcze wołane.
> 4. Akceptacja przychodzi jako **osobne zlecenie** `akcept_brief` (patrz `presety_hub.json`): `hub_brief_akceptuj(katalog_sprawy, sygnatura)` — `DO_AKCEPTACJI → ZAAKCEPTOWANY` (odmowy: `BRAK_BRIEFU`, `BRIEF_NIEAKTUALNY` — gdy podstawa briefu zmieniła się po jego powstaniu, wymaga regeneracji presetem `pismo`).
> 5. Po akceptacji dokończ redakcję z pełną, zwalidowaną treścią: `studio_draft(katalog_sprawy, sygnatura, profil_pisma, komparycja, petitum, uzasadnienie, zalaczniki?, generuj_docx=true)` — komparycja/petitum/uzasadnienie budujesz z zaakceptowanego briefu (≥3 sekcje uzasadnienia, ≥100 znaków, brak placeholderów, bibliografia obowiązkowa: przepis + orzeczenie/linia).
> 6. `gate_audyt` (fail‑closed) — DOPUSZCZONE wymaga kompletu 0–8. ZABLOKOWANE/DO_POPRAWY → zwróć braki, nie eksportuj.
> 7. Pismo to projekt do akceptacji prawnika; podpis i złożenie pozostają czynnością człowieka.

## Wynik (outbox)
Po briefie (checkpoint):
```json
{ "status": "CZEKA_NA_OPERATORA", "etap": "DanacoStudio",
  "werdykt": "Zatwierdź brief przed redakcją pisma", "artefakty": [{"typ":"brief","sciezka":".danaco-index:brief"}] }
```
Po `akcept_brief` + audycie:
```json
{ "status": "OK", "etap": "DanacoGate", "werdykt": "DOPUSZCZONE",
  "artefakty": [{"typ":"pismo","sciezka":"sprawy/II_Kp_204-26/danaco-canvas/zazalenie.pdf"}],
  "log": ["terminy: zazalenie 7 dni / art. 460 KPK", "gate: 0-8 DOPUSZCZONE"] }
```

## Auto-load do HUB
`hub_sync_vault` → `vault.cases[]`: `etap`, `audyt_gate`, `bramy`, `artefakty`, `brief→inbox`. HUB pokazuje brief do akceptacji, a po audycie — odnośnik pisma.

## Punkty kontrolne
`BRIEF` (twardy STOP). Wznowienie = zlecenie `akcept_brief` (patrz `presety_hub.json`). Brief „NIEAKTUALNY" (zmiana podstawy po jego powstaniu) → regeneracja presetem `pismo`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
