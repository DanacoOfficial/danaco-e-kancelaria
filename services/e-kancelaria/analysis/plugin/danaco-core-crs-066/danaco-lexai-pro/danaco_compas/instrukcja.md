<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# DanacoCompas — mapowanie akt sprawy (BOOTSTRAP / DELTA)

**Drugi moduł** w łańcuchu — wywoływany po DanacoBrief gdy tryb pracy to `BOOTSTRAP` (pierwsza analiza akt) lub `DELTA` (aktualizacja istniejącej mapy o nowe dokumenty).

## Cel modułu

Zbudować **kompletną mapę akt sprawy** — analityczną bazę amunicji procesowej. Cztery produkty:

1. **Tabela COVERAGE** — inwentarz wszystkich dokumentów akt z klasyfikacją RDZEŃ/TŁO + kluczowymi faktami + potencjałem procesowym
2. **Macierz twardych danych** — kwoty, daty, podmioty, sygnatury powiązane wyciągnięte z dokumentów
3. **Oś chronologiczna** — uporządkowane zdarzenia od najwcześniejszych
4. **Rejestr niespójności** — konflikty między dokumentami (różne daty, różne kwoty, sprzeczne zeznania)

## Format tabeli COVERAGE — wymagany przez `compas.py`

Każdy dokument to dict z polami:

```python
{
    "doc_id": "D-01",                              # WYMAGANE, format D-XX
    "nazwa": "Akt oskarżenia II K 1329/24",        # WYMAGANE
    "data": "25.10.2024",                          # opcjonalne
    "strona": "Prokuratura",                       # opcjonalne (kto sporządził)
    "rola": "RDZEŃ",                               # WYMAGANE: RDZEŃ | TŁO | POMOCNICZE
    "kluczowe_fakty": "Zarzut art. 300 §2 k.k. + art. 12 §1 k.k.; 74 tytuły wyk.; 20 308,57 zł zaległości; rachunek matki nr 31 1050 1083...",  # WYMAGANE, ≥20 znaków
    "potencjal_procesowy": "Podstawa zarzutu — materiał do dekonstrukcji"  # opcjonalne
}
```

## TWARDE wymuszenia — `--force` NIE pomaga

`compas.py` zwraca `CompasError` gdy:

- ❌ Lista dokumentów pusta
- ❌ Dokument bez `doc_id`, `nazwa`, `rola` lub `kluczowe_fakty`
- ❌ Rola spoza `{RDZEŃ, TŁO, POMOCNICZE}`
- ❌ `doc_id` niezgodny ze wzorem `D-XX`
- ❌ `kluczowe_fakty` krótsze niż 20 znaków (musi być substancja, nie etykieta)
- ❌ Duplikaty `doc_id`
- ❌ **Żaden dokument nie ma roli RDZEŃ** (każda sprawa ma fundament)
- ❌ Nagłówek sprawy nie istnieje (Brief nie wykonany)

## ŚREDNIE wymuszenia — `--force` możliwy

- ⚠ Mniej niż 2 dokumenty (zwykle to znak że pominęliśmy pliki w uploads/)
- ⚠ Brak macierzy twardych danych
- ⚠ Brak osi chronologicznej

## Wymóg odczytu pełnych dokumentów

Operator (LLM) **musi przeczytać każdy dokument w pełni** zanim wpisze go do COVERAGE. Nie skrót, nie pierwsza strona, nie tytuł — **pełna treść**. Inaczej `kluczowe_fakty` będą puste albo etykietowe i wymuszenie 20 znaków je odrzuci.

W praktyce: pliki przychodzą do `/mnt/user-data/uploads/`. LLM otwiera każdy:
- PDF — przez `pdfplumber.open()` lub view tool
- DOCX — przez `python-docx` lub view tool  
- Skan/obraz — przez DanacoOCR (`danaco-tools/danaco-ocr/ocr.py`) lub ręcznie

## Po Compas zapisane w vault

```python
dokumenty:                    { lista, liczba, liczba_rdzen, liczba_tlo }
macierz_twardych_danych:      { kwoty, daty, podmioty, sygnatury_powiazane, ... }
os_chronologiczna:            { zdarzenia, liczba }
rejestr_niespojnosci:         { niespojnosci, liczba }
_meta_etap:                   "COMPAS_OK → ANALIZA / PISMO"
_meta_numer_punktu_kontrolnego: 2
checkpoint:                   "po-bootstrap"
```

## Łańcuch wywołań

```
workflow.py → DanacoCompas
  └─ compas.py uruchamia uruchom_compas(root, sygnatura, dokumenty, ...)
       ├─ DanacoIndex.load('naglowek_sprawy')          # sprawdza Brief
       ├─ waliduj_dokumenty(dokumenty)                 # twarde wymuszenia
       ├─ DanacoIndex.save('dokumenty', ...)           # zapis COVERAGE
       ├─ DanacoIndex.save('macierz_twardych_danych')  # gdy podane
       ├─ DanacoIndex.save('os_chronologiczna')         # gdy podane
       ├─ DanacoIndex.save('rejestr_niespojnosci')      # gdy podane
       ├─ DanacoIndex.checkpoint('po-bootstrap')
       └─ zwraca: nastepny_modul → DanacoRatio
```

## Materiał historyczny

Implementacja korzysta ze skryptów `skrypty/inwentaryzacja.py`, `skrypty/scalanie_delta.py` i `skrypty/dopasowanie_twierdzen.py` egzekwujących dyscyplinę przez kod (a nie przez sugestie tekstowe).

## Następny krok

Po pomyślnym wykonaniu Compas — **wracaj do `workflow.py`**, który wskaże następny moduł (`DanacoRatio`). Cały pipeline: Brief → Compas → Ratio → Draft → Audit.

---

## ROZSZERZENIE JAKOŚCIOWE — Głęboka korelacja krossdokumentowa i argumenty nieoczywiste

### Trzy obowiązkowe operacje korelacyjne (po Przebiegu 3)

**Operacja A — Entity tracking (śledzenie twierdzeń podmiotów):**
Dla każdej osoby, spółki i organu z akt DanacoCompas buduje rejestr: co podmiot X twierdził w D-01, co w D-03, co wynika z D-07. Każda rozbieżność między oświadczeniami tego samego podmiotu złożonymi w różnych dokumentach lub na różnych etapach postępowania = materiał do zarzutu *venire contra factum proprium* albo do podważenia wiarygodności procesowej. Format wpisu:
```
PODMIOT: [nazwa]
D-01 (data): "[cytat twierdzenia verbatim]"
D-03 (data): "[cytat twierdzenia verbatim]"
ROZBIEŻNOŚĆ: [opis konfliktu]
UŻYCIE PROCESOWE: [typ zarzutu / argument]
```

**Operacja B — Timeline as proof (sekwencja temporalna jako dowód):**
Oś czasu z dokładnością co do dnia; każdy punkt z dokumentem źródłowym. Chronologia ujawnia: okno świadomości strony (kiedy wiedziała lub powinna wiedzieć), moment zaniechania wymaganego działania, zmianę stanowiska po niekorzystnym zdarzeniu. Milczenie, opóźnienie lub zmiana narracji nabierają znaczenia procesowego wyłącznie w sekwencji — nie w izolacji.

**Operacja C — Cross-statement impeachment (krzyżowe obciążenie twierdzeń):**
Twierdzenie z odpowiedzi na pozew zestawiane z korespondencją przedprocesową, zeznaniami świadków, treścią umowy i zachowaniem w toku stosunku prawnego. Szukaj formuły:
> *„W piśmie z dnia X pozwany twierdził [Y], tymczasem z dokumentu D-03 wynika [Z], co wyklucza prawdziwość twierdzenia Y, albowiem..."*

### Siedem kategorii argumentów nieoczywistych — lista kontrolna

DanacoCompas identyfikuje i taguje potencjał dla każdej kategorii. Weryfikacja: obowiązkowa przed zamknięciem mapy akt.

| Kat. | Typ | Wzorzec identyfikacji |
|---|---|---|
| N-1 | Zachowanie strony jako dowód | Milczenie na wezwanie · opóźnienie · zmiana stanowiska po zdarzeniu niekorzystnym |
| N-2 | Luka dowodowa przeciwnika | Brak dowodu oczekiwanego w profesjonalnym obrocie → *onus probandi* art. 6 KC + domniemanie faktyczne art. 231 KPC |
| N-3 | Wewnętrzna sprzeczność pism | Rozbieżność dat/kwot/zakresu między pismem inicjującym, odpowiedzią, apelacją, korespondencją |
| N-4 | Błąd kwalifikacyjny sądu I inst. | Subsumpcja pod błędny przepis → zarzut naruszenia prawa materialnego niezależny od błędów faktycznych |
| N-5 | Argument systemowy / celowościowy | *Ratio legis* normy głównej; *a absurdo* od wykładni przeciwnika; kolizja *lex specialis / lex posterior* |
| N-6 | Nadużycie prawa procesowego | Instrumentalne żądania dowodowe, celowe przedłużanie → art. 3 KPC, art. 103 KPC |
| N-7 | *Venire contra factum proprium* | Strona wywołała uzasadnione przekonanie, następnie się wycofała → art. 5 KC |

Dla każdej zidentyfikowanej kategorii — wpis w rejestrze argumentów z gotową formułą procesową przekazaną do DanacoRatio.

### Nowe wymuszenie w compas.py — do implementacji

```python
# Dodać do _waliduj_kompletnosc() po Przebiegu 3:
if not vault.get("korelacja_entity_tracking"):
    raise CompasError("KORELACJA_BRAK: entity tracking nie wykonany")
if not vault.get("korelacja_timeline"):
    raise CompasError("KORELACJA_BRAK: timeline as proof nie wykonany")
if not vault.get("argumenty_nieoczywiste_sprawdzone"):
    raise CompasError("ARGUMENTY_N_BRAK: lista 7 kategorii nie zweryfikowana")
```
