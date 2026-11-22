<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# DanacoRatio — silnik analizy prawnej

**Trzeci moduł** w łańcuchu — najszerszy moduł silnika. Realizuje pełną analizę prawną sprawy:
silnik-analizy-prawnej, weryfikacja-przeslanek, subsumpcja, wzorce-rozumowania, macierz-ryzyka, strategia-procesowa, wzmacnianie-argumentow, taktyka-rozprawowa, analiza-kosztowa, analiza-incydentalna, profil-pisma.

## Cel modułu

Z surowego materiału (akta z DanacoCompas + przepisy z Danaco LEX) wyprodukować **gotową strategię procesową** — komplet decyzyjny do napisania pisma:

1. **Subsumpcje** — fakty pod normy (per zarzut/przedmiot)
2. **Rejestr argumentów** — atuty własne, atuty przeciwnika, kontrargumenty
3. **Macierz ryzyka** — kategorie ryzyka procesowego z mitygacjami
4. **PVP A/B/C** — trzy ścieżki wygrywające z oceną
5. **Rekomendacja strategiczna** — wybór ścieżki z uzasadnieniem
6. **Wzmocnienia** — orzecznictwo, doktryna z bazy LEX
7. **Materiał do pisma** — kotwice subsumpcji gotowe do DanacoDraft

## Format wejścia — wymagany przez `ratio.py`

### Subsumpcje (każdy zarzut/przedmiot)

```python
{
    "przedmiot": "Zarzut z art. 300 §2 k.k.",
    "norma_prawna": "art. 300 §2 k.k. w zw. z art. 12 §1 k.k.",
    "fakty": "Oskarżony przelał na konto matki 20 308,57 zł w dniach...",
    "wynik": "Brak znamienia 'udaremnienia/uszczuplenia' — środki finansowe...",
    "zrodla_dokumenty": ["D-01", "D-03"],   # WYMAGANE — kontrola źródłowa
    "norma_orzecznicza": "Wyrok SN z 12.09.2018, V KK 234/18 (linia: bezskuteczność)"  # opcjonalne
}
```

### Rejestr argumentów

```python
{
    "kategoria": "ATUT_WLASNY",  # ATUT_WLASNY | ATUT_PRZECIWNIKA | KONTRARGUMENT | NEUTRALNY
    "tresc": "Brak związku przyczynowego między przelewem a uszczupleniem...",
    "znacznik_dokumentu": "D-01"
}
```

### Macierz ryzyka

```python
{
    "kategoria": "PROCESOWE",   # PROCESOWE | DOWODOWE | PRAWNE | EGZEKUCYJNE | KOSZTOWE | WIZERUNKOWE | RELACYJNE
    "profil": "ŚREDNI",          # NISKI | ŚREDNI | WYSOKI | KRYTYCZNY
    "opis": "Sąd może uznać zarzut przedawnienia za niewystarczający...",
    "mitigacja": "Wzmocnienie wyrokiem SN III KK 521/19 + zarzut alternatywny..."
}
```

### PVP — trzy warianty

```python
{
    "warianty": {
        "A": {
            "teoria_sprawy": "Pełne uniewinnienie — brak znamienia",
            "srodki": ["wniosek dowodowy o opinie biegłego", "kwestionowanie zeznań..."],
            "ocena_ryzyka": "ŚREDNIE — wymaga aktywnej pracy z biegłym",
            "szanse_powodzenia": "60%"
        },
        "B": {
            "teoria_sprawy": "Umorzenie — ne bis in idem",
            "srodki": ["wniosek o umorzenie z art. 17 §1 pkt 7 k.p.k."],
            "ocena_ryzyka": "NISKIE — wyrok SN dający precedens",
            "szanse_powodzenia": "75%"
        },
        "C": {
            "teoria_sprawy": "Łagodzenie wyroku — niska szkodliwość",
            "srodki": ["wniosek o warunkowe umorzenie"],
            "ocena_ryzyka": "WYSOKIE — wymaga przyznania winy",
            "szanse_powodzenia": "40%"
        }
    }
}
```

### Rekomendacja strategiczna

```python
{
    "wybrany_wariant": "B",  # A | B | C
    "uzasadnienie": "Wariant B daje najwyższe szanse i najniższe ryzyko. Precedens SN otwiera drogę do umorzenia bez konieczności dowodzenia braku znamienia."  # ≥30 znaków
}
```

## TWARDE wymuszenia — `--force` NIE pomaga

`ratio.py` zwraca `RatioError` gdy:

- ❌ Brief lub Compas nie wykonane (brak `naglowek_sprawy` lub `dokumenty` w vault)
- ❌ Lista subsumpcji pusta (każdy zarzut musi być zsubsumowany)
- ❌ Subsumpcja bez `przedmiot`, `norma_prawna`, `fakty`, `wynik`, `zrodla_dokumenty`
- ❌ `norma_prawna` bez wzmianki o `art.` lub `§`
- ❌ Subsumpcja referuje do nieznanego dokumentu (poza COVERAGE z Compas)
- ❌ Rejestr argumentów < 3 wpisy lub bez ATUT_WLASNY i ATUT_PRZECIWNIKA
- ❌ Macierz ryzyka < 3 kategorie
- ❌ PVP bez trzech wariantów (A/B/C)
- ❌ Każdy wariant PVP bez `teoria_sprawy`, `srodki`, `ocena_ryzyka`, `szanse_powodzenia`
- ❌ Rekomendacja bez `wybrany_wariant` (A/B/C) lub uzasadnienie < 30 znaków

## ŚREDNIE wymuszenia (`--force` możliwy)

- ⚠ Brak wzmocnień orzecznictwem (gdy operator pisze prosty wniosek)
- ⚠ Brak analizy kosztowej (opcjonalna w trybie pisma)
- ⚠ Brak taktyki rozprawowej (gdy nie ma zaplanowanej rozprawy)

## Kontrola źródłowa — kluczowe wymuszenie

**Każde twierdzenie ma podstawę w dokumentach.** Subsumpcja ma pole `zrodla_dokumenty` z listą identyfikatorów `D-XX`. Walidator sprawdza czy podane identyfikatory są w COVERAGE z DanacoCompas. Brak źródła = blokada.

## Po Ratio zapisane w vault

```python
subsumpcje:                  { lista, liczba }
rejestr_argumentow:          { lista, liczba }
macierz_ryzyka:              { lista, liczba }
sciezki_wygrywajace:         { warianty: {A, B, C} }
rekomendacja_strategiczna:   { wybrany_wariant, uzasadnienie }
strategia_zatwierdzona:      { wariant, data_zatwierdzenia }
wzmocnienia:                 { lista, liczba }   # gdy podane
material_do_pisma:           { kotwice_subsumpcji, argumenty_kluczowe, profil_pisma }
_meta_etap:                  "RATIO_OK → DRAFT"
checkpoint:                  "po-ratio"
```

## Łańcuch wywołań

```
workflow.py → DanacoRatio
  └─ ratio.py uruchamia uruchom_ratio(root, sygnatura, subsumpcje, ...)
       ├─ _waliduj_kontekst_wstepny(idx)        # Brief + Compas
       ├─ waliduj_subsumpcje() + kontrola źródłowa
       ├─ waliduj_rejestr_argumentow()
       ├─ waliduj_macierz_ryzyka()
       ├─ waliduj_pvp() + waliduj_rekomendacje()
       ├─ DanacoIndex.save() — wszystkie elementy analizy
       ├─ Auto-kompozycja material_do_pisma jeśli nie podano
       ├─ DanacoIndex.checkpoint('po-ratio')
       └─ zwraca: nastepny_modul → DanacoDraft
```

## Korzystanie z bazy Danaco LEX

DanacoRatio ma **wbudowany nawigator** po bazach `../danaco-tools/danaco-lex/bazy/`:
- `przepisy/` (53 ustawy, 16 635 art.) — dla `norma_prawna` w subsumpcji
- `komentarze/` (33 doktrynalne) — dla wzmocnień
- `orzecznictwo/` (2163 tezy SN/SA z 4 indeksami JSON) — dla auto-wzmocnień
- `linie_orzecznicze/` (17 dokumentów z 5 indeksami) — dla wzmocnień strategicznych

### Auto-wzmocnienie — flaga `--auto-wzmocnij-z-lex`

Gdy operator nie chce ręcznie szukać orzecznictwa, DanacoRatio sam wyciąga z bazy **gotowe wzmocnienia** dla każdej normy w subsumpcjach:

```bash
python3 danaco_ratio/ratio.py \
  --root /mnt/user-data/dane \
  --sygnatura "II K 1329/24" \
  --analiza-json /tmp/analiza.json \
  --auto-wzmocnij-z-lex
```

System rozbija złożone normy ("art. 300 §2 k.k. **w zw. z** art. 12 §1 k.k.") na pojedyncze przepisy, dla każdego znajduje 2 najnowsze orzeczenia SN + 1 linię orzeczniczą, sortuje (SN przed SA, najnowsze pierwsze), filtruje (`status: aktualna`).

Wynik trafia do vault jako `wzmocnienia.lista` z polami `kotwica_subsumpcji` i `przepis_kluczowy` — można potem powołać w piśmie cytując konkretne sygnatury.

### Niskopoziomowe API nawigatora

```python
from danaco_lex.navigator import LexNavigator

nav = LexNavigator()
sciezki = nav.znajdz_orzeczenia_dla_przepisu("art. 286 § 1 k.k.")  # lista plików tez
meta = nav.meta_orzeczenia(sciezki[0])  # sygnatura, sąd, data, status, tytuł, lex_nr
tresc = nav.wczytaj_orzeczenie(sciezki[0])  # pełna treść tezy
artykul = nav.pokaz_artykul("KK", "300")  # tekst art. 300 KK
```

CLI nawigatora osobno (dla eksploracji bazy):

```bash
python3 danaco_lex/navigator.py --przepis "art. 300 § 2 k.k."
python3 danaco_lex/navigator.py --artykul "KK:300"
python3 danaco_lex/navigator.py --lista-kodeksow      # 36 dostępnych
python3 danaco_lex/navigator.py --lista-przepisow     # 665 z orzecznictwem
```

## Materiał historyczny

Implementacja jest **fasadą** nad legacy:
- `skrypty/macierz_argumentow.py` (292 linii), `macierz_ryzyka.py` (310 linii), `wzmacnianie.py` (498 linii), `dopasowanie_twierdzen.py` (286 linii)

Logika walidacji w nowej warstwie wymusza dyscyplinę przez kod (dawniej była tylko w tekście instrukcji).

## Następny krok

Po pomyślnym wykonaniu Ratio — **wracaj do `workflow.py`** lub wczytaj `danaco_draft/instrukcja.md`.

---

## ROZSZERZENIE JAKOŚCIOWE — Standard analizy prawnej na poziomie judykatury SN

### Wielopoziomowa kwalifikacja normatywna — obowiązek wielobazowy

Dla każdego kluczowego faktu sprawy DanacoRatio identyfikuje **wszystkie możliwe podstawy prawne** — nie jedną. Jeżeli stan faktyczny kwalifikuje się jednocześnie pod art. 415 KC (odpowiedzialność deliktowa), art. 471 KC (odpowiedzialność kontraktowa) oraz art. 430 KC (odpowiedzialność za podwładnego), moduł przedstawia trzy ścieżki subsumpcji, rekomenduje najsilniejszą z uzasadnieniem i zachowuje pozostałe jako rezerwowe podstawy alternatywne. Odrzucenie przez sąd jednej podstawy nie zamyka drogi do skutecznego dochodzenia roszczenia z innej.

Każda norma przechodzi weryfikację pięcioetapową:
1. Czy przepis obowiązywał w dacie zdarzenia będącego podstawą roszczenia?
2. Czy nie weszła nowelizacja między datą zdarzenia a datą orzekania?
3. Czy zastosowano właściwe brzmienie temporalne przepisu (*lex mitior* w reżimie karnym)?
4. Czy nie pominięto przepisu przejściowego zmieniającego zakres stosowania normy?
5. Czy przyjęta wykładnia pozostaje zgodna z ugruntowaną linią orzeczniczą dostępną w LEX_ORZ?

Każde uchybienie z powyższej listy generuje potencjalny zarzut apelacyjny lub argument procesowy.

### Siedmiowarstwowa diagnostyka sprawy — sekwencja obowiązkowa

| Warstwa | Obszar | Strategia DanacoRatio |
|---|---|---|
| **1 — Formalna** | Dopuszczalność środka, terminy, właściwość sądu | Spóźnienia i wadliwości doręczeń przeciwnika; jeden dzień różnicy = zamknięcie drogi |
| **2 — Proceduralna** | Naruszenia procedury przez sąd lub organ | Art. 233 KPC, art. 328 KPC, pominięcie dowodów, odmowa przeprowadzenia dowodu bez podstawy |
| **3 — Ustrojowa** | Skład sądu, wyłączenia, umocowanie pełnomocnika | Jeden błąd w składzie = uchylenie wyroku z urzędu |
| **4 — Nieważnościowa** | Art. 379 KPC / art. 439 KPK — badana z urzędu | Identyfikacja bezwzględnych podstaw nieważności; sąd bada niezależnie od podniesienia zarzutu |
| **5 — Przesłanki bezwzględne** | Kumulacja z warstwą 4 | Dwa argumenty bezwzględne eliminują przestrzeń dla skutecznej kontrargumentacji |
| **6 — Nieoczywiste kierunki** | ***Kluczowa.*** *Lex mitior*, wadliwość doręczenia, art. 230 KPC, *venire contra factum proprium*, art. 41 KPC, przepisy niezwiązane z osią główną sporu | „Czego standardowy analityk nie dostrzegł?" |
| **7 — Fakty publiczne** | KRS, CEIDG, księgi wieczyste, KRK | Weryfikacja twierdzeń stron; nie dla sprawdzenia — dla aktywnego wykorzystania procesowego |

Warstwa 1 może uczynić warstwy 2–7 bezprzedmiotowymi — analizuj w sekwencji. Warstwy 4 i 6 przynoszą najwyższy potencjał argumentacyjny.

### Pełna kotwica subsumpcji — pięć elementów (brak któregokolwiek = blokada ratio.py)

| Element | Opis | Przykład poprawny | Przykład zakazany |
|---|---|---|---|
| **Norma** | Konkretny artykuł z pełnym brzmieniem z LEX_MD | *„art. 471 KC"* z cytatem in extenso | „odpowiednie przepisy" |
| **Próg uznania** | Kryterium z orzecznictwa przy pojęciu nieostrym (LEX_ORZ) | „staranność wymagana w obrocie profesjonalnym" | brak przy pojęciu nieostrym |
| **Fakt** | Konkretny fakt z akt z pinpointem doc_id | „brak zapłaty FV/07/2025 — D-02, k. 14" | „pozwany nie zapłacił" |
| **Dowód** | Konkretny dokument z pełną identyfikacją procesową | „faktura z 01.07.2025 r., poz. 3 — D-02" | sama nazwa pliku |
| **Skutek** | Konkretna czynność lub żądanie procesowe | „zasądzenie 87 500 zł z odsetkami ustawowymi od 15 VIII 2025 r." | „odszkodowanie" |

### Dziesięć ścieżek transformacji argumentu

Argument niespełniający standardu siły nie wchodzi do pisma bez transformacji lub jawnego uzasadnienia zachowania.

| Ścieżka | Mechanizm transformacji |
|---|---|
| 1. Korelacja | Połączenie słabego argumentu z innym faktem — razem tworzą schemat dowodowy |
| 2. Przeniesienie ciężaru | Art. 6 KC + art. 232 KPC + domniemanie faktyczne z art. 231 KPC |
| 3. Przeformułowanie | Zmiana kąta ataku — inny przepis lub inne zakotwiczenie normatywne |
| 4. Osłona proceduralna | Argument merytoryczny wzmocniony naruszeniem procedury przez sąd |
| 5. Odwrócenie | Twierdzenie przeciwnika prowadzi do niekorzystnych konsekwencji dla niego (*a contrario*) |
| 6. Wtopienie | Słaby argument samodzielny → element silniejszej linii argumentacyjnej |
| 7. Linia orzecznicza | Osadzenie w ugruntowanej linii SN/SA z LEX_ORZ z pełnymi metrykami |
| 8. Sekwencja logiczna | Łańcuch: przesłanka A + B + C = wniosek — każda osobno słaba, razem niepodważalne |
| 9. Zmiana osi | Słaby merytorycznie → silny proceduralnie lub odwrotnie |
| 10. Zachowanie jako dowód | Milczenie, opóźnienie, zmiana stanowiska, sprzeczność zachowań strony |

### Nowe wymuszenie w ratio.py — do implementacji

```python
# Dodać do _waliduj_pelnosc_analizy():

def waliduj_argumenty_nieoczywiste(vault) -> None:
    """Wymusza co najmniej jeden argument nieoczywisty z kategorii N-1 do N-7."""
    argumenty_n = [a for a in vault.get("rejestr_argumentow", [])
                   if a.get("kategoria_n") in ["N-1","N-2","N-3","N-4","N-5","N-6","N-7"]]
    if not argumenty_n:
        raise RatioError(
            "ARGUMENTY_NIEOCZYWISTE_BRAK: analiza musi zawierać co najmniej jeden "
            "argument z kategorii N-1 do N-7 (z DanacoCompas). "
            "Sprawdź rejestr DanacoCompas i dodaj zidentyfikowany argument."
        )

def waliduj_subsumpcje_kompletnosc(subsumpcja: dict) -> None:
    """Weryfikuje pełną kotwicę subsumpcji — 5 elementów."""
    wymagane = ["norma_prawna", "fakt", "zrodla_dokumenty", "wynik"]
    for pole in wymagane:
        if not subsumpcja.get(pole) or len(str(subsumpcja[pole])) < 10:
            raise RatioError(f"SUBSUMPCJA_NIEPELNA: brak lub zbyt krótkie pole '{pole}'")
    if not subsumpcja.get("zrodla_dokumenty"):
        raise RatioError("SUBSUMPCJA_BEZ_ZRODLA: każda subsumpcja wymaga doc_id z COVERAGE")
```
