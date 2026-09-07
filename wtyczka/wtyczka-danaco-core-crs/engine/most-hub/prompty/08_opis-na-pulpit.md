---
name: most-hub-prompt-08-opis-na-pulpit
description: >-
  Recepta presetu HUB `opis_pulpit` (częściowo: magazyn pełnego opisu to rozszerzenie): opis sprawy na pulpit w 4-6 zdaniach — strony i role, przedmiot, etap procesowy, stawka, najbliższa czynność i termin. Nie analiza prawna, tylko orientacja. Opisuje zlecenie, sekwencję tools_pdf_tekst -> sprawa_odczytaj_sekcje -> hub_metadane_zapisz(opis_naglowka) i lukę: brak dedykowanego magazynu pełnego opisu w vault.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# 08 · Opis na pulpit → preset `opis_pulpit`

**Przycisk:** „Opis na pulpit" · **Preset:** `opis_pulpit` · **Tryb:** RW · **Kierunek:** HUB → Claude → HUB · **Status:** częściowo (magazyn = rozszerzenie)

## Cel
Wytworzyć zwięzły, czytelny **opis sprawy na pulpit** — narracja kontekstowa dla operatora: kto i przeciw komu, o co toczy się sprawa, na jakim jest etapie, co jest stawką i jaka jest najbliższa czynność. Nie analiza prawna — orientacja w sprawie w kilku zdaniach.

## Wyzwalacz i zlecenie
```json
{ "id": "2026-06-16T0940_IIKp20426_opis", "case_folder": "II_Kp_204-26",
  "sygnatura": "II Kp 204/26", "preset": "opis_pulpit",
  "parametry": { "dlugosc": "pelny" }, "status": "NOWE" }
```

## Sekwencja narzędzi
`tools_pdf_tekst` → `sprawa_odczytaj_sekcje` → `hub_metadane_zapisz(opis_naglowka)` *(+ sekcja `opis_pulpit` po rozszerzeniu)*

## Prompt inicjujący (recepta wykonania)
> Napisz opis na pulpit sprawy **{sygnatura}** (`{case_folder}`). Tylko fakty z akt i z sekcji sprawy; bez spekulacji.
>
> 1. Pobierz kontekst: `sprawa_odczytaj_sekcje` (jeśli sprawa ma już sekcje) oraz, w razie potrzeby, `tools_pdf_tekst` na kluczowych dokumentach.
> 2. Złóż opis w 4–6 zdaniach: strony i role → przedmiot → etap procesowy → stawka → najbliższa czynność i termin. Język rzeczowy, publikacyjny, bez żargonu.
> 3. Zapisz wersję krótką do banera: `hub_metadane_zapisz(case_folder, metadane={opis_naglowka: "<1 zdanie>"})`.
> 4. Wersję pełną zwróć w `outbox.artefakty[opis_pulpit]`; HUB renderuje ją na pulpicie (do czasu dedykowanego pola — patrz „Luki").

## Wynik (outbox)
```json
{ "status": "OK", "etap": "opis_pulpit",
  "artefakty": [{"typ":"opis_pulpit","tekst":"Prowadzimy sprawę pokrzywdzonego Dariusza Naharnowicza przeciwko Patrycji Micie. Przedmiotem jest zażalenie na postanowienie Prokuratury Rejonowej w Cieszynie o odmowie wszczęcia śledztwa. Sprawę rozpozna Sąd Rejonowy w Cieszynie, Wydział II Karny, na posiedzeniu 17.06.2026 (godz. 13:30, sala 56). Celem jest uchylenie postanowienia i nakazanie wszczęcia śledztwa."}],
  "log": ["opis_naglowka zapisany", "opis pelny w artefaktach"] }
```

## Auto-load do HUB
Krótki opis → `vault.cases[].opis_naglowka` (baner). Pełny → `outbox.artefakty` → pulpit sprawy.

## Punkty kontrolne
Brak.

## Luki / rozszerzenia
Brak dedykowanego magazynu pełnego opisu. Rozszerzenie silnika: sekcja `opis_pulpit` w `.danaco-index` + pole `opis_pulpit` w `hub_sync_vault`, wtedy pełny opis ładuje się trwale do `vault` zamiast jechać tylko outboxem.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
