---
name: danaco-flow-contract
description: >-
  Kontrakt wywołania komponentu danaco-flow — moduł M5 (ostatni) danaco-mod-argumentacja
  w etapie danaco-ratio, agent wykonujący danaco-agent-ratio. Buduje warstwę argumentów
  nieoczywistych ponad subsumpcją klasyczną (M4) — klauzule generalne, lex specialis ukryta,
  synteza międzygałęziowa, wykładnia prokonstytucyjna/proeuropejska — osadzonych w źródle
  (most P5), z oceną podatności na kontrargument. Aktywacja: bieg bazowy ZAWSZE po M4,
  delta WARUNKOWY. Zasila bramki 7 i 8; egzekwuje poprawkę P5.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — danaco-flow

## Rola
Argumentacja nieoczywista — warstwa twórcza ponad subsumpcją klasyczną (M4): klauzule
generalne, lex specialis ukryta, synteza międzygałęziowa, wykładnia prokonstytucyjna/
proeuropejska, argumenty logiczne — każdy z oparciem (most P5) i oceną podatności.

## Etap i moduł
Etap: `danaco-ratio` · Moduł: `danaco-mod-argumentacja` (**M5 — ostatni moduł etapu**).

## Warunek aktywacji (bieg bazowy / delta)
- **bieg bazowy:** **ZAWSZE** po M4 — warstwa twórcza domyka etap ratio.
- **delta:** **WARUNKOWY** — nowy argument (nowelizacja → wykładnia celowościowa,
  `UZUPEŁNIJ`) albo utrata oparcia argumentu z biegu bazowego (R9, `KORYGUJ`).

## Wywołanie
Delegowany przez orchestratora / `danaco-agent-ratio` z kontraktem `kontrakt_etap`, po M4.
Może być prowadzony **równolegle** do subsumpcji klasycznej (scalenie po stronie orchestratora).

## Kontrakt I/O

**Wejście:**
- M4: `vault.ratio.subsumpcja[]` (kotwice wiodące do wzmocnienia).
- M1/M2/M3: `podstawy_prawne[]`, `orzecznictwo[]`, `zgodnosc_konst` (jeśli aktywny).
- `vault.akta`: narracja przeciwnika (by argument był nieoczywisty *dla niego*).

**Wyjście (WRITE → `vault.ratio.argumentacja_niezbo[]`):**
- per argument: `{ typ, tresc, oparcie (most P5: norma + autorytet), podatnosc_na_kontr }`;
  `decydujace[]` + `rezerwa_uzasadnienie` (selekcja).
- `danaco-log` — wpis czynności. Wzmacnia `kandydaci_linia`.

## Bramki per-modułowe
| Bramka | Warunek | Waga | Zasada POMINIĘTA |
|---|---|---|---|
| 7 (spójność) | argument spójny z grafem i kotwicami | Wysoka | nie |
| 8 (wierność P5) | most kompletny (oparcie: norma + autorytet) | Wysoka | nie |

## Narzędzia (kontrakt wywołania)
`kontrakt_etap`, `danaco-tool-lex-szukaj`, `danaco-tool-lex-wzmocnij`,
`danaco-tool-lex-komentarz`, `danaco-tool-lex-wiernosc`, `danaco-tool-gate-audyt`,
`etap_waliduj`, `sprawa_zapisz_sekcje`.

**Koperta zwrotki:** `{ ok, dane | blad{kod, opis, szczegoly}, wersja, ostrzezenia? }`.

## Reguła selekcji (bramka przejścia — trafność, nie wolumen)
| Warunek | Wymóg |
|---|---|
| pokrycie pięciu rejestrów argumentacji | propozycje na każdy rejestr (podłoga przeciw lenistwu) |
| argumenty **decydujące** (`decydujace`) — wskazane | ≥ 2, z uzasadnieniem każdego |
| `rezerwa_uzasadnienie` (czemu reszta to rezerwa) | wymagane |

> Pokrycie/podłoga skaluje się rygorem (`vault.case.rezim`) — ścieżka kasacyjna (SN/NSA)
> wymaga szerszej puli niż tok zwykły. **Bramką przejścia jest selekcja, nie objętość.**

## Ocena progowa
`etap_waliduj(katalog_sprawy, sygnatura, "danaco-ratio:M5", rezim)` → DALEJ / ZAWRÓĆ.

## Zależności
- **Wymaga:** M4 `vault.ratio.subsumpcja[]` (+ M1/M2/M3, `vault.akta`).
- **Zasila:** `kandydaci_linia` → `danaco-strategia` (DanacoContra/DanacoArmata: argumenty + podatność).

## Błędy i obsługa
| Sytuacja | Kod (przykł.) | Reakcja |
|---|---|---|
| argument bez oparcia | `MOST_NIEKOMPLETNY` | bramka 8 — nie zapisuj jako nieoczywisty |
| klauzula bez konkretyzacji | `KLAUZULA_ABSTRAKCYJNA` | przełóż na fakty (in concreto) |
| brak wskazania decydujących | `SELEKCJA_BRAK` | wskaż ≥2 `decydujace` + rezerwa |
| cytat z pamięci | `PROWENANCJA_BRAK` | bramka 8 FAIL — argument bez zakotwiczenia w źródle |

## Zasady specyficzne
- Argument bez oparcia (retoryka) = bramka 8 FAIL.
- Klauzulę generalną stosuj in concreto.
- `podatnosc_na_kontr: wysoka` = ostrzeżenie dla strategii, nie powód do usunięcia.
- M5 nie tworzy nowych kotwic klasycznych (to M4) — wzmacnia/osłania istniejące.

## Zakazy
- Argument nieoczywisty bez zakotwiczenia w źródle (cytat z pamięci).
- Klauzula generalna powołana abstrakcyjnie.
- Zaliczanie pracy objętością bez wskazania decydujących.
- Zakończenie bez zapisu `argumentacja_niezbo[]` i wpisu do `danaco-log`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
