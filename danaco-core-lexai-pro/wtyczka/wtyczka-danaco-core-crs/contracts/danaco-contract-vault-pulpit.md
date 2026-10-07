---
name: danaco-contract-vault-pulpit
description: >-
  Kontrakt sekcji vault zasilających pulpit sprawy (HUB): siedem sekcji
  obowiązkowych (stan_sprawy, terminy, dowody, ryzyka, scoring,
  synteza_strategiczna, kalendarium) i jedna warunkowa (sprawy_powiazane,
  tylko gdy istnieją), ich schemat JSON, tryb aktualizacji (OVERWRITE vs.
  APPEND+DEDUP) oraz zasadę, że orchestrator jest jedynym autorem tych sekcji.
  Pola narastające deduplikują po kluczu (id / dowod / data+zdarzenie); nigdy
  nie czyszczą historii wpisów.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt vault → Pulpit sprawy

Orchestrator MUSI zapisać następujące sekcje vault, by pulpit HUB pokazał żywe dane.
Każda sekcja = wywołanie `sprawa_zapisz_sekcje(case_folder, sekcja, dane)`.

## SEKCJE WYMAGANE (kolejność = priorytet)

### stan_sprawy (AKTUALIZOWANE — OVERWRITE)
```json
{
  "streszczenie": "2–4 zdania: aktualny status sprawy + ostatnie istotne zdarzenie + najbliższy oczekiwany krok",
  "etap_biezacy": "case | akta | ratio | strategia | sad | redakcja | delta — etap pipeline właśnie ukończony przez orchestratora",
  "data_aktualizacji": "YYYY-MM-DD"
}
```
Źródło: wynik wszystkich agentów — synteza orchestratora.
Czytany przez: baner „Aktualny stan" (mózg pulpitu).

### terminy (NARASTAJĄCE — APPEND+DEDUP po id)
```json
[
  {
    "id": "t-<folder>-<YYYYMMDD>-<rodzaj>",
    "rodzaj": "rozprawa | posiedzenie | ogloszenie_orzeczenia | inne",
    "data": "YYYY-MM-DD",
    "godzina": "HH:MM",
    "opis": "rodzaj czynności + sąd/organ + sala/tryb, jednym zdaniem (np. „Rozprawa przed SR Kraków, sala 14")",
    "status": "planowana | odbyla | odwolana | przelozona"
  }
]
```
Uwaga: `terminy procesowe` (deadliny pism) = osobne, nadpisują; `terminy rozpraw` = narastają z historią.

### dowody (NARASTAJĄCE — APPEND+DEDUP po dowod)
```json
[
  {
    "dowod": "nazwa/rodzaj dokumentu + numer + data, jednym ciągiem (np. „Umowa nr 12/2024 z dnia 01.03.2024")",
    "co_wykazuje": "co dowód wykazuje w sprawie — teza dowodowa w jednym zdaniu",
    "znaczenie": "kluczowe | potwierdza | wątpliwe | brak",
    "status": "posiadamy | brak | złożone | kwestionowane"
  }
]
```
Czytany przez: Mapa dowodowa (pulpit).

### ryzyka (AKTUALIZOWANE — OVERWRITE)
```json
[
  {
    "tytul": "krótka nazwa ryzyka, 3–6 słów, bez czasownika (np. „Przedawnienie części roszczenia")",
    "opis": "1–2 zdania: co grozi + dlaczego (podstawa faktyczna lub prawna ryzyka)",
    "poziom": "WYSOKIE | ŚREDNIE | NISKIE"
  }
]
```
Czytany przez: Ryzyko i Prognoza (pulpit).

### scoring (AKTUALIZOWANE — OVERWRITE)
```json
{
  "p_wygranej": 0.72,
  "metoda": "źródło oszacowania w kilku słowach, np. „scenariusze prognozy (opt.+bazowy, M4)", „siła linii wiodącej S (P8)"",
  "uzasadnienie": "1–2 zdania: dlaczego akurat taka wartość — najsilniejszy argument za i najpoważniejsze ryzyko przeciw"
}
```
`p_wygranej` = liczba 0.0–1.0 (prawdopodobieństwo wygranej), wyprowadzona ze scenariuszy `danaco-prognoza` (M4 strategia), nie zgadywana.

### synteza_strategiczna (AKTUALIZOWANE — OVERWRITE)
```json
{
  "teza": "główna teza linii wiodącej (danaco-trigger) — sformułowana jako twierdzenie do obrony, jedno zdanie",
  "argumenty": ["najsilniejszy argument linii wiodącej, jednym zdaniem", "drugi argument", "trzeci argument (opcjonalnie)"],
  "stanowisko_przeciwne": "co przeciwnik twierdzi/broni — najgroźniejszy kontrargument (z danaco-contra)",
  "stanowisko_sadu": "dotychczasowe sygnały sądu w TEJ sprawie; jeśli brak — dominująca linia orzecznicza (z danaco-orzecznictwo)"
}
```
Czytany przez: Strategia i argumentacja (pulpit).

### kalendarium (NARASTAJĄCE — APPEND+DEDUP po data+zdarzenie)
```json
[
  {
    "data": "YYYY-MM-DD",
    "zdarzenie": "krótka nazwa zdarzenia procesowego, rzeczownikowo (np. „Wniesienie pozwu", „Doręczenie odpowiedzi na pozew", „Wydanie wyroku")",
    "znaczenie": "1 zdanie: co to zdarzenie znaczy dla biegu sprawy (np. „wszczęcie postępowania")"
  }
]
```
Oś czasu sprawy (chronologia procesowa — BEZ wpisów wewnętrznych silnika).

### sprawy_powiazane (AKTUALIZOWANE — OVERWRITE, tylko gdy istnieją)
```json
[
  {
    "sygnatura": "<wydział> <numer>/<rok>, np. „II C 123/24"",
    "relacja": "pozioma (postępowanie równoległe, klasa D) | pionowa (instancyjna — apelacja/kasacja tej sprawy) | powiązana (inny związek faktyczny/prawny)",
    "opis": "1 zdanie: na czym polega powiązanie i dlaczego ma znaczenie dla tej sprawy"
  }
]
```
Widget warunkowo niewidoczny gdy lista pusta lub brak sekcji.

## ZASADY

1. Orchestrator jest JEDYNYM AUTOREM tych sekcji — agenci etapowi tylko dostarczają danych przez vault, orchestrator syntezuje i zapisuje sekcje pulpitu.
2. Pola NARASTAJĄCE: dołącz nowe rekordy, deduplikuj po kluczu (id/dowod/data+zdarzenie). NIGDY nie czyść historii.
3. Pola AKTUALIZOWANE: nadpisuj całość najnowszym stanem.
4. Wszystkie daty: ISO 8601 (YYYY-MM-DD).
5. Nie zapisuj sekcji jeśli brak danych — puste tablice tworzą atrapy w pulpicie.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
