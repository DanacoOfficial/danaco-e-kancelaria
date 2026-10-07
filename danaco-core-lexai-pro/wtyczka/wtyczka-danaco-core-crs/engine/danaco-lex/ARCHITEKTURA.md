---
name: danaco-lex-architektura
description: >-
  Specyfikacja techniczna bazy Danaco LEX: trzy fazy życia danych (budowa offline,
  zapytanie leniwe przez LexNavigator, ciągła prowenancja LEX_TRACE). Opisuje
  parser jednostek redakcyjnych (Art. N. i § N.), rozwiązywanie odwołań
  orzeczenie-przepis (99,4% skuteczności), siedem tabel relacyjnych, warstwę
  FTS5 dokładną (BM25) i morfologiczną (trigram), warstwę pojęciową LSA (SVD,
  K=200, 23188 wektorów), rejestr prowenancji zasilający bramki 3 i 8 oraz
  samosprawdzalność przez verify_lex.py.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Danaco LEX — architektura techniczna

Pełna specyfikacja techniczna bazy prawnej Danaco LEX — warstwy kontrolowanej, przez którą prawo wchodzi do rozumowania systemu Danaco Core CRS. Dokument opisuje, **z czego baza jest zbudowana, jak jest budowana, jak przechowuje wiedzę i jak ją zwraca** — od korpusu źródłowego, przez trzy warstwy wyszukiwania, po rejestr prowenancji i samokontrolę integralności. Adresat: osoba utrzymująca, audytująca lub rozszerzająca bazę; programista silnika; recenzent techniczny.

Zasada nadrzędna całej architektury: **determinizm i sprawdzalność**. Każdy rekord ma ścieżkę źródłową i — gdy dostępny — skrót treści, więc każdy cytat zwrócony z bazy rozwiązuje się do realnego pliku korpusu. Baza działa **lokalnie i bez sieci**; nie ma w niej wywołań zewnętrznych, modeli pobieranych zdalnie ani źródeł, których nie da się wskazać palcem.

---

## 1. Widok z lotu ptaka — trzy fazy życia danych

Wiedza prawna przechodzi przez bazę w trzech rozłącznych fazach, z których każda ma własne narzędzie i własny moment wykonania:

```
╔══════════════════════════ FAZA BUDOWY (raz, offline) ══════════════════════════╗
║                                                                                 ║
║   KORPUS Danaco LEX  (pliki .md + front-matter YAML)                             ║
║   ├─ przepisy/          → akty + artykuły   (parser „Art. N." | „§ N.")         ║
║   ├─ orzecznictwo/      → orzeczenia + cross-ref (parsuj_odwolanie, ALIASY)     ║
║   ├─ komentarze/        → komentarze doktrynalne                                ║
║   └─ linie_orzecznicze/ → linie + linia↔orzeczenie                              ║
║          │                                                                      ║
║          │  zbuduj_lex_db.py   (parsowanie, normalizacja, cross-reference)      ║
║          ▼                                                                      ║
║   ┌──────────────────────────── lex.db (SQLite, ≈ 177 MB) ───────────────────┐  ║
║   │ TABELE RELACYJNE                                                          │  ║
║   │   akty(56) · artykuly(18 058) · orzeczenia(4 300)                         │  ║
║   │   orzeczenie_przepisy(3 618 ⟶ 99,4%) · komentarze(768)                    │  ║
║   │   linie(62) · linia_orzeczenia(1 372)                                     │  ║
║   │ ── INDEKSY DOKŁADNE   FTS5 unicode61 remove_diacritics + BM25 ważony      │  ║
║   │      fts_artykuly · fts_orzeczenia · fts_komentarze · fts_linie           │  ║
║   │ ── INDEKSY MORFOLOG.  FTS5 trigram (recall fleksyjny, stemmer wspólny)    │  ║
║   │      fts_*_tri  ←──────────────  lex_morfologia.stem_pl  (budowa=zapytanie)│  ║
║   │ ── WARSTWA POJĘCIOWA  LSA: TF-IDF + randomized SVD (K=200, V=20 006)      │  ║
║   │      semantyka_model(U,idf,vocab,meta) · semantyka_wektory(23 188)        │  ║
║   │                                  ▲                                        │  ║
║   └──────────────────────────────────┼────────────────────────────────────────┘  ║
║                                       │  lex_semantyka.py  (dolicza wektory)    ║
║                                                                                 ║
║   verify_lex.py + MANIFEST.json  ──  SHA-256 wszystkich plików (integralność)   ║
╚═════════════════════════════════════════════════════════════════════════════════╝
                                       │
        ┌══════════════ FAZA ZAPYTANIA (w czasie pracy, leniwie) ══════════════┐
        │   lex_query.LexNavigator(lex.db)   — jedyny interfejs nad bazą       │
        │        scala 3 warstwy:                                              │
        │        DOKŁADNA ──► (gdy < limit) ──► MORFOLOGICZNA ──┐              │
        │        POJĘCIOWA ───────────────────────────────────┐│              │
        │                                                     ▼▼              │
        │   metody:  pokaz_artykul · pokaz_komentarz · wzmocnij · znajdz_linie │
        │            szukaj · szukaj_pojeciowo · pakiet · wiernosc_cytatu      │
        │                              │                                       │
        │   serwer danaco-core  ──►  narzędzia lex_*  ──►  komponent DanacoLex │
        │   (lex_artykul · lex_komentarz · lex_wzmocnij · lex_szukaj ·         │
        │    lex_pakiet · lex_wiernosc_cytatu · lex_stan)                      │
        └═════════════════════════════════════════════════════════════════════┘
                                       │
        ┌══════════════ FAZA PROWENANCJI (ciągła, nieobejściowa) ═════════════┐
        │   każde wywołanie ──► wpis LEX_TRACE {metoda,argument,warstwa,       │
        │                                       liczba,zrodla,ms}              │
        │            ▼                                   ▼                     │
        │   Audit Gate 3 (prowenancja)          Audit Gate 8 (wierność        │
        │   cytat bez wpisu = BLOK              cytatu: ≥0,5 / 0,3 / <0,3)     │
        └═════════════════════════════════════════════════════════════════════┘

        ┌══════════════ WARSTWA NADZORU (poza ścieżką zapytań, read-only) ════┐
        │   lex_aktualnosc.py:  raport_aktualnosci (wiek per akt) ·           │
        │   manifest_bazy (odcisk) · diff_manifestow ·                        │
        │   waliduj_prowenancje_orzeczenia (kontrakt ingestu — Gate 3 u źródła)│
        │   [AKTUALIZACJA] te 4 funkcje SĄ dziś dodatkowo owinięte jako       │
        │   narzędzia lex_* (lex_aktualnosc/lex_manifest/lex_synchronizacja_  │
        │   diff/lex_prowenancja_orzeczenia, danaco_server/tools/lex.py) —    │
        │   diagram wyżej i AKTUALNOSC.md §6 nie są już w 100% aktualne co do │
        │   „poza ścieżką zapytań". Szczegóły i ostrzeżenie o R1: README.md.  │
        └═════════════════════════════════════════════════════════════════════┘
```

Rozdział tych faz jest celowy. **Budowa** jest droga obliczeniowo (parsowanie korpusu, indeksowanie pełnotekstowe, rozkład SVD) i wykonuje się raz — przy zmianie źródeł. **Zapytanie** jest tanie i wielokrotne — odczyt z gotowych indeksów; trzy warstwy scala wyłącznie `LexNavigator` (warstwa morfologiczna dokłada się do dokładnej przy niedoborze trafień, pojęciowa biegnie równolegle). **Prowenancja** towarzyszy każdemu zapytaniu i nie da się jej pominąć: jest wpięta w sam interfejs nawigatora, nie dołożona obok. **Nadzór** (`lex_aktualnosc.py`) działa z boku, tylko do odczytu — pilnuje wieku źródeł i strzeże wejścia do bazy, nie ingerując w samą ścieżkę zapytań.

---

## 2. Faza budowy — `zbuduj_lex_db.py`

Builder przekształca korpus Danaco LEX (katalog plików `.md` z front-matterem YAML) w jedną, indeksowaną bazę `lex.db`. Zastępuje wcześniejszy lookup po słownikach JSON realną wyszukiwarką relacyjno-pełnotekstową.

### 2.1 Wejście — struktura korpusu

Builder oczekuje katalogu źródłowego o czterech podkatalogach, z których każdy karmi inną grupę tabel:

| Podkatalog | Zasila | Klucz rozpoznania rekordu |
|---|---|---|
| `przepisy/` | `akty`, `artykuly` | front-matter z `skrot`; jednostki „Art. N." lub „§ N." w treści |
| `orzecznictwo/` | `orzeczenia`, `orzeczenie_przepisy` | `typ: orzeczenie` lub obecność `sygnatura` |
| `komentarze/` | `komentarze` | obecność `numer_artykulu` lub `kodeks` |
| `linie_orzecznicze/` | `linie`, `linia_orzeczenia` | `typ: linia_orzecznicza` lub obecność `zagadnienie` |

Każdy plik to dokument Markdown poprzedzony blokiem YAML (`---` … `---`). Funkcja `czytaj_frontmatter` rozdziela metadane od treści; brak poprawnego YAML nie wywraca budowy — rekord powstaje z samej treści.

### 2.2 Parser jednostek redakcyjnych — dwie struktury

Akty prawne mają w polskiej legislacji dwie odmienne struktury numeracji, i builder obsługuje obie:

- **struktura „Art. N."** — ustawy i kodeksy; wzorzec `_RE_ART` (`^Art.\s+(\d+[a-z]?)`). Oznaczenie jednostki: `art. N SKRÓT`.
- **struktura „§ N."** — rozporządzenia i regulaminy; wzorzec `_RE_PAR` (`^§\s+(\d+[a-z]?)`). Oznaczenie jednostki: `§ N SKRÓT`.

Dla danego aktu builder najpierw próbuje „Art. N."; jeśli nie znajdzie żadnej jednostki, przełącza się na „§ N.". To rozróżnienie odzyskało cztery wcześniej puste akty (Regulamin urzędowania sądów powszechnych — 449 §, Regulamin prokuratury — 445 §, dwa regulaminy skargowe — 14 i 12 §): w poprzedniej wersji buildera, rozpoznającej wyłącznie „Art. N.", ich treść ginęła w całości.

Treść jednostki to wycinek korpusu od początku jednego dopasowania do początku następnego — dzięki czemu paragrafy, ustępy, punkty i litery danego artykułu pozostają razem, w jednym rekordzie `artykuly`.

### 2.3 Rozwiązywanie odwołań — cross-reference orzeczenie→przepis

Najtrudniejsza część budowy. Każde orzeczenie w korpusie niesie w YAML listę `powolane_przepisy` — surowe odwołania w języku naturalnym (np. `art. 100 § 2 pkt 4 k.p.`). Funkcja `parsuj_odwolanie` rozkłada takie odwołanie na trzy elementy:

1. **numer artykułu** — `art.?\s*(\d+[a-z]?)` (obsługuje numery z literą, np. 286a);
2. **paragraf** — `§\s*(\d+[a-z]?)` (opcjonalny);
3. **akt** — wykrywany **gdziekolwiek** w odwołaniu, odpornie na wtrącenia (`pkt`, `ust`, `lit`, `zd`), przez regex wszystkich aliasów; przy wielu trafieniach akt to zwykle ostatni token.

Normalizację skrótów prowadzi mapa `ALIASY_AKTOW` (`k.p.k.` → `KPK`, `k.c.` → `KC` itd.), w tym aliasy aktów obecnych w bazie pod innym skrótem (domknięcie odwołań krzyżowych) oraz akty energetyki dołożone w bieżącej rundzie. Rozwiązanie wpisuje się do `orzeczenie_przepisy(orzeczenie_id, surowy, akt_skrot, numer, paragraf)` — z zachowaniem **surowego** odwołania obok rozłożonego, co pozwala później zdiagnozować każde niedopasowanie. Skuteczność rozwiązania: **3 595 z 3 618 powiązań (≈ 99,4%)**; 23 powiązania osierocone wskazują dziewięć aktów spoza bazy (wykaz: `GAPY_LEX.md`).

### 2.4 Kanoniczna dziedzina z kodu sygnatury

Etykiety dziedziny w korpusie (ze ścieżki katalogu lub YAML) bywają błędne — apelacja karna „AKa" trafiała do `cywilne`, kasacja cywilna „CSKP" do `karne`. Builder traktuje **kod repertorium z sygnatury** jako autorytatywniejszy: funkcja `dziedzina_z_sygnatury` odczytuje symbol izby/wydziału (np. `II USKP 107/24` → `ubezpieczen`), z mapą kodów dwuliterowych (`ACa`, `AKa`, `AUa`, `APa`, `AGa`…) i regułą pierwszej litery jako fallbackiem (`C`→cywilne, `K`→karne, `P`→pracy, `U`→ubezpieczeń, `G`→gospodarcze…). Dziedzina źródłowa z korpusu zostaje zachowana osobno (`dziedzina_zrodlowa`) — do diagnostyki rozbieżności.

### 2.5 Wycięcie tezy

Funkcja `wytnij_teze` izoluje samą tezę orzeczenia (sekcja po `## Teza`/`## Tezy`), pomijając nagłówek dokumentu (sygnatura, `**LEX nr**`, `**Data**`). To istotne dla jakości warstwy pojęciowej: model semantyczny uczy się **na tezach**, nie na metadanych — dzięki czemu wektor orzeczenia oddaje jego myśl prawną, a nie szum nagłówka.

### 2.6 Wynik budowy

Po przejściu czterech podkatalogów builder populuje tabele FTS5 z tabel bazowych (sekcja 4), wykonuje `PRAGMA optimize` i `VACUUM`, i zwraca podsumowanie liczbowe. Wszystko deterministyczne: ta sama wejściowa zawartość korpusu daje bit w bit tę samą bazę.

---

## 3. Model danych — tabele relacyjne

Siedem tabel relacyjnych tworzy szkielet wiedzy. Pełny SQL i indeksy: `SCHEMAT.md`; tutaj — sens i relacje.

| Tabela | Liczność | Rola |
|---|---|---|
| `akty` | 56 | nagłówek aktu: skrót, nazwa, dziedzina, publikator, daty, status, wersja |
| `artykuly` | 18 058 | jednostka redakcyjna (artykuł lub paragraf): oznaczenie, tytuł, pełny tekst. **BRAK kolumn czasowych** (data wejścia w życie/uchylenia per artykuł) — te istnieją tylko w `akty`, na poziomie całego aktu. Zob. ostrzeżenie R1 w `README.md`. |
| `orzeczenia` | 4 300 | orzeczenie: sygnatura, sąd, dziedzina, data, nr LEX, tytuł, teza, ścieżka, hash |
| `orzeczenie_przepisy` | 3 618 | most orzeczenie→przepis (surowy + rozłożony: akt, numer, paragraf) |
| `komentarze` | 768 | komentarz doktrynalny do przepisu: autor, publikacja, stan prawny, treść |
| `linie` | 62 | linia orzecznicza: zagadnienie, autor, liczba cytowanych, treść |
| `linia_orzeczenia` | 1 372 | most linia→orzeczenie (sygnatura + nr LEX) |

Struktura sądów w bazie: SN — 2 460, SA — 1 839, SO — 1. Rozkład dziedzin orzeczeń: cywilne 1 903, karne 1 728, ubezpieczeń 319, pracy 123, dyscyplinarne 98, zagadnienia prawne 86, gospodarcze 26, kontrola nadzwyczajna 17. Najgęściej pokryte akty (liczba jednostek): KPC 2 132, KC 1 309, KPK 1 010, KSH 955, OP 839, Prawo upadłościowe 702, KP 559. Komentarze koncentrują się w trzech wielkich źródłach: Świecki (red.) KPK — 396, Przybysz KPA — 226, Piaskowska (red.) KPC — 99.

Klucze relacji są **miękkie** (po `akt_skrot`+`numer`, nie po sztywnym `FOREIGN KEY` do `artykuly`) — celowo: orzeczenie może powołać przepis aktu jeszcze niewprowadzonego do bazy, a osierocone powiązanie ma pozostać widoczne (do uzupełnienia), nie zniknąć przy wstawianiu. To właśnie te 23 osierocone powiązania prowadzi `GAPY_LEX.md`.

---

## 4. Warstwa dokładna i morfologiczna — FTS5

Obie warstwy tekstowe to wirtualne tabele SQLite FTS5 w trybie **external content** (`content='…'`, `content_rowid='id'`) — indeks nie duplikuje treści, lecz odsyła do tabeli bazowej po `rowid`, co oszczędza miejsce i utrzymuje spójność.

### 4.1 Warstwa dokładna — unicode61 + BM25

Cztery tabele (`fts_artykuly`, `fts_orzeczenia`, `fts_komentarze`, `fts_linie`) z tokenizerem `unicode61 remove_diacritics 2` — odporność na znaki diakrytyczne (zapytanie „zazalenie" trafia w „zażalenie"). Ranking trafności to **BM25 z wagami kolumn** dobranymi pod rolę pola:

- orzeczenia `bm25(…, 1.0, 2.0, 6.0)` — **teza** (waga 6) dominuje nad tytułem (2) i sygnaturą (1);
- artykuły `bm25(…, 3.0, 4.0, 2.0)` — **tytuł** jednostki (4) i oznaczenie (3) ponad samym tekstem (2);
- komentarze `bm25(…, 2.0, 1.0, 5.0)` — **treść** (5) ponad tytułem (2) i autorem (1).

Wagi te są wyborem redakcyjnym: w orzeczeniu szukamy myśli (teza), w artykule często sięgamy po klucz (oznaczenie/tytuł), w komentarzu liczy się wywód (treść).

### 4.2 Warstwa morfologiczna — trigram + stemmer

Cztery tabele „`_tri`" z tokenizerem `trigram` indeksują pole nośne treści (tekst artykułu, teza orzeczenia, treść komentarza/linii). Trigram dzieli tekst na trójznakowe podciągi, co daje **recall fleksyjny** mimo polskiej odmiany. Sprzęgnięcie z zapytaniem zapewnia **wspólny stemmer** `lex_morfologia.stem_pl`, używany **identycznie** przy budowie i przy zapytaniu — to gwarantuje, że „oszustwo" i „oszustwa" trafiają na ten sam rdzeń.

Stemmer jest **regułowy i konserwatywny** (nie pełny lematyzator): lista sufiksów fleksyjnych od najdłuższych, z ochroną `MIN_RDZEN = 4` (nie skraca rdzenia poniżej czterech znaków, by nie sklejać niespokrewnionych słów). Świadomy wybór: warstwa dokładna stoi obok, więc nadmierny stemming nie psuje precyzji — morfologia tylko dokłada trafienia, nie odbiera ich. Zapytanie trigramowe składa funkcja `_fraza_trigram`: tnie słowa do rdzenia, pomija krótsze niż trzy znaki i łączy je operatorem `AND`.

---

## 5. Warstwa pojęciowa — `lex_semantyka.py` (LSA)

Trzecia warstwa odpowiada na sens niezależnie od słownictwa: opis „działanie w celu osiągnięcia korzyści majątkowej przez wprowadzenie w błąd" prowadzi do orzeczeń o art. 286 KK, choć nie pada słowo „oszustwo". To **klasyczna semantyka latentna (LSA)**, nie neuronowe embeddingi — w całości offline, deterministyczna, bez modeli pobieranych z sieci.

### 5.1 Proces budowy wektorów

1. **Tokenizacja na rdzenie** — `tokenizuj` przepuszcza treść przez ten sam `stem_pl`, odrzuca tokeny krótsze niż 3 znaki, liczby i listę stop-słów. Sprzęga to warstwę pojęciową z morfologiczną na poziomie rdzenia.
2. **Słownik z filtrem** — rdzeń musi wystąpić w co najmniej dwóch dokumentach (`MIN_DF = 2`), górny limit `MAX_VOCAB = 30000` najczęstszych; faktyczny słownik bazy: **V = 20 006** rdzeni.
3. **TF-IDF** — waga log-tf × idf, każdy dokument znormalizowany L2; reprezentacja rzadka (indeksy + wagi per dokument).
4. **Randomized truncated SVD (Halko)** na czystym numpy — macierz term–dokument (V × n_dok) rozkładana bez gęstego materializowania: mnożenia `A·M` i `Aᵀ·M` przez pętlę po dokumentach rzadkich, z dwiema iteracjami potęgowymi dla stabilizacji. Wynik: **K = 200** wymiarów latentnych. Ziarno `SEED = 42` czyni rozkład powtarzalnym.
5. **Zapis do `lex.db`** — `U` (macierz rzutowania zapytań, V × k), `idf`, `vocab`, `meta` w `semantyka_model`; wektory dokumentów (n_dok × k, float32, znormalizowane) w `semantyka_wektory`. Faktyczny stan: **23 188 wektorów**, K = 200, V = 20 006.

### 5.2 Zapytanie pojęciowe

`wektor_zapytania` tokenizuje frazę tym samym stemmerem, buduje wektor TF-IDF w przestrzeni słownika i **rzutuje go macierzą `U`** do przestrzeni latentnej, po czym normalizuje. `szukaj` liczy kosinus między wektorem zapytania a wszystkimi wektorami dokumentów (mnożenie macierzowe), sortuje malejąco i zwraca top-k jako trójki `(typ, ref_id, podobieństwo)`. Każde trafienie niesie `ref_id` realnego rekordu — więc LEX_TRACE pozostaje uczciwy: nawet trafienie pojęciowe rozwiązuje się do konkretnego orzeczenia, komentarza, linii lub artykułu.

Semantyką objęte są cztery typy dokumentów o treści pojęciowej: tezy orzeczeń, treści komentarzy, treści linii oraz teksty artykułów.

---

## 6. Interfejs zapytań — `LexNavigator` i scalanie warstw

Trzy warstwy nie są udostępniane z osobna do produkcji. Scala je **`LexNavigator`** (`lex_query.py`) — cienki interfejs nad `lex.db`, jedyna droga, którą wiedza prawna wychodzi z bazy.

Kluczowy mechanizm scalający jest w `szukaj_tekst`: najpierw warstwa **dokładna** (BM25); jeśli zwróci mniej trafień niż limit, dokłada się warstwę **morfologiczną** (trigram na rdzeniach), z odznaczaniem już widzianych rekordów, a w śladzie prowenancji warstwa zostaje oznaczona jako `dokladna+morfo`. Metoda `szukaj` (hybrydowa) zwraca równolegle listę tekstową i pojęciową — operator (komponent) dostaje oba spojrzenia naraz. Nawigator inicjuje się **leniwie** i wykrywa obecność warstwy pojęciowej (`_ma_semantyke`), więc baza działa również bez doliczonej semantyki (z gracją: zapytanie pojęciowe zwraca pustą listę zamiast błędu).

Metoda **`pakiet`** to mechanizm wymuszający kompletność: jednym wywołaniem zwraca przepis + orzecznictwo powołujące + komentarze + linie — pełny obraz przepisu, nie sam tekst. To podstawowe narzędzie pracy komponentu DanacoLex.

---

## 7. Rejestr prowenancji (LEX_TRACE) — rdzeń antyhalucynacyjny

Prowenancja nie jest dodatkiem — jest wpięta w sam interfejs. **Każda** metoda nawigatora wywołuje prywatne `_trace`, dopisując do `lex_trace` rekord `WpisTrace(metoda, argument, warstwa, liczba, zrodla, ms)`: co pobrano, jakim narzędziem, w której warstwie, ile trafień, z jakich źródeł i w jakim czasie. Ślad jest **per instancja** nawigatora — a ponieważ instancja odpowiada sprawie, prowenancja gromadzi się w obrębie sprawy. Raport zwraca `lex_trace_raport()`.

Konsekwencje dla jakości pisma:

- **Bramka 3 (prowenancja)** — cytat prawny bez poprzedzającego wpisu w LEX_TRACE jest wykrywany i blokowany. Nie da się „dopowiedzieć" przepisu z pamięci: jeśli nie ma śladu wywołania, cytat nie przechodzi.
- **Bramka 8 (wierność cytatu)** — `wiernosc_cytatu` mierzy kosinus między tezą pisma a tezą powoływanego orzeczenia w przestrzeni LSA i klasyfikuje: **wierny ≥ 0,5 · słaby 0,3–0,5 · naciągany < 0,3**. Wykrywa „cytat naciągany" (sygnatura istnieje, ale teza pisma z niej nie wynika). Statusy brzegowe — `BRAK_SEMANTYKI`, `NIE_ZNALEZIONO`, `BRAK_WEKTORA` — są jawne; sygnalizacja wyprzedza, lecz nie zastępuje oceny merytorycznej prowadzącego.

Gdy `pakiet` nie zwróci komentarza do przepisu, system **odnotowuje to wprost** w piśmie, zamiast uzupełniać doktrynę z pamięci. To dopełnienie zasady: brak źródła jest informacją, nie luką do zapełnienia domysłem.

---

## 8. Integralność i determinizm — `verify_lex.py` + `MANIFEST.json`

Pakiet jest **samosprawdzalny**. `MANIFEST.json` trzyma sumy SHA-256 i rozmiary wszystkich plików (łącznie z `lex.db`). `verify_lex.py` porównuje stan rzeczywisty z manifestem i raportuje rozbieżności w trzech kategoriach: `BRAK` (pliku z manifestu nie ma), `DRIFT` (zmieniony hash lub rozmiar), `NIEUJĘTY` (plik w pakiecie spoza manifestu). Tryby:

- `verify_lex.py` — pełna weryfikacja integralności (kod wyjścia 0 = OK, 1 = drift/brak);
- `verify_lex.py --stan` — liczby rekordów liczone wprost z SQLite (sanity bez warstwy pojęciowej), z bazy otwartej w trybie **tylko do odczytu** (`mode=ro`);
- `verify_lex.py --aktualizuj` — przelicza i zapisuje manifest po świadomej zmianie treści.

Determinizm zamyka pętlę: każdy rekord nosi ścieżkę źródłową i — gdy dostępny — hash, więc cytat z LEX_TRACE zawsze rozwiązuje się do realnego pliku korpusu, a manifest potwierdza, że plik bazy jest dokładnie tym, który zbudowano.

---

## 9. Osadzenie w systemie i zależności

Serwer `danaco-core` (lokalny serwer narzędziowy MCP silnika Danaco LexAI Pro) dopina katalog bazy do ścieżki i tworzy **jeden, leniwie inicjowany** nawigator nad `lex.db`, udostępniając go jako rodzinę narzędzi `lex_*` (`lex_artykul`, `lex_komentarz`, `lex_wzmocnij`, `lex_szukaj`, `lex_pakiet`, `lex_wiernosc_cytatu`, `lex_stan`). Komponenty analityczne **nie otwierają bazy samodzielnie** ani nie sięgają do surowego SQL — wołają narzędzia, a te delegują do metod nawigatora. Dostępność bazy raportuje narzędzie `capabilities` (pole `lex_db`). Pełny opis API: `API.md`.

Zależności są minimalne i celowo lokalne: `lex.db`, `verify_lex.py` i warstwy FTS korzystają z wbudowanego `sqlite3` (FTS5) — bez instalacji; warstwa pojęciowa wymaga wyłącznie `numpy`; odbudowa bazy wymaga `PyYAML` i dostępu do katalogu korpusu. Żadna część nie sięga do sieci.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
