---
name: danaco-ratio-instrukcja
description: >-
  Instrukcja pakietu danaco_ratio. Żywa część: funkcje walidacyjne ratio.py
  (waliduj_subsumpcje, waliduj_pvp, waliduj_macierz_ryzyka) wołane przez
  danaco_audit/gate.py i walidatory_etapow.py. Reszta opisuje archiwalny
  scenariusz CLI "workflow.py" z usuniętej architektury Brief/Compas — ten
  łańcuch nie istnieje dziś w serwerze. Merytorycznie wartościowa: kotwica
  subsumpcji pięcioelementowa, macierz ryzyka, PVP A/B/C, siedem warstw
  diagnostyki i dziesięć ścieżek transformacji argumentu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# DanacoSubsumpcja — silnik analizy prawnej

> **Dla modelu wykonującego etap ratio:** żadne narzędzie MCP nie „uruchamia" tej
> analizy za Ciebie — nie istnieje odpowiednik `ratio_uruchom`/`subsumpcja_wykonaj`.
> **Ty** (model) tworzysz merytorycznie subsumpcje/rejestr argumentów/macierz
> ryzyka/PVP/rekomendację i zapisujesz je do vault narzędziem `sprawa_zapisz_sekcje`.
> Kod tego pakietu (`waliduj_subsumpcje`, `waliduj_pelna_kotwica_subsumpcji`,
> `waliduj_gestosc_norm_per_teza`, `waliduj_rejestr_argumentow`, `waliduj_macierz_ryzyka`,
> `waliduj_pvp`, `waliduj_rekomendacje`, `waliduj_zakotwiczenie_norm_w_lex`) wyłącznie
> **sprawdza kompletność strukturalną** tego, co zapisałeś — wołany przez narzędzia MCP
> `etap_waliduj(katalog_sprawy, sygnatura, etap="ratio")` (via `danaco_audit/walidatory_etapow.py`)
> i `gate_audyt` (via `danaco_audit/gate.py`). Sekcje niżej „TWARDE wymuszenia" i „Łańcuch
> wywołań" opisują archiwalną funkcję `uruchom_ratio()`/CLI — zachowaną w kodzie, ale
> nie wołaną przez żaden żywy serwer; jej komunikaty błędów w kodzie źródłowym
> wspominają nieistniejące już `DanacoBrief`/`DanacoCompas` (moduły usunięte jako martwy
> kod) — w praktyce te dwa warunki wstępne oznaczają dziś: `naglowek_sprawy` zapisany
> (etap case/wszczęcie) i `dokumenty` zapisane (etap akta).

**Trzeci moduł** w łańcuchu — najszerszy moduł silnika. Realizuje pełną analizę prawną sprawy:
silnik-analizy-prawnej, weryfikacja-przeslanek, subsumpcja, wzorce-rozumowania, macierz-ryzyka, strategia-procesowa, wzmacnianie-argumentow, taktyka-rozprawowa, analiza-kosztowa, analiza-incydentalna, profil-pisma.

## Cel modułu

Z surowego materiału (dokumenty z etapu akta + przepisy z Danaco LEX) wyprodukować **gotową strategię procesową** — komplet decyzyjny do napisania pisma:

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
    "zrodla_dokumenty": ["D-01", "D-03"],   # WYMAGANE — bramka źródłowa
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

## TWARDE wymuszenia — `--force` NIE pomaga (reguły z archiwalnej `uruchom_ratio()`; treść progów nadal aktualna, ścieżka wywołania nie)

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

## Bramka źródłowa — kluczowe wymuszenie

**Każde twierdzenie ma podstawę w dokumentach.** Subsumpcja ma pole `zrodla_dokumenty` z listą identyfikatorów `D-XX`. Walidator sprawdza czy podane identyfikatory są w COVERAGE — w wykazie dokumentów sprawy zapisanym na etapie akta (sekcja `dokumenty`). Brak źródła = blokada.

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

## Łańcuch wywołań archiwalnej `uruchom_ratio()` (CLI, nie wołane przez serwer)

Nie istnieje `workflow.py`. Poniższy łańcuch to wewnętrzna struktura funkcji
`uruchom_ratio()` zachowanej w `ratio.py`, dokumentowana dla zrozumienia logiki
walidatorów — model w toku sprawy NIE wywołuje jej, tylko zapisuje sekcje sam i
sprawdza je `etap_waliduj`/`gate_audyt` (patrz uwaga na początku dokumentu):

```
uruchom_ratio(<katalog vault>, sygnatura, subsumpcje, ...)   # archiwalne, bez odpowiednika wśród narzędzi MCP
  ├─ _waliduj_kontekst_wstepny(idx)        # sprawdza naglowek_sprawy + dokumenty (komunikaty ws. Brief/Compas są stare)
  ├─ waliduj_subsumpcje() + bramka źródłowa
  ├─ waliduj_rejestr_argumentow()
  ├─ waliduj_macierz_ryzyka()
  ├─ waliduj_pvp() + waliduj_rekomendacje()
  ├─ DanacoIndex.save() — wszystkie elementy analizy
  ├─ Auto-kompozycja material_do_pisma jeśli nie podano
  └─ DanacoIndex.checkpoint('po-ratio')
```

Pierwszy argument tej archiwalnej funkcji wskazuje katalog główny danych sprawy (vault); w żywej ścieżce serwera rolę tę pełni parametr `katalog_sprawy` narzędzi MCP.

## Korzystanie z bazy Danaco LEX

Wiedza prawna pochodzi wyłącznie z jednej bazy **`lex.db`** (SQLite, ~177 MB) — nie z plików korpusu ani surowego SQL. Dostęp prowadzi przez narzędzia serwera rodziny `lex_*` (warstwa MCP) albo klasę `lex_query.LexNavigator`; każde wywołanie zostawia wpis prowenancji (LEX_TRACE) egzekwowany w bramkach 3 i 8. Zawartość bazy: **56 aktów · 18 058 jednostek redakcyjnych · 4 300 orzeczeń · 768 komentarzy doktrynalnych · 62 linie orzecznicze · 23 188 wektorów pojęciowych**.

### Auto-wzmocnienie subsumpcji z LEX

DanacoSubsumpcja dla każdej normy w kotwicy subsumpcyjnej pobiera z bazy **gotowe wzmocnienia** — orzecznictwo powołujące przepis i linie orzecznicze — przez `lex_pakiet` (komplet: brzmienie + orzecznictwo + komentarze + linie) lub `LexNavigator.wzmocnij`. System rozbija złożone normy („art. 300 §2 k.k. **w zw. z** art. 12 §1 k.k.") na pojedyncze przepisy i dla każdego dobiera najnowsze orzeczenia (SN przed SA, najnowsze pierwsze, `status: aktualna`) wraz z linią orzeczniczą.

Wynik trafia do rejestru jako wzmocnienia z polami `kotwica_subsumpcji` i `przepis_kluczowy` — do powołania w piśmie wraz z konkretną sygnaturą i śladem prowenancji.

### Niskopoziomowe API nawigatora

```python
from lex_query import LexNavigator

nav = LexNavigator("danaco-lex/lex.db")
artykul     = nav.pokaz_artykul("KK", "300")            # brzmienie art. 300 KK
wzmocnienia = nav.wzmocnij("KK", "286")                 # orzecznictwo powołujące art. 286 KK
pakiet      = nav.pakiet("KK", "286")                   # komplet: przepis + orzecznictwo + komentarze + linie
ocena       = nav.wiernosc_cytatu(teza_pisma, "II KK 1/20")  # zgodność tezy pisma z tezą orzeczenia (bramka 8)
```

Interfejs serwera MCP (zalecany w toku prowadzenia sprawy) — narzędzia rodziny `lex_*`, m.in. `lex_szukaj` (trzy warstwy: dokładna / morfologiczna / pojęciowa), `lex_pakiet`, `lex_wiernosc_cytatu`, `lex_stan`. Pełny opis: `danaco-lex/API.md` oraz `danaco-lex/WYSZUKIWANIE.md`.

## Materiał historyczny

Implementacja jest **fasadą** nad legacy:
- `skrypty/macierz_argumentow.py` (292 linii), `macierz_ryzyka.py` (310 linii), `wzmacnianie.py` (498 linii), `dopasowanie_twierdzen.py` (286 linii)

Logika walidacji w nowej warstwie wymusza dyscyplinę przez kod (dawniej była tylko w tekście instrukcji).

## Następny krok

Po zapisaniu w vault kompletu sekcji analizy (subsumpcje, rejestr_argumentow, macierz_ryzyka,
sciezki_wygrywajace, rekomendacja_strategiczna, material_do_pisma) i potwierdzeniu
`etap_waliduj(etap="ratio")`/`gate_audyt` bez blokad — przejdź do **DanacoDraft**
(`danaco_draft/instrukcja.md`, narzędzie MCP `studio_draft`).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
