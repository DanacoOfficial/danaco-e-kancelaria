---
name: danaco-lex-contract
description: >-
  Kontrakt wywołania komponentu danaco-lex — moduł M1 (podstawy) etapu danaco-ratio.
  Nawiguje po bazie Danaco LEX, dobiera przepisy/komentarze/orzecznictwo, nadaje normom
  metrykę temporalną (R1) i prowadzi rejestr prowenancji (LEX_TRACE) dla cytatów
  sprawdzalnych 1:1. Rdzeń antyhalucynacyjny — podstawy wyłącznie z bazy. Aktywacja: bieg
  bazowy ZAWSZE po Sentinel GO, delta WARUNKOWY (R9). Egzekwuje twardą kontrolę R1 (temporalną)
  i próg P2 (pokrycie); zasila bramki 3 (prowenancja) i 8 (wierność).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — danaco-lex

## Rola
Praca z prawem: nawigacja po bazie Danaco LEX, dobór przepisów, komentarzy i orzecznictwa,
metryka temporalna per norma (R1) oraz rejestr prowenancji cytatu. Rdzeń antyhalucynacyjny
— podstawy **wyłącznie z bazy**.

## Etap i moduł
Etap: `danaco-ratio` · Moduł: `danaco-mod-podstawy` (**M1** — podstawy prawne i doktryna,
metryki temporalne).

## Warunek aktywacji (bieg bazowy / delta)
- **bieg bazowy:** **ZAWSZE** po Sentinel GO — kompletacja podstaw to fundament etapu ratio.
- **delta:** **WARUNKOWY** — gdy zapalnik zmienia stan prawny, dodaje tezę albo wymaga
  ponownej kompletacji (po RECOVERY/AKTUALIZACJA z M0). Sygnał TEMPORALNY_FAIL z M0
  wymusza powtórny R1 → potencjalnie `KORYGUJ`.

## Wywołanie
Delegowany przez orchestratora / `danaco-agent-ratio` z kontraktem `kontrakt_etap`,
po module M0 (Sentinel). **W trybie sprawy każde wywołanie `lex_*` przekazuje
`katalog_sprawy` + `sygnatura`** (w `danaco-tool-lex-wiernosc`: `sygnatura_sprawy`) —
tylko wtedy ślad `LEX_TRACE` wpina się do `danaco-index` i pokrywa cytat dla bramki 3.

## Kontrakt I/O

**Wejście:**
- M0: `go_no_go=GO` + `flagi_aktualnosci[]` (AKTUALIZACJA / TEMPORALNY_FAIL).
- `vault.akta`: W2 (twierdzenia/fakty), mapa dowodowa — od faktu do normy.
- `vault.case`: `zdarzenie.data` (R1), `rezim_procesowy` (dobór gałęzi i progów).

**Wyjście (WRITE → `danaco-agent-vault`, sekcja ratio):**
- `podstawy_prawne[]`: `{ lex_ref, akt, jednostka, brzmienie, temporalnosc{}, komentarz,
  klasa: decydujace | rezerwa_uzasadnienie, relacja }` — z prowenancją; liczby pokrycia
  per próg; odnotowane braki (np. brak komentarza w bazie).
- `danaco-log` — wpis czynności (pobrane podstawy, pokrycie, min. wierność).
- Lista norm-kandydatów dla M2 (orzecznictwo) i M4 (subsumpcja).

## Kontrole komponentu (bramki DanacoGate + kontrole wewnętrzne)
> Bramki **3** i **8** są kanonicznymi bramkami DanacoGate (patrz `_bramki.yaml`) — te
> `danaco-lex` faktycznie zasila przez `gate-audyt`. **R1** i **P2** to kontrole wewnętrzne
> komponentu (inwariant temporalny / próg pokrycia), NIE bramki DanacoGate 0 i 2 —
> te numery kanonicznie należą do `danaco-wszczecie`/`danaco-forum` (reżim) i
> `danaco-diagnostic` (pokrycie dowodowe). Nie mylić przez zbieżność cyfr.

| Kontrola | Warunek | Waga | Zasada POMINIĘTA |
|---|---|---|---|
| **R1 (temporalna)** | brak TEMPORALNY FAIL | TWARDA | nie |
| P2 (progi) | ≥5 norm; ≥3 decydujące | KRYTYCZNA | nie |
| **Bramka 3 (prowenancja)** | każdy cytat = wywołanie LEX (1:1 + pinpoint) | BLOKUJĄCA | nie |
| Bramka 8 (wierność) | cytat normy 1:1 ze źródłem | Wysoka | nie |

## Narzędzia (kontrakt wywołania)
`kontrakt_etap`, `danaco-tool-lex-pakiet`, `danaco-tool-lex-artykul`,
`danaco-tool-lex-szukaj`, `danaco-tool-lex-komentarz`, `danaco-tool-lex-aktualnosc`,
`danaco-tool-lex-wiernosc`, `danaco-tool-gate-audyt`, `etap_waliduj`, `sprawa_zapisz_sekcje`.

**Koperta zwrotki:** `{ ok, dane | blad{kod, opis, szczegoly}, wersja, ostrzezenia? }` —
`ostrzezenia` typu `TRACE_NIEZAPISANY` traktuj jako sygnał korekty wywołania (brak
`katalog_sprawy`).

## Progi liczbowe (P2 — kontrola wewnętrzna, nie bramka DanacoGate)
| Próg | Wartość (min.) |
|---|---|
| podstawy normatywne łącznie | ≥ 5 |
| normy wyróżnione jako `decydujace` | ≥ 3 |

> Pokrycie skaluje się reżimem/rygorem sprawy (`vault.case.rezim`) — ścieżka kasacyjna
> (SN/NSA) wymaga głębszego oparcia normatywnego i doktrynalnego niż tok zwykły.

## Ocena progowa
`etap_waliduj(katalog_sprawy, sygnatura, "danaco-ratio:M1", rezim)` → DALEJ / ZAWRÓĆ.

## Zależności
- **Wymaga:** GO z M0; `vault.akta` (W2); `vault.case` (data zdarzenia, reżim).
- **Zasila:** M2 `danaco-orzecznictwo` · M4 `danaco-subsumpcja` · M5 `danaco-flow`.

## Błędy i obsługa
| Sytuacja | Kod (przykł.) | Reakcja |
|---|---|---|
| cytat bez śladu LEX_TRACE | `PROWENANCJA_BRAK` | bramka 3 BLOK → STOP eksportu |
| ślad bez sprawy | `TRACE_NIEZAPISANY` | dopnij `katalog_sprawy`, powtórz |
| norma poza chwilą zdarzenia | `TEMPORALNY_FAIL` | usuń normę (R1); STOP jeśli decydująca |
| norma wchodzi w życie w dniu zdarzenia | `TEMPORALNY_GRANICZNY` | weryfikuj prawo intertemporalne — norma obowiązuje od 00:00 danego dnia; jeśli obowiązywała w chwili zdarzenia → OK; odnotuj w polu `intertemporalne` |
| pokrycie poniżej P2 | `PROG_NIESPELNIONY` | Retry — uzupełnij normy |

## Zasady specyficzne
- Każdy cytat poprzedzony realnym wywołaniem `lex_*`.
- Pobieraj pełny pakiet (`lex-pakiet`), nie sam tekst.
- Ustal i odnotuj linie orzecznicze oraz rozbieżności; zmierz wierność, odrzuć naciągane.
- Brak komentarza w bazie odnotuj wprost — nie uzupełniaj z pamięci.

## Zakazy
- Cytat bez wpisu w LEX_TRACE (blokada bramki 3).
- Sygnatura/artykuł bez wcześniejszego wywołania narzędzia bazy.
- Norma w brzmieniu nieobowiązującym w chwili zdarzenia (R1).
- Zakończenie bez zapisu `podstawy_prawne[]` i wpisu do `danaco-log`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
