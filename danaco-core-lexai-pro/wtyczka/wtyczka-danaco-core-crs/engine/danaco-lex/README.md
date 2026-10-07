---
name: danaco-lex-readme
description: >-
  Przewodnik po pakiecie Danaco LEX — lokalnej bazie prawa polskiego (lex.db,
  SQLite, ok. 177 MB): 56 aktów, 18058 jednostek, 4300 orzeczeń, 768
  komentarzy, 23188 wektorów. Opisuje trzy warstwy wyszukiwania (dokładna,
  morfologiczna, pojęciowa LSA), narzędzie LexNavigator, mapę plików pakietu
  oraz zasadę antyhalucynacyjną: żaden cytat bez wpisu w LEX_TRACE, egzekwowane
  bramkami 3 i 8. Wskazuje też, gdzie szukać stanu aktualności bazy
  (AKTUALNOSC.md) i historii wersji (CHANGELOG.md).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Danaco LEX — baza prawna systemu Danaco Core CRS

To jest autorytet prawnoźródłowy ekosystemu Danaco Core CRS: jedna, samodzielna baza prawa polskiego, z której nasz silnik czerpie każdy przepis, każdą sygnaturę i każdy pogląd doktryny. Baza jest **wbudowana i lokalna** — działa bez dostępu do sieci, deterministycznie, a każde sięgnięcie po prawo zostawia ślad w rejestrze prowenancji. To nie jest indeks do przeszukiwania „na zewnątrz"; to kontrolowana warstwa, przez którą — i wyłącznie przez którą — prawo wchodzi do rozumowania.

## Co tu jest

| Plik | Rola |
|---|---|
| `lex.db` | baza SQLite (≈ 177 MB): tabele relacyjne + indeksy pełnotekstowe + warstwa pojęciowa |
| `lex_query.py` | **interfejs zapytań** — klasa `LexNavigator` z LEX_TRACE; tego używa silnik i komponent DanacoLex |
| `lex_semantyka.py` | warstwa pojęciowa (model LSA, 200 wymiarów) |
| `lex_morfologia.py` | stemmer języka polskiego (recall fleksyjny) |
| `zbuduj_lex_db.py` | builder bazy z korpusu (odbudowa przy zmianie źródeł) |
| `verify_lex.py` | **weryfikator integralności i stanu** (SHA-256 vs `MANIFEST.json`, liczby rekordów) |
| `lex_aktualnosc.py` | nadzór aktualności bazy + kontrakt ingestu (prowenancja nowego materiału) |
| `MANIFEST.json` | sumy kontrolne i rozmiary plików pakietu |
| `LEX.md` | specyfikacja bazy (zawartość, warstwy, narzędzia, wierność cytatu) |
| `SCHEMAT.md` | schemat tabel i indeksów + referencyjny SQL |
| `GAPY_LEX.md` | wykaz luk treściowych i procedura dołożenia aktu |
| `INSTRUKCJA.md` | jak korzystać, weryfikować, odbudowywać i rozszerzać bazę |
| `CHANGELOG.md` | historia bazy |
| `ARCHITEKTURA.md` | **dokumentacja techniczna** — budowa, warstwy, model danych, LSA, prowenancja, integralność |
| `API.md` | **odniesienie API** — metody `LexNavigator` i narzędzia `lex_*` (sygnatury, zwroty, przykłady) |
| `KOMPETENCJE.md` | **dokumentacja kompetencyjna** — granice, gwarancje, rola w systemie |
| `WYSZUKIWANIE.md` | metodyka trzech warstw — którą warstwą, kiedy i dlaczego |
| `AKTUALNOSC.md` | nadzór aktualności i kontrakt ingestu — dokumentacja `lex_aktualnosc.py` |

## Zawartość (stan liczony na żywo)

56 aktów · 18 058 jednostek redakcyjnych (artykuły i paragrafy) · 4 300 orzeczeń · 3 618 powiązań orzeczenie→przepis · 768 komentarzy doktrynalnych · 62 linie orzecznicze · 23 188 wektorów pojęciowych. Pokrycie powiązań orzeczenie→przepis ≈ 99,4%; wykaz braków prowadzi `GAPY_LEX.md`. Liczby sprawdzisz w każdej chwili: `python3 verify_lex.py --stan`.

## Trzy warstwy wyszukiwania

Wszystkie lokalne, deterministyczne, bez sieci. **Dokładna** (pełny tekst, ranking BM25) — precyzja i odczyt po kluczu. **Morfologiczna** (trigram + stemmer) — odmiana fleksyjna (*oszustwo ↔ oszustwa ↔ oszustwem*). **Pojęciowa** (model LSA) — sens mimo odmiennego słownictwa. Scalanie trzech warstw realizuje `LexNavigator`, nie surowy SQL.

## Jak korzysta z niej silnik

Silnik nie sięga do plików korpusu ani do surowego SQL. Serwer `danaco-core` ładuje bazę raz (`lex_query.LexNavigator(lex.db)`) i udostępnia ją jako narzędzia `lex_*`. Każde wywołanie zapisuje wpis do LEX_TRACE. Szczegóły API i wywołań: `INSTRUKCJA.md`.

**Pełna lista narzędzi `lex_*` — po co sięgać po które (dla modelu wykonującego komponent):**

| Narzędzie | Kiedy sięgnąć | Nie mylić z |
|---|---|---|
| `lex_szukaj` | Masz fakt/twierdzenie, szukasz PASUJĄCYCH przepisów/orzeczeń (3 warstwy: dokładna/morfologiczna/pojęciowa). Punkt startowy typowego wywiadu prawnego. | `lex_pakiet` (masz już KONKRETNY przepis i chcesz jego pełny kontekst) |
| `lex_artykul` | Znasz dokładną jednostkę redakcyjną (np. „art. 471 KC") i chcesz jej brzmienie z prowenancją. | `lex_pakiet` (gdy chcesz PEŁNY pakiet: przepis+orzecznictwo+komentarze, nie sam tekst) |
| `lex_pakiet` | Masz przepis, chcesz KOMPLETNY obraz: brzmienie + orzecznictwo powołujące + komentarze + linie orzecznicze. Podstawowe narzędzie budowy podstawy prawnej. | `lex_artykul` (sam tekst, bez kontekstu wykładni) |
| `lex_komentarz` | Chcesz tezę doktrynalną do KONKRETNEJ, kluczowej normy. | `lex_pakiet` (już zawiera komentarze — użyj osobno tylko gdy dogłębiasz jedną normę) |
| `lex_wzmocnij` | Masz linię/tezę i szukasz DODATKOWEGO autorytetu ją wzmacniającego (np. w `danaco-armata`, `danaco-flow`). | `lex_szukaj` (szukanie od zera, nie wzmacnianie istniejącej linii) |
| `lex_wiernosc_cytatu` | Masz GOTOWY cytat (Twój lub cudzy) i chcesz zweryfikować zgodność 1:1 ze źródłem (bramka 8). WYWOŁAJ PO KAŻDYM cytacie przed eksportem. Jedyne z tej grupy używane w codziennej pracy analitycznej per sprawa. | reszta tabeli poniżej — to narzędzia NADZORU BAZY, nie analizy sprawy |
| `lex_stan` | Sprawdzasz dostępność/spójność CAŁEJ bazy LEX (LEX_TRACE ślad obecny czy pusty) — sonda go/no-go PRZED pracą prawną. Używane przez `danaco-sentinel`. | `lex_aktualnosc` (patrz niżej — inny poziom: cały korpus, nie ta sesja) |

**Narzędzia nadzoru bazy (NIE per-norma, NIE per-sprawa — patrz `AKTUALNOSC.md`):**

| Narzędzie | Co NAPRAWDĘ robi (sygnatura realna, `danaco_server/tools/lex.py`) | Częsty błąd interpretacji |
|---|---|---|
| `lex_aktualnosc` | `(prog_przeglad_dni=180, prog_przestarzaly_dni=365, dzis="")` → raport wieku KAŻDEGO z 56 aktów (AKTUALNY/DO_PRZEGLADU/PRZESTARZALY) względem `wersja_od` CAŁEGO aktu. **Brak parametru normy/artykułu** — nie da się nim sprawdzić JEDNEJ normy. | ❌ NIE jest to R1 (sentinel-temporalny) ani R9 „per norma" opisane w niektórych plikach `components/ratio-group/` — to inny, korpusowy poziom nadzoru. Patrz ostrzeżenie niżej. |
| `lex_manifest` | Odcisk (sha256) stanu CAŁEJ bazy — znacznik synchronizacji dla hosta (np. DanacoHUB). | Nie o integralności PLIKÓW (to `verify_lex.py`/`MANIFEST.json`) — o treści bazy. |
| `lex_synchronizacja_diff` | Porównuje DWA manifesty (poprzedni vs. bieżący) — co się zmieniło w korpusie między wydaniami. | Narzędzie utrzymaniowe (host/CI), nie wywoływane w toku analizy sprawy. |
| `lex_prowenancja_orzeczenia` | **Bramka INGESTU** — waliduje, czy KANDYDAT na nowe orzeczenie (dict z sygnatura/sąd/data/źródło/teza) ma komplet pól, ZANIM mógłby wejść do bazy. Nie dotyczy orzeczeń JUŻ w bazie ani cytatów w piśmie. | ❌ To NIE jest narzędzie do przygotowania cytatu w piśmie do bramki 3 — cytaty JUŻ w bazie waliduje `lex_wiernosc_cytatu`, nie to narzędzie. |

> ⚠️ **ZNANY, NIEROZWIĄZANY PROBLEM ARCHITEKTONICZNY (do wyjaśnienia z właścicielem).**
> Kilka plików `components/ratio-group/` (`danaco-lex`, `danaco-sentinel`, `danaco-subsumpcja`)
> opisuje **R1 SENTINEL-TEMPORALNY** jako obowiązkową kontrolę PER NORMA: „pola obowiązkowe:
> `data_wejscia_w_zycie` · `data_uchylenia` · `nowelizacje[]`" porównywane z `zdarzenie.data`.
> Sprawdziłem: tabela `artykuly` w `lex.db` (zob. `SCHEMAT.md`) **nie ma żadnej z tych kolumn** —
> tylko `id, akt_skrot, numer, oznaczenie, tytul, tekst, pozycja`. Kolumny czasowe
> (`wejscie_w_zycie`, `wersja_od`, `status`) istnieją WYŁĄCZNIE w tabeli `akty` (poziom CAŁEGO
> aktu prawnego, np. cały KC), nie per artykuł/paragraf. Żadne narzędzie `lex_*` (w tym
> `lex_aktualnosc` powyżej) nie zwraca per-normowej daty wejścia w życie/uchylenia.
> **Skutek:** model wykonujący R1 „per normę" nie ma z czego wziąć tych danych bez zgadywania
> (dokładnie to, czemu ma zapobiegać zasada antyhalucynacyjna). Do rozstrzygnięcia z
> właścicielem: (a) rozbudować `artykuly` o kolumny per-artykułowe wejścia w życie/uchylenia
> i odpowiednie narzędzie `lex_*`, (b) świadomie ograniczyć R1 do poziomu CAŁEGO aktu
> (`akty.wejscie_w_zycie`/`wersja_od` — gorsza precyzja, ale realna), albo (c) usunąć/przeformułować
> R1 jako kontrolę jakościową bez twardych pól, jeśli precyzja per-norma nie jest dziś osiągalna.

## Zasada antyhalucynacyjna

Każde stanowisko prawne musi być poprzedzone rzeczywistym wywołaniem narzędzia bazy. Cytat bez wpisu w rejestrze prowenancji jest wykrywany i blokowany w bramce 3; wierność cytatu (zgodność tezy pisma z tezą orzeczenia) kontroluje bramka 8 (`lex_wiernosc_cytatu`). Gdy baza nie zawiera komentarza do przepisu, system odnotowuje to wprost — nie uzupełnia doktryny z pamięci.

## Integralność

Pakiet jest samosprawdzalny. `python3 verify_lex.py` porównuje wszystkie pliki z `MANIFEST.json`; po świadomej zmianie treści odśwież manifest: `python3 verify_lex.py --aktualizuj`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
