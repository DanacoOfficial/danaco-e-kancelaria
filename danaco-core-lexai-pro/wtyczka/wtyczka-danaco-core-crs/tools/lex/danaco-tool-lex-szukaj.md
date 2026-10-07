---
name: danaco-tool-lex-szukaj
description: >-
  Kontrakt API narzędzia MCP lex_szukaj (RO, rodzina lex_) — wyszukiwanie przepisów, orzeczeń lub komentarzy po opisie zagadnienia, gdy nieznany jest numer jednostki; hybryda warstwy dokładnej, morfologicznej i pojęciowej LSA. Wejście: wymagana fraza, opcjonalne typ (orzeczenie/artykul/komentarz) i limit (domyślnie 10); w trybie sprawy katalog_sprawy i sygnatura (LEX_TRACE, bramka 3). Wyjście: listy tekstowo i pojeciowo, warstwa_uzyta. Brak trafień daje marker _pusty — sygnał luki bazy, nie błąd.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-lex-szukaj — specyfikacja API

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-lex-szukaj` |
| **Alias engine** | `lex_szukaj` |
| **Rodzina** | LEX (`lex_`) |
| **Tryb** | RO (read-only) |
| **Priorytet (TBD-07)** | **BLOKUJĄCE produkcję** (normy z bazy) |
| **Idempotentność** | TAK |

---

## 1. Cel i rola metodyczna

`danaco-tool-lex-szukaj` to **punkt wejścia od faktu do normy**: gdy nie znamy adresu przepisu
po numerze, lecz mamy **opis zagadnienia** („ciężar dowodu przy bezpodstawnym wzbogaceniu",
„przedawnienie roszczeń z rękojmi"), narzędzie odnajduje trafne **przepisy, orzeczenia lub
komentarze**. To rdzeń etapu ratio: most między stanem faktycznym a podstawą normatywną.

### Trzy warstwy wyszukiwania (dlaczego hybryda)

Język prawny jest fleksyjny i pojęciowy — to samo zagadnienie bywa wyrażone różnymi słowami.
Dlatego silnik szuka w trzech warstwach jednocześnie:

| Warstwa | Mechanizm | Przykład działania |
|---|---|---|
| **dokładna** | pełnotekstowa, po frazie/kluczu | „bezpodstawne wzbogacenie" → art. 405 KC |
| **morfologiczna** | po rdzeniu, mimo odmiany | *oszustwo ↔ oszustwa ↔ oszustwem* |
| **pojęciowa (LSA)** | po sensie, mimo innego słownictwa | „wyłudzenie korzyści" → oszustwo (art. 286 KK) |

Hybryda (`tekstowo` + `pojeciowo`) chroni przed dwoma błędami: pominięciem trafienia z powodu
odmiany (morfologia) oraz pominięciem z powodu synonimii (LSA).

### Miejsce w workflow

- **ratio** (`danaco-lex`) — rdzeń: dobór podstaw per teza, od faktu do normy. Bramki 3, 8.
- **case** (M2) — normy właściwości i reżimu procesowego.
- **strategia / sad** — normy per kontrargument, podstawy punktów nośnych linii.

---

## 2. Parametry wejściowe

| Parametr | Typ | Wymagalność | Opis |
|---|---|---|---|
| `fraza` | string | **wymagany** | Fraza lub opis zagadnienia. |
| `typ` | string | opcjonalny | Rodzaj trafień: `orzeczenie` (domyślnie) \| `artykul` \| `komentarz`. |
| `limit` | int | opcjonalny | Maks. liczba trafień (domyślnie `10`). |
| `katalog_sprawy` | string | warunkowo | **WYMAGANE w trybie sprawy** — wpina LEX_TRACE (Gate 3). |
| `sygnatura` | string | warunkowo | **WYMAGANE w trybie sprawy** (razem z `katalog_sprawy`). |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta)

```json
{
  "ok": true,
  "dane": {
    "tekstowo": [
      { "typ": "artykul", "akt": "KC", "jednostka": "405", "fragment": "...", "score": 0.91 }
    ],
    "pojeciowo": [
      { "typ": "orzeczenie", "sygnatura": "III CZP 12/19", "teza": "...", "score": 0.78 }
    ],
    "warstwa_uzyta": "hybryda"
  },
  "wersja": "1.0",
  "ostrzezenia": ["TRACE_NIEZAPISANY"]
}
```

**Brak trafień** — `ok:true` z markerem `_pusty: true` w `dane`. To **poprawna** odpowiedź
(baza ma luki w danym wycinku): zrelacjonuj wprost i zaproponuj inną frazę lub akt — **nie**
wszczynaj diagnostyki bazy.

---

## 4. Błędy

| Kod | Znaczenie | Zachowanie agenta |
|---|---|---|
| `ZAPYTANIE_PUSTE` | Brak frazy | Uzupełnij `fraza`. |
| `TYP_NIEZNANY` | Niedozwolona wartość `typ` | Użyj `orzeczenie`/`artykul`/`komentarz`. |
| `LIMIT_NIEPRAWIDLOWY` | `limit` poza zakresem | Skoryguj limit. |
| `BLAD_WEWNETRZNY` | Wyjątek silnika | Powtórz raz. |
| Ostrz. `TRACE_NIEZAPISANY` | Tryb sprawy bez katalogu/sygnatury | Dodaj oba pola — ślad nie pokrył cytatu. |
| Marker `_pusty` | Brak trafień (NIE błąd) | Zmień frazę/akt. |

---

## 5. Zależności

- **LEX:** `lex.db` (warstwy: pełnotekstowa, morfologiczna, semantyczna LSA).
- **Repo:** LEX_TRACE → `.danaco-index` (gdy podano `katalog_sprawy`+`sygnatura`).

---

## 6. Powiązany etap / komponent

- Etapy: **ratio** (główny), **case**, **strategia**, **sad**.
- Komponent: `components/ratio-group/danaco-lex`. Bramki: **3**, **8**.

---

## 7. Uwagi metodyczne (learning)

**`lex-szukaj` vs `lex-artykul`/`lex-pakiet`:** szukaj służy do **odkrycia** podstawy (nie znam
numeru). Gdy podstawa już ustalona, przejdź do `lex-artykul` (brzmienie) lub `lex-pakiet`
(pełna wiedza). Nie cytuj z wyniku `szukaj` jako z autentycznego brzmienia — `fragment` to
dopasowanie, nie kanoniczny tekst normy.

**Wzorzec rozumowania (od faktu do normy):**
1. Sformułuj zagadnienie **w kategoriach prawnych**, nie potocznych („nie zwrócił pieniędzy"
   → „roszczenie o zwrot świadczenia nienależnego / z bezpodstawnego wzbogacenia").
2. `lex-szukaj` z tą frazą → przejrzyj warstwę tekstową **i** pojęciową.
3. Wybierz kandydatów → potwierdź brzmienie `lex-artykul` → pobierz pełnię `lex-pakiet`.
4. Zbuduj subsumpcję (kotwica 5-elementowa: norma/próg/fakt/dowód/skutek).

**Kontrprzykład:** fraza zbyt potoczna („ktoś mnie oszukał") zwróci szum. Lepiej: „doprowadzenie
do niekorzystnego rozporządzenia mieniem przez wprowadzenie w błąd" — wtedy LSA trafia w art. 286 KK.

---

## 8. Powiązania

- [`danaco-tool-lex-artykul`](danaco-tool-lex-artykul.md) · [`danaco-tool-lex-pakiet`](danaco-tool-lex-pakiet.md) · [`danaco-tool-lex-wzmocnij`](danaco-tool-lex-wzmocnij.md)
- Indeks: [`../_index.md`](../_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
