---
name: danaco-lex-schemat
description: >-
  Pełny schemat bazy lex.db: siedem tabel relacyjnych (akty, artykuly,
  orzeczenia, orzeczenie_przepisy, komentarze, linie, linia_orzeczenia) z
  licznością i kluczami miękkimi, indeksy FTS5 (dokładne z wagami BM25,
  morfologiczne trigram), warstwa pojęciowa LSA (K=200), przykłady zapytań SQL
  oraz pełny DDL CREATE TABLE. Dostęp produkcyjny realizują wyłącznie narzędzia
  lex_*, nie surowy SQL z tego pliku.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Danaco LEX — schemat bazy i zapytania

Pełny schemat bazy `lex.db` (SQLite): tabele relacyjne, indeksy pełnotekstowe, warstwa pojęciowa i referencyjny SQL. Dostęp produkcyjny realizują **wyłącznie** narzędzia `lex_*` serwera `danaco-core`; poniższe zapytania mają charakter referencyjno-diagnostyczny. Mechanizm działania warstw opisuje `ARCHITEKTURA.md`, narzędzia — `API.md`.

## 1. Tabele relacyjne

### `akty` — 56
Nagłówek aktu prawnego (kodeksu, ustawy, rozporządzenia, regulaminu).
`id` · `skrot` (UNIQUE) · `nazwa` · `dziedzina` · `publikator` · `data_aktu` · `wejscie_w_zycie` · `wersja_od` · `status` · `data_konwersji` · `plik`.
Skrót jest kluczem łączącym z `artykuly.akt_skrot` i `orzeczenie_przepisy.akt_skrot`.

### `artykuly` — 18 058
Jednostka redakcyjna — artykuł („Art. N.") lub paragraf („§ N.").
`id` · `akt_skrot` · `numer` · `oznaczenie` („art. N SKRÓT" / „§ N SKRÓT") · `tytul` · `tekst` (pełna treść jednostki z ustępami/punktami) · `pozycja` (kolejność w akcie).
Indeks: `idx_art_akt_numer(akt_skrot, numer)` — odczyt po kluczu.

> ⚠️ **Brak kolumn czasowych na tym poziomie.** Ta tabela NIE ma daty wejścia w życie,
> daty uchylenia ani listy nowelizacji per jednostka redakcyjna. Takie dane istnieją
> wyłącznie na poziomie `akty` (poniżej), czyli CAŁEGO aktu, nie pojedynczego artykułu.
> Komponenty opisujące kontrolę „R1 sentinel-temporalny per norma" nie mają z czego
> pobrać tych danych żadnym narzędziem `lex_*`. Szczegóły: `README.md`.

### `orzeczenia` — 4 300
`id` · `sygnatura` · `sad` · `sad_typ` (SN/SA/SO…) · `dziedzina` (kanoniczna, z kodu sygnatury) · `dziedzina_zrodlowa` (z korpusu) · `rodzaj` · `data_wyroku` · `lex_nr` · `status` · `tytul` · `teza` · `sciezka` · `hash`.
Indeksy: `idx_orz_sygn(sygnatura)`, `idx_orz_lex(lex_nr)`, `idx_orz_filtr(sad_typ, dziedzina, data_wyroku)`.
Rozkład sądów: SN 2 460 · SA 1 839 · SO 1. Dziedziny: cywilne 1 903 · karne 1 728 · ubezpieczeń 319 · pracy 123 · dyscyplinarne 98 · zagadnienia prawne 86 · gospodarcze 26 · kontrola nadzwyczajna 17.

### `orzeczenie_przepisy` — 3 618 (99,4% rozwiązane)
Most orzeczenie→przepis. `orzeczenie_id` · `surowy` (odwołanie w języku naturalnym, zachowane) · `akt_skrot` · `numer` · `paragraf`.
Indeksy: `idx_op_orz(orzeczenie_id)`, `idx_op_przepis(akt_skrot, numer)`.
3 595 rozwiązanych, 23 osierocone (`akt_skrot IS NULL`) — wykaz: `GAPY_LEX.md`.

### `komentarze` — 768
`id` · `kodeks` · `numer_artykulu` · `tytul_artykulu` · `autor` · `publikacja` · `rok_wydania` · `wydawnictwo` · `stan_prawny` · `kompletnosc` · `liczba_znakow` · `tresc` · `sciezka` · `hash`.
Indeksy: `idx_kom_przepis(kodeks, numer_artykulu)`, `idx_kom_autor(autor)`.
Główne źródła: Świecki (red.) KPK — 396 · Przybysz KPA — 226 · Piaskowska (red.) KPC — 99.

### `linie` — 62
Linia orzecznicza. `id` · `tytul` · `autor` · `publikator` · `rok` · `status` · `dziedzina` · `zagadnienie` · `liczba_pogladow` · `liczba_cytowanych` · `tresc` · `sciezka`.

### `linia_orzeczenia` — 1 372
Most linia→orzeczenie. `linia_id` · `sygnatura` · `lex_nr`.
Indeksy: `idx_lo_linia(linia_id)`, `idx_lo_sygn(sygnatura)`.

> Klucze relacji są **miękkie** (po `akt_skrot`+`numer`, bez sztywnego `FOREIGN KEY` na `artykuly`) — celowo: orzeczenie może powołać przepis aktu jeszcze niewprowadzonego do bazy, a powiązanie osierocone ma pozostać widoczne, nie zniknąć.

Diagram związków encji (tabele relacyjne `lex.db` + warstwa pojęciowa LSA):

```mermaid
erDiagram
    akty ||--o{ artykuly : "akt_skrot → skrot"
    akty ||--o{ orzeczenie_przepisy : "akt_skrot → skrot (miękki)"
    orzeczenia ||--o{ orzeczenie_przepisy : "orzeczenie_id → id"
    artykuly ||..o{ orzeczenie_przepisy : "akt_skrot+numer (miękki)"
    linie ||--o{ linia_orzeczenia : "linia_id → id"
    orzeczenia ||..o{ linia_orzeczenia : "sygnatura (miękki)"
    orzeczenia ||..o{ komentarze : "kodeks+numer_artykulu (miękki)"
    semantyka_model ||--o{ semantyka_wektory : "warstwa pojęciowa LSA (typ, ref_id)"

    akty {
        int id
        string skrot UK
        string nazwa
        string dziedzina
        string status
    }
    artykuly {
        int id
        string akt_skrot FK
        string numer
        string oznaczenie
        string tekst
        int pozycja
    }
    orzeczenia {
        int id
        string sygnatura
        string sad_typ
        string dziedzina
        string lex_nr
        string teza
        string hash
    }
    orzeczenie_przepisy {
        int orzeczenie_id FK
        string surowy
        string akt_skrot FK
        string numer
        string paragraf
    }
    komentarze {
        int id
        string kodeks
        string numer_artykulu
        string autor
        string tresc
        string hash
    }
    linie {
        int id
        string tytul
        string dziedzina
        string zagadnienie
        string tresc
    }
    linia_orzeczenia {
        int linia_id FK
        string sygnatura
        string lex_nr
    }
    semantyka_model {
        string klucz
        blob dane
    }
    semantyka_wektory {
        string typ
        int ref_id
        blob vec
    }
```

## 2. Indeksy pełnotekstowe (FTS5, external content)

Tryb external content (`content='…'`, `content_rowid='id'`) — indeks odsyła do tabeli bazowej po `rowid`, nie duplikuje treści.

- **dokładne** (`unicode61 remove_diacritics 2`): `fts_artykuly`(oznaczenie, tytul, tekst) · `fts_orzeczenia`(sygnatura, tytul, teza) · `fts_komentarze`(tytul_artykulu, autor, tresc) · `fts_linie`(tytul, zagadnienie, tresc). Ranking BM25 ważony per pole (orzeczenia 1·2·6 — teza dominuje; artykuły 3·4·2; komentarze 2·1·5).
- **morfologiczne** (`trigram`): `fts_artykuly_tri`(tekst) · `fts_orzeczenia_tri`(teza) · `fts_komentarze_tri`(tresc) · `fts_linie_tri`(tresc). Recall fleksyjny przez wspólny stemmer (budowa = zapytanie).

## 3. Warstwa pojęciowa (LSA)

- **semantyka_model**(klucz, dane) — `vocab` (słownik rdzeni, V = 20 006), `idf`, `U` (macierz rzutowania zapytań V×k), `meta` (`k=200, V=20006, n_dok=23188`).
- **semantyka_wektory**(typ, ref_id, vec) — 23 188 wektorów dokumentów (200 wymiarów, float32, znormalizowane). Indeks: `idx_sw(typ, ref_id)`.

## 4. Przykłady zapytań (referencyjny SQL)

```sql
-- odczyt po kluczu
SELECT tekst FROM artykuly WHERE akt_skrot='KK' AND numer='286';

-- pełnotekstowe z rankingiem (teza waży najmocniej)
SELECT o.sygnatura FROM fts_orzeczenia f JOIN orzeczenia o ON o.id=f.rowid
WHERE fts_orzeczenia MATCH 'oszustwo' ORDER BY bm25(fts_orzeczenia,1.0,2.0,6.0) LIMIT 10;

-- morfologiczne (po rdzeniu)
SELECT o.sygnatura FROM fts_orzeczenia_tri f JOIN orzeczenia o ON o.id=f.rowid
WHERE fts_orzeczenia_tri MATCH '"oszustw"';

-- powiązanie orzeczenie→przepis z paragrafem
SELECT o.sygnatura FROM orzeczenie_przepisy op JOIN orzeczenia o ON o.id=op.orzeczenie_id
WHERE op.akt_skrot='KK' AND op.numer='286' AND op.paragraf='1';

-- komentarze do przepisu
SELECT autor, publikacja FROM komentarze WHERE kodeks='KPA' AND numer_artykulu='7';

-- powiązania osierocone (do uzupełnienia korpusu)
SELECT DISTINCT surowy FROM orzeczenie_przepisy WHERE akt_skrot IS NULL;
```

Wyszukiwanie pojęciowe oraz scalanie trzech warstw realizuje interfejs zapytań (`lex_query.LexNavigator`), nie surowy SQL.

## 5. Referencyjny DDL (`CREATE TABLE`)

Schemat odtworzony z kolumn opisanych w §1–§3. **Klucze relacji są miękkie** (brak `FOREIGN KEY` na `artykuly`) — celowo, by powiązanie osierocone pozostało widoczne (zob. §1). DDL ma charakter referencyjny; bazę produkcyjną buduje `zbuduj_lex_db.py` (+ `lex_semantyka.py` dla warstwy pojęciowej).

```sql
-- Tabele relacyjne
CREATE TABLE akty (
    id INTEGER PRIMARY KEY, skrot TEXT UNIQUE, nazwa TEXT, dziedzina TEXT,
    publikator TEXT, data_aktu TEXT, wejscie_w_zycie TEXT, wersja_od TEXT,
    status TEXT, data_konwersji TEXT, plik TEXT
);
CREATE TABLE artykuly (
    id INTEGER PRIMARY KEY, akt_skrot TEXT, numer TEXT, oznaczenie TEXT,
    tytul TEXT, tekst TEXT, pozycja INTEGER
);
CREATE INDEX idx_art_akt_numer ON artykuly(akt_skrot, numer);

CREATE TABLE orzeczenia (
    id INTEGER PRIMARY KEY, sygnatura TEXT, sad TEXT, sad_typ TEXT,
    dziedzina TEXT, dziedzina_zrodlowa TEXT, rodzaj TEXT, data_wyroku TEXT,
    lex_nr TEXT, status TEXT, tytul TEXT, teza TEXT, sciezka TEXT, hash TEXT
);
CREATE INDEX idx_orz_sygn   ON orzeczenia(sygnatura);
CREATE INDEX idx_orz_lex    ON orzeczenia(lex_nr);
CREATE INDEX idx_orz_filtr  ON orzeczenia(sad_typ, dziedzina, data_wyroku);

CREATE TABLE orzeczenie_przepisy (
    orzeczenie_id INTEGER, surowy TEXT, akt_skrot TEXT, numer TEXT, paragraf TEXT
);
CREATE INDEX idx_op_orz     ON orzeczenie_przepisy(orzeczenie_id);
CREATE INDEX idx_op_przepis ON orzeczenie_przepisy(akt_skrot, numer);

CREATE TABLE komentarze (
    id INTEGER PRIMARY KEY, kodeks TEXT, numer_artykulu TEXT, tytul_artykulu TEXT,
    autor TEXT, publikacja TEXT, rok_wydania INTEGER, wydawnictwo TEXT,
    stan_prawny TEXT, kompletnosc TEXT, liczba_znakow INTEGER, tresc TEXT,
    sciezka TEXT, hash TEXT
);
CREATE INDEX idx_kom_przepis ON komentarze(kodeks, numer_artykulu);
CREATE INDEX idx_kom_autor   ON komentarze(autor);

CREATE TABLE linie (
    id INTEGER PRIMARY KEY, tytul TEXT, autor TEXT, publikator TEXT, rok INTEGER,
    status TEXT, dziedzina TEXT, zagadnienie TEXT, liczba_pogladow INTEGER,
    liczba_cytowanych INTEGER, tresc TEXT, sciezka TEXT
);
CREATE TABLE linia_orzeczenia (
    linia_id INTEGER, sygnatura TEXT, lex_nr TEXT
);
CREATE INDEX idx_lo_linia ON linia_orzeczenia(linia_id);
CREATE INDEX idx_lo_sygn  ON linia_orzeczenia(sygnatura);

-- Warstwa pojęciowa (LSA) — wypełniana przez lex_semantyka.py
CREATE TABLE semantyka_model   (klucz TEXT, dane BLOB);
CREATE TABLE semantyka_wektory (typ TEXT, ref_id INTEGER, vec BLOB);
CREATE INDEX idx_sw ON semantyka_wektory(typ, ref_id);
```

Indeksy pełnotekstowe FTS5 (external content) tworzone są osobno — zob. §2; odsyłają do tabel bazowych po `rowid` i nie duplikują treści.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
