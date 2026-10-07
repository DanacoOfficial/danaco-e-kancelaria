---
name: danaco-tool-lex-trace
description: >-
  Kontrakt API narzędzia MCP lex_stan (nazwa kanoniczna danaco-tool-lex-trace, RO, rodzina lex_) — sonda dostępności i spójności bazy LEX na żywo, bramka go/no-go przed etapem ratio: gdy baza niedostępna, nie wolno cytować, bo cytat nie miałby pokrycia prowenancji (bramka 3). Wejście: brak parametrów. Wyjście: dostepna (bool), liczby akty/przepisy/orzeczenia/komentarze, rozmiar_db, spojnosc. dostepna:false lub spojnosc≠OK to NO-GO — zatrzymanie etapu i eskalacja, bez symulowania danych z pamięci.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-lex-trace — specyfikacja API

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-lex-trace` |
| **Alias engine** | `lex_stan` (sonda stanu bazy na żywo) |
| **Rodzina** | LEX (`lex_`) |
| **Tryb** | RO (read-only) |
| **Priorytet (TBD-07)** | WYSOKIE (go/no-go etapu ratio) |
| **Idempotentność** | TAK |

---

## 1. Cel i rola metodyczna

`danaco-tool-lex-trace` to **sonda diagnostyczna bazy LEX**: sprawdza jej **dostępność i spójność**
(czy `lex.db` jest rozpakowana, czytelna, kompletna) oraz zwraca **statystyki stanu na żywo** —
liczbę aktów, przepisów, orzeczeń, komentarzy. Pełni rolę **bramki go/no-go** przed etapem, który
opiera się na bazie (ratio): jeśli baza jest niedostępna, **nie wolno** wchodzić w pozyskiwanie
norm i cytowanie — bo cytaty nie miałyby pokrycia (bramka 3), a brak danych zostałby pomylony z
„brakiem regulacji".

### Dwie funkcje pod jedną nazwą kanoniczną

1. **Sonda dostępności (sentinel):** mapuje na engine `lex_stan()` — jedno źródło prawdy dla
   statystyk bazy liczonych na żywo. Wynik = sygnał gotowości bazy (go/no-go).
2. **Pojęcie LEX_TRACE (prowenancja):** narzędzia `lex-*` przy podaniu `katalog_sprawy`+`sygnatura`
   wpinają ślad cytatu (LEX_TRACE) do `.danaco-index` sprawy — to materiał, który `lex-trace`
   pozwala kontrolować jako warstwę pokrycia bramki 3. (Sam zapis śladu robią narzędzia domenowe;
   `lex-trace` raportuje stan i spójność.)

### Miejsce w workflow

- **ratio** (`danaco-sentinel`) — pierwszy krok etapu: sprawdź bazę, zanim sięgniesz po normy.
- **orchestrator** — preflight przed delegacją etapu zależnego od LEX (R1 SENTINEL-TEMPORALNY).

---

## 2. Parametry wejściowe

| Parametr | Typ | Wymagalność | Opis |
|---|---|---|---|
| _(brak)_ | — | — | Sonda nie przyjmuje parametrów obowiązkowych; liczy stan bazy na żywo. |

**Format wejścia:** JSON pusty `{}` (lub bez argumentów).

---

## 3. Format wyjścia (koperta)

```json
{
  "ok": true,
  "dane": {
    "dostepna": true,
    "akty": 38,
    "przepisy": 12450,
    "orzeczenia": 88012,
    "komentarze": 5310,
    "rozmiar_db": "185MB",
    "spojnosc": "OK"
  },
  "wersja": "1.0"
}
```

`dostepna:false` lub `spojnosc != "OK"` = **NO-GO**: zatrzymaj etap zależny od LEX, zgłoś
orchestratorowi (sentinel temporalny), nie symuluj danych.

---

## 4. Błędy

| Kod | Znaczenie | Zachowanie agenta |
|---|---|---|
| `BAZA_NIEDOSTEPNA` | `lex.db` nierozpakowana/uszkodzona | NO-GO; eskalacja do orchestratora; brak fallbacku „z pamięci". |
| `BLAD_WEWNETRZNY` | Wyjątek silnika | Powtórz raz; przy powtórzeniu → NO-GO. |

---

## 5. Zależności

- **LEX:** `lex.db` (+ mechanizm `_zapewnij_lex_db` rozpakowujący `lex.db.xz` przy starcie).
- **Repo:** odczyt warstwy LEX_TRACE z `.danaco-index` (kontrola pokrycia). **Hub:** brak.

---

## 6. Powiązany etap / komponent

- Etapy: **ratio** (sentinel), **orchestrator** (preflight).
- Komponent: `ratio-group/danaco-sentinel`. Bramki: **3** (pokrycie prowenancji), **7** (kompletność wejścia etapu).
- Reguła: **R1 SENTINEL-TEMPORALNY**.

---

## 7. Uwagi metodyczne (learning)

**Go/no-go jako dyscyplina:** brak bazy to **stan terminalny etapu**, nie zachęta do improwizacji.
Halucynacja przepisu jest gorsza niż brak odpowiedzi — dlatego sonda jest obowiązkowa **przed**
pierwszym `lex-szukaj`/`lex-pakiet` w etapie ratio.

**Sentinel temporalny (R1):** sonda raportuje też świeżość snapshotu (skrzyżuj z `lex-aktualnosc`
z rodziny LEX). Stary snapshot przy świeżej zmianie ustawy = ryzyko cytowania uchylonego stanu
prawnego — sygnalizuj operatorowi (checkpoint), nie maskuj.

**Pokrycie bramki 3:** po serii wywołań `lex-*` w trybie sprawy sprawdź, czy każdy cytat ma
odpowiadający LEX_TRACE w `.danaco-index`. Cytat bez śladu = bramka 3 FAIL → cytat do usunięcia
lub ponownego pobrania z bazy.

---

## 8. Powiązania

- [`danaco-tool-lex-szukaj`](danaco-tool-lex-szukaj.md) · [`danaco-tool-lex-wiernosc`](danaco-tool-lex-wiernosc.md)
- [`../specjalistyczne/danaco-tool-sentinel.md`](../specjalistyczne/danaco-tool-sentinel.md)
- Indeks: [`../_index.md`](../_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
