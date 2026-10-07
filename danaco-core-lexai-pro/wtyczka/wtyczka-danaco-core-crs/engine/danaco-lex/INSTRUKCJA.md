---
name: danaco-lex-instrukcja
description: >-
  Instrukcja operacyjna bazy Danaco LEX: jak silnik ją ładuje (leniwy
  LexNavigator w serwerze danaco-core), jak odpytywać programowo (mapa metod na
  narzędzia lex_*), jak weryfikować integralność (verify_lex.py wobec
  MANIFEST.json), jak odbudować bazę z korpusu oraz jak dołożyć nowy akt (plik
  z metadanymi, alias w ALIASY_AKTOW, odbudowa). Zawiera przykład diagnostyczny
  i listę zależności (sqlite3, numpy, PyYAML).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Danaco LEX — instrukcja użytkowania pakietu

Instrukcja operacyjna bazy prawnej Danaco LEX: jak silnik z niej korzysta, jak odpytywać ją programowo, jak weryfikować integralność, odbudowywać bazę i dokładać akty. Dostęp produkcyjny realizują wyłącznie narzędzia `lex_*` serwera `danaco-core` — opis poniżej ma charakter operacyjno-referencyjny.

## 1. Jak silnik ładuje i udostępnia bazę

Serwer `danaco-core` (`danaco-lexai-pro/server.py`) dopina katalog bazy do ścieżki i tworzy jeden, leniwie inicjowany nawigator nad `lex.db`:

```python
# server.py (skrót)
sys.path.insert(0, str(KORZEN / "danaco-lex"))
from lex_query import LexNavigator
_NAV = LexNavigator(str(KORZEN / "danaco-lex" / "lex.db"))
```

Komponenty analityczne nie otwierają bazy samodzielnie — wołają narzędzia `lex_*`, które delegują do metod nawigatora. Dostępność bazy raportuje narzędzie `capabilities` (pole `lex_db`).

## 2. Interfejs zapytań — `LexNavigator` (`lex_query.py`)

Cienki interfejs nad trzema warstwami wyszukiwania; każde wywołanie zostawia wpis w LEX_TRACE (rdzeń antyhalucynacyjny, bramki 3 i 8).

| Metoda nawigatora | Funkcja | Narzędzie `lex_*` |
|---|---|---|
| `pokaz_artykul(akt, numer)` | brzmienie jednostki redakcyjnej wraz z oznaczeniem i tytułem | `lex_artykul` |
| `pokaz_komentarz(akt, numer)` | komentarze doktrynalne do przepisu | `lex_komentarz` |
| `wzmocnij(akt, numer, limit)` | orzeczenia powołujące przepis (z uwzględnieniem paragrafu) | `lex_wzmocnij` |
| `znajdz_linie(fraza, limit)` | linie orzecznicze dla zagadnienia | (w pakiecie) |
| `szukaj(fraza, typ, limit)` | wyszukiwanie hybrydowe (dokładne + morfologiczne + pojęciowe) | `lex_szukaj` |
| `szukaj_tekst` / `szukaj_pojeciowo` | pojedyncze warstwy (precyzja / sens) | — |
| `pakiet(akt, numer)` | przepis + orzecznictwo + komentarze + linie (agregat) | `lex_pakiet` |
| `master_lookup(akt, numer)` | indeks krzyżowy komentarz ↔ przepis ↔ orzecznictwo | — |
| `wiernosc_cytatu(teza_pisma, sygnatura)` | zgodność tezy pisma z tezą orzeczenia (próg 0,5 / 0,3) | `lex_wiernosc_cytatu` |
| `stan_bazy()` | zawartość liczona na żywo — jedyne źródło statystyk | `lex_stan` |
| `lex_trace_raport()` | lista dotychczasowych wywołań (prowenancja) | — |

> **Tabela wyżej pokazuje tylko warstwę zapytań.** Osobno istnieje warstwa NADZORU bazy
> (`lex_aktualnosc.py`), też owinięta jako narzędzia `lex_*` (`lex_aktualnosc`, `lex_manifest`,
> `lex_synchronizacja_diff`, `lex_prowenancja_orzeczenia`) — to narzędzia CAŁEGO KORPUSU
> (wiek aktów, odcisk bazy, ingest), NIE per-norma. Pełny opis i ważne ostrzeżenie o luce
> R1 (sentinel-temporalny — brak danych per-artykuł): `README.md`, `AKTUALNOSC.md`.

Przykład (poza serwerem, do diagnostyki):

```python
import sys; sys.path.insert(0, ".")
from lex_query import LexNavigator
nav = LexNavigator("lex.db")
print(nav.pokaz_artykul("KK", "286")["tekst"][:200])     # brzmienie art. 286 KK
print([o["sygnatura"] for o in nav.wzmocnij("KK", "286", limit=5)])
pakiet = nav.pakiet("KPC", "117")                          # prawo pomocy — komplet źródeł
print(nav.stan_bazy())                                     # liczby rekordów
nav.close()
```

Akty paragrafowe (rozporządzenia, regulaminy) odczytuje się tak samo — `pokaz_artykul(akt, numer)` zwraca oznaczenie „§ N SKRÓT".

## 3. Weryfikacja integralności i stanu

```bash
python3 verify_lex.py            # SHA-256 + rozmiary wszystkich plików vs MANIFEST.json
python3 verify_lex.py --stan     # liczby rekordów bazy (sanity bez warstwy pojęciowej)
python3 verify_lex.py --aktualizuj   # przelicza i zapisuje MANIFEST po świadomej zmianie
```

Kod wyjścia `verify_lex.py`: 0 = integralność OK; 1 = wykryto drift, brak pliku lub plik nieujęty w manifeście. Po każdej redakcji `LEX.md`/`SCHEMAT.md`/`GAPY_LEX.md` lub odbudowie bazy uruchom `--aktualizuj`, aby manifest odpowiadał rzeczywistości.

## 4. Odbudowa bazy (przy zmianie korpusu)

Baza dostarczana jest gotowa; odbudowa od podstaw z korpusu (pliki `.md` z front-matterem YAML):

```bash
python3 zbuduj_lex_db.py --zrodlo <katalog korpusu> --wyjscie lex.db
python3 lex_semantyka.py --db lex.db        # dolicza warstwę pojęciową (LSA)
python3 verify_lex.py --aktualizuj          # odśwież sumy kontrolne
```

Determinizm: każdy rekord nosi ścieżkę źródłową i hash, więc cytat z LEX_TRACE zawsze rozwiązuje się do realnego pliku korpusu.

## 5. Dołożenie aktu

1. Zapisz tekst jednolity jako `bazy/przepisy/<SKROT>_<nazwa>.md` z metadanymi (`skrot`, `nazwa`, `dziedzina`, `publikator`, `wersja_od`, `status`).
2. Dodaj alias w `zbuduj_lex_db.py` (mapa `ALIASY_AKTOW`), jeśli akt występuje pod innym skrótem.
3. Odbuduj bazę (pkt 4) i odśwież manifest. Aktualny wykaz brakujących aktów i liczby odwołań — `GAPY_LEX.md`.

## 6. Zależności

`lex.db` i `verify_lex.py` korzystają z wbudowanego `sqlite3` (FTS5) — bez instalacji. Warstwa pojęciowa (`lex_semantyka.py`) wymaga `numpy`. Odbudowa bazy wymaga dostępu do katalogu korpusu Danaco LEX.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
