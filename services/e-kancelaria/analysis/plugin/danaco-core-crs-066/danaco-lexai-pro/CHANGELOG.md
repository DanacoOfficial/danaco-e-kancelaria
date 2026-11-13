# Changelog — Danaco LexAI Pro

Wersja **8.3.15** (komponent ekosystemu Danaco Core CRS **v0.6.5**) · 3 maja 2026 r.

---

## 🎯 Zmiany w ekosystemie 0.6.5 — paczka linii orzeczniczych #3 (silnik bez zmian)

Patch release dotyczący wyłącznie baz danych. Kod silnika 8.3.15 bez zmian
(924 testy PASS jak w 0.6.4).

### Dodane 28 nowych linii orzeczniczych (wszystkie cywilne)

Z archiwum `linie_orzecznicze_3.7z`:

**Prawo materialne (KC):**
- Definicja i istota pojęcia dóbr osobistych
- Ochrona dobra osobistego w postaci życia intymnego
- Dobra osobiste osadzonych w kontekście warunków odbywania kary
- Przesłanki odpowiedzialności naruszyciela dóbr osobistych
- Pojęcie zasad współżycia społecznego (art. 5 k.c.)
- Błąd istotny jako podstawa uchylenia się od skutków oświadczenia woli (art. 84 k.c.)
- Skutki prawne zbycia rzeczy użyczonej
- Zasady redagowania przez sąd oświadczenia o (woli)
- Zawezwanie do próby ugodowej jako okoliczność (przerywająca przedawnienie)

**Procedura cywilna (KPC):**
- Cel i ratio instytucji zastrzeżenia do protokołu (art. 162 k.p.c.)
- Konsekwencje procesowe niezgłoszenia zastrzeżenia
- Konfrontacja świadków i stron w procesie cywilnym
- Konsekwencje wniesienia skargi na przewlekłość
- Pojęcie wezwania strony do usunięcia braków
- Wpływ treści wezwania do usunięcia braków
- Wpływ kapitalizacji odsetek na wartość przedmiotu sporu
- Skutki procesowe niewskazania przez powoda (kwoty/żądania)
- Wpływ nierozpoznania istoty sprawy przez sąd I instancji
- Pojęcie potrzeby udziału pełnomocnika z urzędu
- Ponowny wniosek o zwolnienie od kosztów sądowych
- Postanowienia mogące być przedmiotem badania sądu (II instancji)
- Zmiana lub uchylenie postanowienia w trybie art. (359 k.p.c.)
- Uzupełnienie orzeczenia o rozstrzygnięcie o (kosztach/odsetkach)
- Zasądzenie zwrotu kosztów procesu w razie (cofnięcia, ugody)
- Podstawy dokonania przez sąd wykładni orzeczenia
- Zwrotne potwierdzenie odbioru korespondencji jako (dowód doręczenia)
- Znaczenie rozstrzygnięć zapadających w innych (sprawach)
- Związanie sądu treścią petitum pozwu w kontekście (granic)

### Aktualizacja indeksów

| Indeks | 0.6.4 | 0.6.5 | Przyrost |
|---|---|---|---|
| `index_linie.json` | 34 wpisy | **62 wpisy** | +28 |
| `index_linie_przepisy.json` | 286 mapowań | **380 mapowań** | +94 unikalne |
| `index_linie_orzeczenia.json` | 721 sygnatur | **1 343 sygnatury** | +622 |
| `index_linie_lex_nr.json` | 724 LEX nr | **1 349 LEX nr** | +625 |
| `index_linie_autorzy.json` | 8 autorów | 8 autorów | bez zmian (te same autorki) |

### Stan baz LEX po patchu

| Baza | 0.6.4 | 0.6.5 |
|---|---|---|
| Linie orzecznicze | 32 | **60** |
| Komentarze doktrynalne | 2 | 2 |
| Razem wpisów `index_linie` | 34 | **62** |

### Test funkcjonalny (kluczowe nowe przepisy)

```python
nav = LexNavigator()

nav.znajdz_linie_orzecznicze_dla_przepisu("art. 23 k.c.")  # dobra osobiste
# → 3 linie: definicja, dobra-osadzonych, przeslanki-naruszyciela

nav.znajdz_linie_orzecznicze_dla_przepisu("art. 162 k.p.c.")  # zastrzeżenie
# → 2 linie: cel-i-ratio, konsekwencje-niezgloszenia

nav.znajdz_linie_orzecznicze_dla_przepisu("art. 5 k.c.")  # zasady współżycia
# → 4 linie

nav.znajdz_linie_orzecznicze_dla_przepisu("art. 84 k.c.")  # błąd
# → 1 linia
```

### Pliki release v0.6.5

- `version.json` → ekosystem 0.6.4 → **0.6.5** (silnik 8.3.15 bez zmian)
- `bazy.tar.gz` → ~16 MB → ~17 MB (+1 MB: 28 nowych MD)
- `silnik.tar.gz` — bez zmian (468 KB)

---

Wersja **8.3.15** (komponent ekosystemu Danaco Core CRS **v0.6.4**) · 3 maja 2026 r.

---

## 🎯 Zmiany w ekosystemie 0.6.4 — rozszerzenie linii orzeczniczych (silnik bez zmian)

Patch release dotyczący wyłącznie baz danych. Kod silnika 8.3.15 bez zmian
(924 testy PASS jak w 0.6.3).

### Dodane 23 linie orzecznicze

Z dwóch archiwów `linie_orzecznicze_2.7z` (10 linii) i `linie_orzecznicze_kpc.7z`
(13 linii) — pełen zestaw dotyczący polskiej procedury cywilnej, z pojedynczymi
wątkami z postępowania karnego i sądowoadministracyjnego.

**Cywilne (KPC) — 21 linii:**

- Ciężar dowodu a ustalenia faktyczne sądu (Partyk/Partyk, 2019)
- Inicjatywa dowodowa sądu w sprawach cywilnych
- Fakty przyznane i fakty niezaprzeczone jako podstawa ustaleń
- Dopuszczalność sięgania po domniemania faktyczne
- Skuteczność ogólnikowego zaprzeczenia przez stronę
- Skuteczność zarzutu naruszenia przepisów (postępowania)
- Skutki prawne przeprowadzenia przez sąd dowodu bez postanowienia
- Konieczność wydania przez sąd postanowienia o (dopuszczeniu dowodu)
- Znaczenie tezy dowodowej i podmiot obowiązany do jej formułowania
- Cel i znaczenie procesowe dowodu z opinii biegłego
- Pojęcie wiadomości specjalnych wymagających opinii biegłego
- Znaczenie tzw. opinii prywatnych w postępowaniu
- Kryteria oceny wiarygodności świadków
- Zeznania świadka ze słyszenia jako dowód
- Uprawdopodobnienie roszczenia w postępowaniu (zabezpieczającym)
- Niewskazanie wartości przedmiotu zaskarżenia jako (brak formalny)
- Pojęcie niemożności poniesienia kosztów sądowych
- Odmowa ustanowienia stronie pełnomocnika z urzędu
- Dopuszczalność przywrócenia terminu do usunięcia (braków formalnych)
- Formułowanie zarzutu sprzeczności powództwa z (zasadami współżycia)
- Pojęcie nierozpoznania istoty sprawy jako podstawy (apelacji/zażalenia)

**Karne (KPK) — 1 linia:**

- Skutki procesowe zgłoszenia wniosku o uzasadnienie

**Sądowoadministracyjne (PPSA) — 1 linia:**

- Brak zawinienia jako przesłanka przywrócenia (terminu procesowego)

### Aktualizacja indeksów (5 plików JSON)

| Indeks | Przed (0.6.3) | Po (0.6.4) | Przyrost |
|---|---|---|---|
| `index_linie.json` (główna lista) | 11 wpisów | **34 wpisy** | +23 |
| `index_linie_przepisy.json` (przepis → linia) | 202 mapowania | **286 mapowań** | +84 unikalne |
| `index_linie_autorzy.json` (autor → linie) | 6 autorów | **8 autorów** | +Partyk Aleksandra, Partyk Tomasz |
| `index_linie_orzeczenia.json` (sygnatura → linia) | 103 mapowania | **721 mapowań** | +618 |
| `index_linie_lex_nr.json` (LEX nr → linia) | 113 mapowań | **724 mapowania** | +611 |

### Stan baz LEX po patchu

| Baza | Przed (0.6.3) | Po (0.6.4) |
|---|---|---|
| Linie orzecznicze (osobne wpisy) | 9 | **32** |
| Komentarze doktrynalne | 2 | 2 (bez zmian) |
| Razem wpisów `index_linie` | 11 | **34** |

### Test funkcjonalny

```python
nav = LexNavigator()

nav.znajdz_linie_orzecznicze_dla_przepisu("art. 6 k.c.")
# → 5 linii: ciezar-dowodu, domniemania-faktyczne, fakty-przyznane,
#   inicjatywa-dowodowa, znaczenie-tezy-dowodowej

nav.znajdz_linie_orzecznicze_dla_przepisu("art. 232 k.p.c.")
# → 4 linie z procedury dowodowej

nav.znajdz_linie_orzecznicze_dla_przepisu("art. 86 § 1 p.p.s.a.")
# → linia: brak-zawinienia-jako-przeslanka-przywrocenia

nav.znajdz_linie_orzecznicze_dla_przepisu("art. 422 § 1 k.p.k.")
# → linia: skutki-procesowe-zgloszenia-wniosku-o-uzasadnienie
```

### Pliki release v0.6.4

- `version.json` → ekosystem 0.6.3 → **0.6.4** (silnik 8.3.15 bez zmian)
- `bazy.tar.gz` → 16.3 MB → ~17 MB (+1 MB: 23 nowe MD)
- `silnik.tar.gz` — bez zmian (468 KB)

---

Wersja **8.3.15** (komponent ekosystemu Danaco Core CRS **v0.6.3**) · 3 maja 2026 r.

---

## 🎯 Zmiany w ekosystemie 0.6.3 — rozszerzenie baz LEX (silnik bez zmian)

Patch release dotyczący wyłącznie baz danych. Kod silnika 8.3.15 bez zmian
(924 testy PASS jak w 0.6.2).

### Dodany komentarz doktrynalny — KPA

Nowy komentarz w `bazy/linie_orzecznicze/komentarz_administracyjne_kpa-przybysz-2026.md`:

- **Tytuł:** Kodeks postępowania administracyjnego. Komentarz aktualizowany
- **Autor:** Piotr Marek Przybysz
- **Publikator:** LEX/el. 2026
- **Stan prawny:** 1 lutego 2026 r.
- **Liczba artykułów:** 158 (od art. 1 — Zakres regulacji, do art. 268a)
- **Rozmiar:** 1.29 MB Markdown (z 614-stronicowego PDF źródłowego)
- **PDF źródłowy:** `bazy/komentarze/pdf/przybysz-kpa-komentarz-aktualizowany-2026.pdf`

Każdy z 158 artykułów ma własną sekcję H2 z anchor (np. `## Art. 7 — Zasady…`)
oraz pełen komentarz autorski z numerowaną strukturą wywodu, cytatami orzeczeń
SN/NSA/TK i odwołaniami do doktryny.

### Aktualizacja indeksów

- `index_linie.json` — dopisany wpis dla komentarza Przybysza (10 → 11 wpisów)
- `index_linie_przepisy.json` — 153 nowe mapowania `art. N k.p.a. → komentarz`
  (49 → 202 przepisy w indeksie); pokryte wszystkie artykuły KPA z komentarza
- `index_linie_autorzy.json` — dopisano "Przybysz Piotr Marek" (5 → 6 autorów)

### Stan baz LEX po patchu

| Baza | Przed (0.6.2) | Po (0.6.3) |
|---|---|---|
| Komentarze doktrynalne | 1 (Raglewski, KK) | **2** (+ Przybysz, KPA) |
| Linie orzecznicze | 10 wpisów | **11 wpisów** (10 linii + 2 komentarze tematyczne — Raglewski i Przybysz) |
| Indeks przepisów | 49 | **202** |
| Indeks autorów | 5 | **6** |

### Test funkcjonalny

```python
nav = LexNavigator()
nav.znajdz_linie_orzecznicze_dla_przepisu("art. 7 k.p.a.")
# → ["komentarz_administracyjne_kpa-przybysz-2026.md"]

nav.znajdz_linie_orzecznicze_dla_przepisu("art. 104 k.p.a.")
# → ["komentarz_administracyjne_kpa-przybysz-2026.md"]
```

DanacoRatio z `auto_wzmocnij_z_lex=True` automatycznie pobierze fragment
komentarza Przybysza dla każdej subsumpcji wskazującej art. K.P.A.

### Pliki release v0.6.3

- `version.json` → ekosystem 0.6.2 → **0.6.3** (silnik 8.3.15 bez zmian)
- `bazy.tar.gz` → 15.9 MB → **31.1 MB** (+15.2 MB: PDF Przybysza 17 MB,
  MD Przybysza 1.3 MB, indeksy +10 KB)
- `silnik.tar.gz` — bez zmian (468 KB)

---

Wersja **8.3.15** (komponent ekosystemu Danaco Core CRS **v0.6.2**) · 3 maja 2026 r.

---

## 🎯 Zmiany w 8.3.15 — Sprint S15: zamknięcie pozostałych luk audytu (v0.6.2)

Sprint kończący integrację modułów-orphan po pełnym audycie ekosystemu v0.6.0.
Zamknięcie 6 z 6 pozostałych luk: persystencja LEX_TRACE, walidatory korelacji w Compas, Strategia/Mowa/Egzekucja w workflow.py, Gate 5 KRYTYCZNA, DanacoKoszty w Gate 1, opcjonalny etap DanacoContra. Razem ze Sprintem
aktywacji DanacoStyl i audytu szczerości — wszystkie 12 z 12 luk audytu zamknięte.

### K2 — LEX_TRACE persystencja w vault + Gate 3 walidacja

**Problem:** `waliduj_lex_trace` istniał w `walidatory_lex.py:400`, ale nie był
wywoływany w Gate 3. Plus: nawigator tworzony jako fresh instancja przy każdym
audycie, więc `nav.trace=[]` zawsze pusty — walidator nie miał danych.

**Naprawa:**

- `danaco_index/index.py` — nowe API persystencji LEX_TRACE:
  - `idx.lex_trace_path` — `vault/<sygnatura>/_lex_trace.json`
  - `idx.append_lex_trace(wpisy)` — append-only, deduplikacja po
    (timestamp, metoda, args)
  - `idx.load_lex_trace()` — wczytaj historię trace
  - `idx.reset_lex_trace()` — wyczyść (start nowej sesji)
- `danaco_ratio/ratio.py` — po `auto_wzmocnij_z_lex` flushuje
  `nav.get_trace()` do `idx.append_lex_trace()` + `nav.reset_trace()`
- `danaco_audit/audit.py:gate3_prawo` — wczytuje historyczny trace
  (`idx.load_lex_trace()`) i wstrzykuje do `navigator.trace` przed wywołaniem
  `waliduj_lex_trace()`. Walidator zawsze zwraca OSTRZEŻENIA (nigdy blokady) —
  fałszywie pozytywne wyniki dla cytatów wstawionych ręcznie z dokumentów
  klienta nie powinny zatrzymywać pipeline.

### K4 — Walidatory korelacji w Compas

**Problem:** `waliduj_korelacje_entity_tracking`, `waliduj_korelacje_timeline`,
`waliduj_korelacje_cross_statement`, `waliduj_argumenty_nieoczywiste` istniały
w `compas.py`, ale `uruchom_compas` nie przyjmował ich danych ani nie wywoływał
walidatorów.

**Naprawa (`danaco_compas/compas.py`):**

- `uruchom_compas` przyjmuje 4 nowe parametry opcjonalne: `entity_tracking`,
  `timeline_korelacyjny`, `cross_statements`, `argumenty_nieoczywiste`
- Walidatory wpięte z severity ŚREDNIA (ostrzeżenia, nie blokady; `force=True`
  przepuszcza)
- Zapis do vault (`entity_tracking`, `timeline_korelacyjny`, `cross_statements`,
  `argumenty_nieoczywiste`) gdy walidacja OK
- Wynik zwraca `ostrzezenia_korelacji` + nowe pola statystyczne
  (`liczba_entity_tracking`, `liczba_timeline_korelacyjny`, etc.)
- Wsteczna kompatybilność: wywołania bez nowych parametrów działają jak dotąd

### W3 — Gate 5 KRYTYCZNA dla błędów konstrukcyjnych

**Problem:** Gate 5 (zarzuty zaskarżeniowe) zawsze blokował WYSOKO. Operator
mógł `--force` nawet konstrukcyjne braki (brak fragmentu wyroku, przepisu,
wpływu na wynik) — czego nie powinien móc, bo to wymogi ustawowe (art. 368 KPC,
art. 427 KPK, art. 176 PPSA).

**Naprawa (`danaco_audit/audit.py:gate5_zarzuty`):**

Różnicowanie blokad:

| Problem | Blokada | --force? |
|---|---|---|
| Brak `fragment_wyroku` (≥50 zn. cytatu) | KRYTYCZNA | nie |
| Brak `przepis` (format `art. N § M Akt`) | KRYTYCZNA | nie |
| Brak `wplyw_na_wynik` (proceedualne ≥100 zn.) | KRYTYCZNA | nie |
| Duplikaty zarzutów (Levenshtein ≥80%) | KRYTYCZNA | nie |
| Hierarchia mat→proc | WYSOKA | tak |
| Granice zaskarżenia (estetyka) | WYSOKA | tak |

### W5 — DanacoKoszty w Gate 1

**Problem:** `DanacoKoszty` (455 linii kalkulatora UKSC + PPSA + KK) istniał,
ale nie był wpięty w Audit. Pisma z błędną opłatą przechodziły, by potem
zostać wezwane do uzupełnienia przez sąd.

**Naprawa (`danaco_audit/audit.py:gate1_dopuszczalnosc`):**

Po walidacji terminu — kalkulacja oczekiwanej opłaty z `oblicz_oplate_cywilna`
lub `oblicz_oplate_administracyjna` na podstawie WPS z nagłówka. Walidacja
informacyjna (ostrzeżenia w `wynik_gate['ostrzezenia_oplaty']`, nie blokuje):

- `OPLATA_NIEPODANA` — brak `oplata_uiszczona` ani `wniosek_o_zwolnienie_z_kosztow`
- `OPLATA_NIEZGODNA` — różnica >5 zł między deklarowaną a kalkulatorową

Profile zwolnione: `oswiadczenie`, `subsydiarny_akt_oskarzenia`, sprawy karne.

### W2 — Strategia/Mowa/Egzekucja w workflow.py

**Problem:** Trzy moduły (DanacoStrategia, DanacoMowa, DanacoEgzekucja) były
0 importów poza testami. Brak w `workflow.py` — operator nie wiedział jak je
wywołać po `AUDIT_OK`.

**Naprawa (`workflow.py`):**

- `ETAPY['RATIO_OK']` ma teraz `'opcjonalne_etapy': ['DanacoContra']`
- `ETAPY['AUDIT_OK']` ma teraz `'opcjonalne_etapy': ['DanacoStrategia',
  'DanacoMowa', 'DanacoEgzekucja']`
- Nowy słownik `ETAPY_OPCJONALNE` z metadanymi per moduł (`skrypt`,
  `wymaga_etapu`, `rekomendowany_dla`, `opis`)
- Nowa komenda CLI: `workflow.py optional [--sygnatura X]`
  - bez sygnatury — listuje wszystkie opcjonalne moduły z opisami
  - z sygnaturą — kontekst dostępności (✓ dostępny / ✗ wymaga etapu Y)
    plus flagą ⭐ REKOMENDOWANY dla pasujących profili pism
- CLI dodane do 4 modułów które go nie miały:
  - `danaco_strategia/strategia.py:cli()` — `--root --sygnatura --profil --data-startu`
  - `danaco_mowa/mowa.py:cli()` — `--tryb {plan_przesluchan,mowa_koncowa,pelne}`
  - `danaco_egzekucja/egzekucja.py:cli()` — `--tryb {klauzula,wniosek_komornik,skarga_767,oplata}`
  - `danaco_styl/styl.py:cli()` — standalone walidacja stylu (`--sygnatura X | --plik Y`)

### W6 — DanacoContra opcjonalny etap

**Problem:** `uruchom_contra` istniał, ale brak routingu — workflow nie
sygnalizował operatora że Contra jest dostępna między Ratio a Draft.

**Naprawa:** wpięte przez `ETAPY['RATIO_OK']['opcjonalne_etapy']` i
`ETAPY_OPCJONALNE['DanacoContra']`. Polecane dla profili: apelacja,
skarga_kasacyjna, kasacja, skarga_wsa, sprzeciw.

### Nowe testy regresyjne (Sprint zamknięcia pozostałych luk audytu)

Pięć plików testowych po zamknięciu luk:

- `testy/test_S15_lex_trace_persystencja.py` — 4 testy (persystencja LEX_TRACE)
- `testy/test_S15_korelacje_compas.py` — 4 testy (walidatory korelacji w Compas)
- `testy/test_S15_gate5_krytyczna.py` — 4 testy (Gate 5 KRYTYCZNA)
- `testy/test_S15_oplaty_gate1.py` — 6 testów (DanacoKoszty w Gate 1)
- `testy/test_S15_workflow_optional.py` — 8 testów (Strategia/Mowa/Egzekucja w workflow.py; opcjonalny etap DanacoContra)

**Razem: 26 nowych testów**. Pełen suit: **924 PASS, 1 skipped**
(894 baseline + 4 ze sprintu aktywacji DanacoStyl + 26 ze sprintu zamknięcia luk).

### Pliki release v0.6.2

- `version.json` → 8.3.15 (test_count 898 → 924, ekosystem 0.6.1 → 0.6.2)
- `CHANGELOG.md` → ten wpis
- Silnik (14 modułów) — wszystkie zmiany w `danaco_audit/`, `danaco_compas/`,
  `danaco_index/`, `danaco_ratio/`, `danaco_strategia/`, `danaco_mowa/`,
  `danaco_egzekucja/`, `danaco_styl/`, `workflow.py`

### Stan po Sprincie zamknięcia pozostałych luk audytu

Wszystkie 12 luk audytu v0.6.0 zamknięte (sprint aktywacji DanacoStyl: DanacoStyl jako Gate 6, DocxBridge w `_generuj_docx`, synchronizacja PROFILE_PER_REZIM ↔ DOZWOLONE_PROFILE, uczciwa dokumentacja; sprint zamknięcia luk: persystencja LEX_TRACE, walidatory korelacji w Compas, Strategia/Mowa/Egzekucja w workflow.py,
Gate 5 KRYTYCZNA, DanacoKoszty w Gate 1, opcjonalny etap DanacoContra). Pipeline ekosystemu jest spójny — każdy moduł reklamowany w
SKILL.md i wymieniony w `required_files` jest faktycznie wpięty w workflow
i pokryty testami regresyjnymi.

Następny Sprint planowany — uzupełnienie baz LEX (SN/cywilne, dodatkowe
komentarze doktrynalne, rozszerzenie 10 → 21 linii orzeczniczych).

---

Wersja **8.3.14** (komponent ekosystemu Danaco Core CRS **v0.6.1**) · 3 maja 2026 r.

---

## 🎯 Zmiany w 8.3.14 — Sprint S14: aktywacja DanacoStyl + audyt szczerości (v0.6.1)

Sprint integracji modułów-orphan po pełnym audycie ekosystemu. Zamknięcie 4 z 6 krytycznych
luk wykrytych w audycie v0.6.0 (DanacoStyl jako Gate 6, DocxBridge w `_generuj_docx`, synchronizacja PROFILE_PER_REZIM ↔ DOZWOLONE_PROFILE, uczciwa dokumentacja). Pozostałe luki LEX_TRACE w Gate 3
i walidatory korelacji w Compas — planowane Sprint zamknięcia pozostałych luk audytu (v0.6.2).

### K1 — DanacoStyl wpięty w Audit jako Gate 6

**Problem:** DanacoStyl (linguistic linter, 39 zwrotów zakazanych, 5 wzorców narracyjnych SN,
most argumentacyjny, skala siły zarzutu 1-5, lista kontrolna 8 pkt) istniał w katalogu
`danaco_styl/` jako **dead code** — był deklarowany w SKILL.md jako moduł produkcyjny,
ale ani Audit, ani Draft, ani workflow.py go nie importował. Walidatory `waliduj_styl_sn`,
`oblicz_sile_zarzutu`, `waliduj_lista_kontrolna_8pkt`, `waliduj_most_argumentacyjny`
wywoływane wyłącznie z testów własnego modułu.

**Naprawa (`danaco_audit/audit.py`):**

- Nowa funkcja `gate6_styl(idx, draft, naglowek, rygor_styl)` wywołująca pełen pakiet
  walidatorów DanacoStyl
- Trzy poziomy rygoru:
  - `'liberalny'` (domyślny) — Gate 6 **informacyjny**, generuje pełen raport
    (`raport_8pkt`, `sila_zarzutow`, `procent_mostu_argumentacyjnego`), ale nie blokuje
    pisma. Operator dostaje konkretne ostrzeżenia bez przerywania workflow.
  - `'rygor'` — blokady WYSOKIE przy `pass_8 < 4` lub średniej sile zarzutów < 2.0
    (dla profili zaskarżeniowych)
  - `'sciezka_sn'` — wzorzec pisma do SN: blokady przy `pass_8 < 6` lub średniej sile < 3.0
- Niezależnie od rygoru: ≥5 wystąpień fraz BLOK z katalogu `zwroty_i_wzorce.json` w treści
  uzasadnienia → blokada KRYTYCZNA (systematyczny hedging, którego nie da się usprawiedliwić
  cytatem)
- `uruchom_audit(rygor_styl='liberalny'|'rygor'|'sciezka_sn')` — nowy parametr
- CLI: `audit.py --rygor-styl {liberalny,rygor,sciezka_sn}`
- `audit_wynik` zawiera teraz `gate6` ze wszystkimi raportami DanacoStyl

**Diagnostyka raportowana operatorowi:**
- Liczba wystąpień fraz BLOK i OSTRZ z katalogu 39 fraz
- Lista 8-punktowa: 1) teza bezwzględna, 2) konkluzje akapitów, 3) zdanie aplikacyjne,
  4) brak fraz zakazanych, 5) argument nieoczywisty z siedmiotypowego katalogu DanacoCompas, 6) pinpointy D-XX/karty,
  7) most argumentacyjny w akapitach kluczowych, 8) teza w petitum
- Skala siły zarzutu 1-5 per zarzut z `zarzuty_apelacji` (jeśli istnieją) — z rekomendacjami
  wzmocnienia (orzecznictwo, pinpointy, czasowniki performatywne, most argumentacyjny)
- % akapitów ≥200 znaków z pełnym mostem TEZA→NORMA→AUTORYTET→SKUTEK

### K3 — DocxBridge wpięty w `_generuj_docx`

**Problem:** SKILL.md sekcja 7: *„Każde pismo generowane przez DanacoDraft wypełnia wyłącznie
szablon `danaco_draft/assets/szablon_pism.docx`"*. W rzeczywistości `draft.py:_generuj_docx`
używał wbudowanej logiki `python-docx` tworzącej DOCX **od zera** — bez sekcji A–J,
bez bibliografii, bez TOC, z prymitywnym stylem. `docx_bridge.py` (mapping vault →
schemat Danaco Docx + generator szablonu A-J) **nigdy nie był importowany** przez Draft.

**Naprawa (`danaco_draft/draft.py`):**

Hierarchia generowania DOCX (od najlepszej):

1. **DocxBridge → szablon A-J** (`danaco-tools/danaco-docx/generator.py`)
   - Pełen szablon z sekcjami A–J (komparycja, tytuł, podstawa prawna/faktyczna,
     wstęp, zabezpieczenie, petitum, uzasadnienie, konkluzja, załączniki, bibliografia, TOC)
   - Cambria 11, interlinia 1.15, odstęp akapity 6 pt
2. **Wbudowany python-docx** — fallback gdy DocxBridge niedostępny
3. **Markdown** — gdy python-docx też brak

DocxBridge jest preferowany. Brak ImportError ani Exception nie blokuje generowania —
fallback przebiega cicho z logiem na stderr.

### W1 — Synchronizacja PROFILE_PER_REZIM ↔ DOZWOLONE_PROFILE

**Problem:** `audit.py:PROFILE_PER_REZIM` i `draft.py:DOZWOLONE_PROFILE` rozjeżdżały się.
W szczególności:
- `pracowniczy` w Audit nie miał `odwolanie`, choć `art. 264 KP` wprost przewiduje
  odwołanie pracownika od wypowiedzenia/rozwiązania umowy do sądu pracy
- `pracowniczy` w Audit nie miał `oswiadczenie` ani `skarga_kasacyjna`
- `ubezpieczeniowy` był ograniczony do 4 profili — bez `oswiadczenie` i `skarga_kasacyjna`
- `administracyjny` nie miał `oswiadczenie` ani `skarga_kasacyjna`

Konsekwencja: pismo w pracowniczym typu `odwolanie` przechodziło Draft, ale Audit Gate 0
zwracał blokadę KRYTYCZNĄ.

**Naprawa:** `PROFILE_PER_REZIM` zsynchronizowany ze świadomością procesową
(art. 264 KP, art. 47714 KPC dla ubezpieczeniowego, art. 244 PPSA dla skarga_kasacyjna
do NSA, oświadczenie dopuszczalne we wszystkich reżimach jako pismo procesowe ogólne).

### K5 — Uczciwa dokumentacja zamiast „34 komentarzy"

**Problem:** SKILL.md, README.md, version.json deklarowały:
- „34 komentarze doktrynalne" → faktycznie **1 komentarz** (Raglewski) + 1 PDF
- „17 linii orzeczniczych" w SKILL.md i „21 linii" w innych miejscach → faktycznie **10 linii**
- „orzecznictwo SN" → faktycznie 0 plików dla SN/cywilne (są SN/karne 1013 + SN/uchwały 263)

**Naprawa:** wszystkie deklaracje zsynchronizowane z rzeczywistością.
Zostawione TODO dla Sprintu jakości baz LEX (planowane v0.7+):
- uzupełnienie SN/cywilne (pierwszy priorytet — sprawy cywilne mają niedostatek wzmocnień)
- uzupełnienie komentarzy doktrynalnych do realnej deklarowanej liczby
- zwiększenie liczby linii orzeczniczych

### Nowe testy regresyjne (Sprint aktywacji DanacoStyl i audytu szczerości)

`testy/test_S14_gate6_styl.py` — 4 nowe testy:
1. `test_gate6_jest_w_wynikach_audytu` — Gate 6 w `wynik['gates']`
2. `test_gate6_liberalny_nie_blokuje_minimalnego_pisma` — tryb domyślny nie blokuje
3. `test_gate6_zawiera_raport_8pkt` — raport DanacoStyl w `audit_wynik['gate6']`
4. `test_gate6_rygor_zawiera_pole_rygor` — pole `rygor` ustawiane

Pełen suit testów: **898 PASS, 1 skipped** (894 baseline + 4 nowe).

### Pliki release v0.6.1

- `PACKAGE.json` → 0.6.1
- `version.json` → 8.3.14, `ekosystem_version`: 0.6.1, test_count: 898
- `SKILL.md` → opisy zaktualizowane (uczciwe liczby + Gate 6 udokumentowany)
- `README.md` → tabele baz LEX synchronizowane z rzeczywistością
- `CHANGELOG.md` → ten wpis

### Co planowane w Sprint zamknięcia pozostałych luk audytu (v0.6.2)

Pozostałe krytyczne luki z auditu:
- LEX_TRACE w Gate 3 (`waliduj_lex_trace` wpięte w pipeline + persystencja
  `nav.trace[]` w vault per sygnatura)
- walidatory korelacji w `uruchom_compas` (entity_tracking, timeline,
  cross_statements, argumenty_nieoczywiste — funkcje istnieją, niewywoływane)
- Strategia/Mowa/Egzekucja w workflow.py (etapy po AUDIT_OK)
- Gate 5 KRYTYCZNA dla zaskarżeń (zamiast WYSOKA)
- DanacoKoszty w Gate 1 (walidacja opłaty UKSC)
- DanacoContra opcjonalny etap między Ratio a Draft

---

Wersja **8.3.13** (komponent ekosystemu Danaco Core CRS **v0.6.0**) · 3 maja 2026 r.

---

## 🎯 Zmiany w 8.3.13 — Final integration v0.6.0 (Sesja S13)

Release release release. Zamknięcie planu master v8.4.0-dev — 12 sesji
wdrożeniowych, 14 modułów silnika, 894 testów PASS.

### Smoke test E2E

`testy/test_S13_smoke_e2e.py` — 5 testów przechodzi przez 3 reprezentatywne sprawy:
1. **Cywilna**: pozew o zapłatę 87 500 zł (Brief → Proc → właściwość rzeczowa SR → Compas)
2. **Karna**: apelacja od wyroku SR (Brief → Proc → dopuszczalność → Compas)
3. **Administracyjna**: skarga do WSA Gliwice (Brief → Proc → właściwość WSA + miejscowość → Compas)

Plus testy integracji DanacoStrategia z Brief i Dashboard CLI z trybem EMERGENCY.

### Aktualizacja SKILL.md

Sekcja "Pipeline modułowy" zaktualizowana: 14 modułów silnika z wersjami i
oznaczeniem nowych komponentów (DanacoProc, DanacoStyl, DanacoStrategia,
DanacoMowa, DanacoEgzekucja). Dodana zasada **LEX_TRACE obowiązkowa** —
każde cytowanie musi być poprzedzone wywołaniem nawigatora.

### Pliki release v0.6.0

- `PACKAGE.json` → 0.6.0
- `version.json` → 8.3.13 + ekosystem 0.6.0
- `MANIFEST.lock` → regenerowany (2469 plików, 31.9 MB)
- `SKILL.md` → zaktualizowana sekcja 3 (Pipeline)

### Statystyki finalne v0.6.0

| Metryka | v0.5.1 (baseline) | v0.6.0 (integracja końcowa) | Zmiana |
|---|---|---|---|
| Wersja silnika | 8.3.1 | 8.3.13 | +12 patchy |
| Liczba modułów | 9 | 14 | +5 (Proc, Styl, Strategia, Mowa, Egzekucja) |
| Testy PASS | 739 | 894 | +155 testów |
| Pliki silnika | ~80 | ~120 | +40 |
| Mapy forum | 0 | 11 SA + 46 SO + 16 WSA + NSA + SN | nowe |
| Walidatory inżynierskie | 6 | 17 | +11 |
| Wzorce narracyjne SN | 0 | 5 | nowe |

### Faza wdrożenia (zamknięcie)

| Faza | Sesje | Cel | Status |
|---|---|---|---|
| **Faza 1 (priorytet krytyczny)** | reorganizacja orzecznictwa SA, walidatory inżynierskie, LEX_TRACE, DanacoProc, korelacje krossdok | Naprawa hard-blockerów | ✅ |
| **Faza 2 (P1)** | DanacoStyl, DanacoStrategia, DanacoMowa | Rozbudowa jakościowa | ✅ |
| **Faza 3 (P2)** | EMERGENCY fast-path, aktualizacja brzmień przepisów, DanacoEgzekucja, Dashboard CLI | Funkcje uzupełniające | ✅ |
| **Faza 4 (release)** | integracja końcowa | Integration + v0.6.0 | ✅ |

### Pominięte z planu master

- **Aktualizacja brzmień przepisów do stanu 2026-04-01** — **bezprzedmiotowe**.
  Weryfikacja po release v0.6.0 (3 maja 2026 r.) potwierdziła, że bazy
  `przepisy/*.md` zawierają już aktualne metadane front-matter (`publikator`,
  `wersja_od`, `data_konwersji`, `status`). Stan prawny kluczowych kodeksów na
  v0.6.0:

  | Kodeks | wersja_od | Publikator |
  |---|---|---|
  | KK | 2026-01-29 | Dz.U.2025.383 t.j. z 26.03.2025 |
  | KPC | 2026-02-05 | Dz.U.2024.1568 t.j. z 23.10.2024 |
  | KPK | 2026-01-29 | Dz.U.1997.89.556 ze zm. |
  | KC | 2025-12-04 | Dz.U.1964.16.94 ze zm. |
  | KPA | 2025-12-03 | Dz.U.2025.1691 t.j. z 03.12.2025 |
  | PPSA | 2026-02-09 | Dz.U.2002.153.1271 ze zm. |
  | UKSC | 2025-09-23 | Dz.U.2025.1228 t.j. z 08.09.2025 |

  Plan master skreślił sesję aktualizacji brzmień przepisów jako wykonane.

---

Wersja **8.3.12** (komponent ekosystemu Danaco Core CRS v0.5.12) · 3 maja 2026 r.

---

## Zmiany w 8.3.12 — Dashboard CLI + wersjonowanie pism (Sesja S12)

### Nowe komendy CLI w `workflow.py`

- **`workflow.py dashboard`** — zbiorczy widok wszystkich spraw w vault. Tabela z kolumnami: sygnatura, reżim, etap, tryb, liczba wersji pism, ostatnia aktualizacja. Sprawy w trybie EMERGENCY oznaczone bannerem 🚨. Counter EMERGENCY na dole.
- **`workflow.py versions --sygnatura "..."`** — historia wersji pism dla danej sprawy.

### Wersjonowanie pism — `DanacoIndex.save_pismo_versioned(draft)`

Każde wywołanie tworzy nowy katalog `vault/pisma/v{N}/` z plikiem `draft.json`. W vault zapisywany wskaźnik `draft_najnowsza_wersja`.

API:
```python
idx.save_pismo_versioned(draft)        # tworzy v1, v2, ...
idx.list_wersje_pism()                  # [{wersja, profil_pisma, data_kompilacji}, ...]
```

### Rozszerzenie enumów (EMERGENCY fast-path follow-up)

`_ALIASY_TRYBOW` w `danaco_wspolne/enumy.py` rozszerzone o:
- `EMERGENCY` (synonimy: pilne, natychmiast, termin_pilny, awaria)
- `BOOTSTRAP` jako synonim `regular`/`standardowy`/`standard`

`DOZWOLONE_TRYBY` w `brief.py` rozszerzone o `EMERGENCY`.

### Testy

- `testy/test_S12_dashboard_versioning.py` — 8 testów
- Łącznie: **881 → 889 testów PASS**

---

Wersja **8.3.11** (komponent ekosystemu Danaco Core CRS v0.5.11) · 3 maja 2026 r.

---

## Zmiany w 8.3.11 — DanacoEgzekucja: wnioski egzekucyjne i komornicze (Sesja S11)

14. moduł silnika — wsparcie etapu po prawomocności orzeczenia.

### Funkcje

- **`generuj_wniosek_o_klauzule(...)`** — wniosek o nadanie klauzuli wykonalności (art. 776 KPC). Opłata 6 zł.
- **`generuj_wniosek_egzekucyjny(...)`** — wniosek do komornika (art. 796 KPC). 6 sposobów egzekucji: WYNAGRODZENIE, RACHUNEK_BANKOWY, NIERUCHOMOSC, RUCHOMOSCI, INNE_WIERZYTELNOSCI, PRZEDSIEBIORSTWO. Standardowo zawiera wniosek o art. 801 KPC + OGNIVO.
- **`generuj_zazalenie_komornicze(...)`** — skarga na czynności komornika (art. 767 KPC). Termin warning 7 dni. Opłata 50 zł.
- **`oblicz_oplate_komornicza(...)`** — szacunek 10% wartości, min 150 zł, max 50 000 zł. Pokrywa dłużnik (art. 770 KPC).

### Testy

- `testy/test_S11_egzekucja.py` — 11 testów
- Łącznie: **870 → 881 testów PASS**

---

Wersja **8.3.10** (komponent ekosystemu Danaco Core CRS v0.5.10) · 3 maja 2026 r.

---

## Zmiany w 8.3.10 — EMERGENCY fast-path w workflow (Sesja S9)

Skrócona ścieżka pipeline dla sytuacji terminów <48h.

### `EMERGENCY_ETAPY` w `workflow.py`

Mapa skróconej sekwencji modułów:
```
START → BRIEF → PROC → RATIO_FAST → DRAFT → AUDIT_FAST → GOTOWE
```

Pomija:
- DanacoStrategia (wersja 8.3.8) — plan długoterminowy
- DanacoMowa (wersja 8.3.9) — przesłuchania i mowa końcowa
- DanacoCompas — okrojony do minimum (mapowanie akt bez pełnych korelacji)
- DanacoAudit — ograniczony do Gate 0-2 (krytyczne walidatory)

### Nowe API

- `is_tryb_emergency(naglowek) → bool`
- `EMERGENCY_KOMUNIKAT_OSTRZEZENIE` — banner widoczny w `cmd_status`

### Testy

- `testy/test_S9_emergency.py` — 5 testów
- Łącznie: **865 → 870 testów PASS**

---

Wersja **8.3.9** (komponent ekosystemu Danaco Core CRS v0.5.9) · 3 maja 2026 r.

---

## Zmiany w 8.3.9 — DanacoMowa: plan przesłuchań i mowa końcowa (Sesja S8)

13. moduł silnika — wsparcie etapu rozprawowego.

### Funkcje

- **`generuj_plan_przesluchan(swiadkowie, rola_strony)`** — automatyczne dostosowanie strategii pytań:
  - Własny świadek → pytania otwarte, prowadzące, chronologiczne
  - Świadek przeciwnika → pytania kontrolne (TAK/NIE), atakujące wiarygodność
  - 5 typów celów: POTWIERDZENIE_FAKTU, PODWAZENIE_WIARYGODNOSCI, WPROWADZENIE_DOWODU, WYJASNIENIE_KONTEKSTU, CHARAKTER_STRONY

- **`generuj_mowe_koncowa(rezim, rola, teza, zarzuty, dowody, petitum, sila_zarzutow)`** — strukturalna mowa pięciu sekcji:
  1. Rama wprowadzająca (1-2 min)
  2. Stan faktyczny (5-10 min)
  3. Subsumpcja prawna (8-15 min) — z priorytetyzacją zarzutów wg `oblicz_sile_zarzutu`
  4. Rozprawa z przeciwnikiem (5-10 min)
  5. Konkluzja + petitum (2-3 min)
  Konkluzja dostosowana do roli (powod/pozwany/oskarzony/oskarzyciel × cywilny/karny).

- **`generuj_anti_cross(swiadek, fakty, luki, pytania_przewidywane)`** — briefing przygotowujący WŁASNEGO świadka do pytań krzyżowych przeciwnika. 6 zasad ogólnych (prawda + art. 233 KK krzywoprzysięstwo), kotwice faktyczne, świadome luki, przewidywane pytania z rekomendowanymi odpowiedziami.

- **`oblicz_punkty_kluczowe_swiadka(fakty_swiadek, fakty_sporne)`** — oblicza siłę świadka (0-5) na podstawie pokrycia faktów spornych. Heurystyka słów kluczowych — rekomendacja: peryferyjny / istotny / kluczowy.

### Nowe testy

- `testy/test_S8_mowa.py` — 10 testów (4 klasy)
- Łącznie: **855 → 865 testów PASS**

---

Wersja **8.3.8** (komponent ekosystemu Danaco Core CRS v0.5.8) · 3 maja 2026 r.

---

## Zmiany w 8.3.8 — DanacoStrategia: plan długoterminowy sprawy (Sesja S7)

12. moduł silnika — generowanie strategii procesowej obejmującej całą sprawę,
nie tylko pojedyncze pismo.

### Funkcje

- **`generuj_plan_pism(rezim, profil, data_startu)`** — sekwencja pism w cyklu sprawy z planowanymi terminami. Mapa typowych ścieżek dla 6 par (rezim, profil_startowy).
- **`generuj_mape_decyzyjna(rezim, profil)`** — drzewo decyzyjne ze scenariuszami orzeczeń (uwzględnienie/oddalenie/uchylenie/zmiana) i akcjami natychmiastowymi.
- **`oblicz_kosztorys(rezim, profil, wartosc, instancje, biegli, swiadkowie)`** — szacunki kosztów: opłaty sądowe (UKSC), pełnomocnik (rozp. MS taksy adwokackie), biegli, świadkowie. Suma min/max.
- **`generuj_timeline_klienta(rezim, profil)`** — kalendarz wydarzeń dla klienta (kiedy spodziewać się rozprawy/wyroku).
- **`generuj_strategie_pelna(naglowek)`** — agregator wszystkich powyższych.

### Pokrycie

| Reżim | Profil | Plan pism | Mapa decyzyjna | Kosztorys | Timeline |
|---|---|---|---|---|---|
| Cywilny | pozew | ✓ (6 etapów) | ✓ (4 scenariusze) | ✓ (5% UKSC + taksa) | ✓ (8 wydarzeń) |
| Cywilny | odpowiedz | ✓ | — | ✓ | — |
| Karny | apelacja | ✓ | ✓ (3 scenariusze) | — | ✓ |
| Karny | subsydiarny | ✓ | — | — | — |
| Adm. | odwolanie | ✓ | — | — | — |
| Adm. | skarga_wsa | ✓ | ✓ (2 scenariusze) | ✓ (PPSA) | ✓ |

### Nowe testy

- `testy/test_S7_strategia.py` — 13 testów (5 klas)
- Łącznie: **842 → 855 testów PASS**

---

Wersja **8.3.7** (komponent ekosystemu Danaco Core CRS v0.5.7) · 3 maja 2026 r.

---

## Zmiany w 8.3.7 — DanacoStyl: linguistic linter (Sesja S6)

Major patch dodający **11. moduł silnika** — DanacoStyl — odpowiedzialny
za jakość językową pisma procesowego. Audyt v0.5.1 wykazał, że "standard
SN" był opisany w instrukcji DanacoDraft, ale nie był egzekwowany w kodzie
— hedging i puste konkluzje przechodziły walidację jeśli sekcja miała
odpowiednią długość.

### Nowy moduł `danaco_styl/`

```
danaco_styl/
├── __init__.py
├── styl.py                       (linguistic linter — 4 walidatory)
└── zwroty_i_wzorce.json          (katalog 39 zakazanych fraz + 5 wzorców SN)
```

### Katalog zwrotów zakazanych

6 kategorii × różne severity:

| Kategoria | Liczba | Severity |
|---|---|---|
| Hedging | 15 | BLOK |
| Introduktorzy pustych | 9 | OSTRZ |
| Puste konkluzje | 5 | OSTRZ |
| Ataki eskalacyjne | 3 | STYL |
| Warto/należy bezosobowe | 4 | STYL |
| Warunkowe | 3 | OSTRZ |

Każda fraza ze zamiennikiem produkcyjnym.

### 5 wzorców narracyjnych SN

Gotowe szablony argumentacji na poziomie kanonu judykatury:
1. **Art. 233 § 1 KPC — swobodna ocena dowodów** (cywilne odwoławcze)
2. **Venire contra factum proprium** (zasada lojalności procesowej)
3. **Art. 438 pkt 2 KPK — błąd w ustaleniach faktycznych** (apelacje karne)
4. **Ne bis in idem (art. 17 § 1 pkt 7 KPK)**
5. **Naruszenie zasady swobodnej oceny KPK (art. 7)**

Każdy wzorzec ma trzyczęściową strukturę: `wzorzec` (otwarcie) +
`wzmocnienie` (autorytet SN) + `domkniecie` (zamknięcie aplikacyjne).

### Walidatory DanacoStyl

#### `waliduj_styl_sn(tekst, severity_filter=None)`
Skanuje pełny tekst pod kątem zakazanych formuł. Zwraca listę problemów
z pozycją w tekście, kodem, severity i sugerowanym zamiennikiem.

#### `waliduj_most_argumentacyjny(akapit)`
Sprawdza obecność 4 elementów mostu argumentacyjnego:
- TEZA (≥30 znaków, bez hedgingu)
- NORMA (format `art. X § Y k.X.`)
- AUTORYTET (sygnatura lub linia orzecznicza)
- SKUTEK (czasownik performatywny)

#### `oblicz_sile_zarzutu(zarzut) → 1-5`
Punktacja zarzutu w skali 1-5:
- +1 za pełną normę
- +1 za cytowane orzeczenie
- +1 za pinpoint dowodu (D-XX)
- +1 za skutek z czasownikiem performatywnym
- +1 za pełny most argumentacyjny

5 = zarzut na poziomie kanonu SN; 1 = zarzut słaby do natychmiastowej poprawy.

#### `waliduj_lista_kontrolna_8pkt(pismo)`
Pełna lista kontrolna jakości — 8 punktów wg DanacoStyl:
1. Każdy zarzut ma tezę bezwzględną
2. Każdy akapit zamknięty konkluzją procesową
3. Każde orzeczenie ma zdanie aplikacyjne
4. Brak formuł zakazanych
5. Pismo zawiera ≥1 argument nieoczywisty z siedmiotypowego katalogu DanacoCompas
6. Każde twierdzenie ma pinpoint
7. Akapity kluczowe — pełny most argumentacyjny
8. Teza przewodnia powraca w petitum

Zwraca `pass_count: 0-8` + szczegółowy raport per punkt.

### Nowe testy

- `testy/test_S6_danaco_styl.py` — 18 testów (5 klas)
- Łącznie: **824 → 842 testów PASS**

---

Wersja **8.3.6** (komponent ekosystemu Danaco Core CRS v0.5.6) · 3 maja 2026 r.

---

## Zmiany w 8.3.6 — Korelacje krossdok + integracja DanacoProc z workflow (Sesja S5)

### Walidatory korelacji w `danaco_compas/compas.py`

Implementacja trzech operacji korelacyjnych z instrukcji DanacoCompas
(sekcja "Trzy obowiązkowe operacje korelacyjne"):

#### Operacja A — `waliduj_korelacje_entity_tracking()`

Wymusza śledzenie twierdzeń kluczowych podmiotów (osób, spółek, organów)
przez różne dokumenty akt. Każdy podmiot z ≥2 twierdzeniami z różnych źródeł.
Ujawnione rozbieżności → materiał do zarzutu *venire contra factum proprium*.

#### Operacja B — `waliduj_korelacje_timeline()`

Wymusza budowę osi chronologicznej z dokładnością co do dnia, każdy punkt
z dokumentem źródłowym. Wymóg ≥3 zdarzeń (≥10 dla spraw rozwiniętych).
Dopuszcza formaty `YYYY-MM-DD` i `DD.MM.YYYY`.

#### Operacja C — `waliduj_korelacje_cross_statement()`

Wymusza krzyżowe zestawienie twierdzeń — wykrywanie sprzeczności wewnętrznych
i między stronami. Każdy cross-statement: dwa twierdzenia z `doc_id` + opis
sprzeczności ≥30 znaków + użycie procesowe.

### Integracja DanacoProc z `workflow.py`

**Nowy etap pipeline:** `BRIEF_OK → PROC_OK → COMPAS`

```
START → DanacoBrief → BRIEF_OK
       → DanacoProc → PROC_OK         ← NOWY
       → DanacoCompas → COMPAS_OK
       → DanacoRatio → RATIO_OK
       → DanacoDraft → DRAFT_OK
       → DanacoAudit → AUDIT_OK
```

`detect_etap()` rozpoznaje `PROC_OK` po obecności `state['proc_wynik']['ok']`.
Workflow wskazuje `DanacoProc` jako pierwszy moduł po Brief — model nie
wejdzie do Compas dopóki nie zostanie wykonana walidacja właściwości i
dopuszczalności środka.

### Nowe testy

- `testy/test_S5_korelacje_workflow.py` — 15 testów (4 klasy)
- Łącznie: **809 → 824 testów PASS**

### Status Fazy 1 (P0 KRYTYCZNE) — UKOŃCZONA

Sesje od reorganizacji orzecznictwa SA do korelacji krossdok zamknięte. Kamień milowy 1 osiągnięty.

| Sesja | Wersja | Liczba testów | Główny efekt |
|---|---|---|---|
| S1 | 8.3.2 | 749 | Reorganizacja orzecznictwa SA/karne (698 plików) |
| S2 | 8.3.3 | 770 | 4 walidatory inżynierskie z instrukcji |
| S3 | 8.3.4 | 781 | LEX_TRACE — obserwowalność cytowań |
| S4 | 8.3.5 | 809 | DanacoProc + mapa forum (10. moduł silnika) |
| S5 | 8.3.6 | 824 | Korelacje krossdok + integracja DanacoProc z workflow |

---

Wersja **8.3.5** (komponent ekosystemu Danaco Core CRS v0.5.5) · 3 maja 2026 r.

---

## Zmiany w 8.3.5 — DanacoProc: walidator procedury (Sesja S4)

Major patch wprowadzający dziesiąty moduł silnika — **DanacoProc** —
odpowiedzialny za **WARSTWĘ 1 diagnostyki** sprawy. Audyt v0.5.1 wykazał,
że procesowe pomyłki (właściwość miejscowa/rzeczowa, dopuszczalność środka)
były głównym problemem operacyjnym mimo obecnych w bazie odpowiednich
przepisów (KPC art. 16-46, KPK art. 24-31, PPSA art. 13). Brakowało
**dedykowanego modułu** który by te przepisy egzekwował przed analizą
merytoryczną.

### Nowy moduł `danaco_proc/`

```
danaco_proc/
├── __init__.py
├── proc.py                       (435 linii — walidatory)
├── mapa_forum_sa.json            (11 sądów apelacyjnych + SN)
└── mapa_forum_so_wsa.json        (46 SO + 16 WSA + NSA)
```

### Mapa struktury sądowej Polski

Skodyfikowana statyczna mapa: 11 sądów apelacyjnych z obszarami właściwości,
46 sądów okręgowych z mapowaniem do apelacji, 16 wojewódzkich sądów
administracyjnych, NSA, SN. Stan prawny: 2026-04-01, źródło: rozporządzenie
MS z 28 grudnia 2018 r. (Dz.U. 2018 poz. 2548 ze zm.).

**Dla apelacji katowickiej** (siedziba operatora) — pełne mapowanie SR
do SO Bielsko-Biała: SR Bielsko-Biała, SR Cieszyn, SR Żywiec.

### Nowe API

#### `ustal_wlasciwosc_rzeczowa(rezim, profil, wartosc_przedmiotu, typ_czynu, typ_sprawy)`

Algorytm ustalania szczebla sądu (SR/SO/SA/SN/WSA/NSA):

| Reżim | Reguła | Podstawa |
|---|---|---|
| Cywilny | wartość ≤ 100 000 zł → SR; > → SO | art. 16-17 KPC |
| Cywilny | rozwód, separacja, prawo rodzinne, prawa autorskie → SO | art. 17 pkt 1, 2, 4 KPC |
| Karny | zbrodnie + wybrane występki → SO | art. 25 KPK |
| Karny | pozostałe → SR | art. 24 KPK |
| Adm. | skarga na decyzję → WSA | art. 13 § 2 PPSA |
| Adm. | skarga kasacyjna → NSA | art. 173 PPSA |
| Adm. | odwołanie → organ II instancji | art. 127 KPA |

Zwraca: `{szczebel, podstawa_prawna, uzasadnienie, pewnosc}`. Pewność:
WYSOKA (jednoznaczna reguła), ŚREDNIA (wymaga dodatkowej informacji),
NISKA (brak danych).

#### `ustal_wlasciwosc_miejscowa(...)`

Algorytm ustalania miejscowości sądu z hierarchią:
1. **Umowna** (prorogacyjna, art. 46 KPC) — pierwszeństwo bezwzględne
2. **Wyłączna** (art. 38 KPC — nieruchomości) — pomija ogólną
3. **Przemienna** (art. 34 KPC — wykonanie umowy, art. 35 KPC — delikt) — wybór powoda
4. **Ogólna** (art. 27 KPC — zamieszkanie pozwanego)

Reżim karny: art. 31 KPK (miejsce popełnienia → miejsce zamieszkania).
Reżim administracyjny: art. 13 § 2 PPSA (siedziba organu).

#### `waliduj_dopuszczalnosc_srodka(profil, rezim)`

Mapa 11 profili pism × 6 reżimów. Niedopuszczalne kombinacje (np. pozew
w karnym, skarga_wsa w cywilnym) blokują pipeline z kodem `PROFIL_NIEDOPUSZCZALNY`.

#### `waliduj_proc_wstepny(naglowek)`

Walidator preflight uruchamiany po DanacoBrief, przed DanacoCompas:
- Blokada KRYTYCZNA: profil niedopuszczalny w reżimie
- Ostrzeżenie: brak danych do ustalenia właściwości (BRAK_KRYTERIOW_WLASCIWOSCI,
  BRAK_WPS, BRAK_SIEDZIBY_ORGANU)

### Pełen dostęp do bazy LEX bez ograniczeń licencyjnych

Zgodnie z polityką operatora — usunięto wszystkie ograniczenia dostępu
do baz chronionych. `LexNavigator` udostępnia pełną zawartość `linie_orzecznicze/`
i `komentarze/` bez sprawdzania subskrypcji.

### Nowe testy

- `testy/test_S4_proc.py` — 28 testów (6 klas testowych)
- Łącznie: **781 → 809 testów PASS**

### Status integracji

DanacoProc jest dostępny jako standalone moduł. Integracja z `workflow.py`
jako etap między BRIEF_OK i COMPAS — w Sesji korelacji krossdok i integracji DanacoProc z workflow. Aktualnie operator może
go wywołać ręcznie:

```python
from danaco_proc.proc import waliduj_proc_wstepny
problemy = waliduj_proc_wstepny(naglowek_sprawy)
```

---

Wersja **8.3.4** (komponent ekosystemu Danaco Core CRS v0.5.4) · 3 maja 2026 r.

---

## Zmiany w 8.3.4 — LEX_TRACE: obserwowalność cytowań (Sesja S3)

Patch wprowadza system trace'owania wywołań nawigatora LEX. Audyt v0.5.1
wykazał, że walidatory anty-halucynacja sprawdzały **istnienie** cytowanej
sygnatury w bazie, ale nie sprawdzały, czy nawigator został **rzeczywiście
wywołany** przed cytowaniem. Można było halucynacyjnie podać prawdziwą
sygnaturę z pamięci modelu i przejść walidację.

### LexNavigator.trace[]

Każde wywołanie kluczowej metody pobierającej dane z bazy zapisuje wpis
trace z polami: `timestamp`, `metoda`, `args`, `wynik_hash`, `wynik_summary`.

**Instrumentowane metody:**
- `pokaz_artykul(kodeks, art)` — pobiera brzmienie artykułu z bazy `przepisy/`
- `znajdz_orzeczenia_dla_przepisu(przepis)` — wyszukiwanie orzeczeń
- `znajdz_linie_orzecznicze_dla_przepisu(przepis)` — wyszukiwanie linii
- `wzmocnij(przepis, ...)` — agregator orzecznictwa + linii (zapisuje sumarycznie + per orzeczenie)

**Nowe API:**
- `nav.get_trace()` — pełna lista wpisów
- `nav.reset_trace()` — czyszczenie historii (np. między sprawami)
- `nav.trace_zawiera(metoda, args_substring)` — filtr predykatowy

**Pełny dostęp do bazy LEX (bez ograniczeń licencyjnych):** usunięto check
`_ma_chronione_bazy()` w `znajdz_linie_orzecznicze_dla_przepisu()` — silnik
pracuje na pełnej bazie zgodnie z konfiguracją operatora.

### Walidator audytowy `waliduj_lex_trace()`

Sprawdza spójność trace z cytowaniami w piśmie:
1. Wyciąga sygnatury i normy z `draft_pisma`
2. Dla każdej sprawdza czy w `nav.trace[]` jest odpowiadające wywołanie
3. Cytowania bez trace → ostrzeżenie `BRAK_TRACE_LEX` lub `BRAK_TRACE_PRZEPIS`

**Severity: OSTRZEŻENIE (nie blokada).** Walidator jest sygnałem czerwonej
flagi, nie hard-blockerem — vault może być wczytany z poprzedniej sesji
(trace się resetuje), albo operator celowo wstawia sygnaturę z dokumentu
klienta. Twardą blokadą pozostaje `waliduj_orzecznictwo` (sprawdza ISTNIENIE
w bazie).

### Integracja z `walidatory_pelne()`

Funkcja `walidatory_pelne()` zwraca teraz też `lex_trace` jako osobną listę
problemów. Audit Gate 3 widzi pełny obraz — istnienie + trace.

### Nowe testy

- `testy/test_S3_lex_trace.py` — 12 testów (3 klasy)
- Łącznie: **770 → 781 testów PASS** (1 skipped — wymaga konkretnych orzeczeń w bazie)

---

Wersja **8.3.3** (komponent ekosystemu Danaco Core CRS v0.5.3) · 3 maja 2026 r.

---

## Zmiany w 8.3.3 — implementacja walidatorów inżynierskich (Sesja S2)

Patch implementuje 4 walidatory zaspecyfikowane w sekcjach „ROZSZERZENIE
JAKOŚCIOWE" instrukcji modułów (DanacoCompas, DanacoRatio, DanacoDraft) jako
„do implementacji". Audyt v0.5.1 wykazał, że wymuszenia opisane w instrukcjach
nie były egzekwowane w kodzie — model widział tekst, ale nie napotykał blokady.

### Nowe walidatory

| Moduł | Walidator | Lokalizacja | Charakter |
|---|---|---|---|
| Draft | `waliduj_brak_placeholderow()` | `danaco_draft/draft.py` | KRYTYCZNY |
| Draft | `waliduj_bibliografie_obowiazkowa()` | `danaco_draft/draft.py` | KRYTYCZNY (z `--force` możliwym) |
| Ratio | `waliduj_pelna_kotwica_subsumpcji()` | `danaco_ratio/ratio.py` | KRYTYCZNY (5 elementów: norma + próg + fakt + dowód + skutek) |
| Compas | `waliduj_argumenty_nieoczywiste()` | `danaco_compas/compas.py` | ŚREDNI (`--force` pomija; oświadczenie zwolnione) |

### Walidator placeholderów (`waliduj_brak_placeholderow`)

Pismo procesowe nie może wyjść z DanacoDraft z nieuzupełnionym polem szablonu
(np. `[DANE ODBIORCY]`, `[WYDZIAŁ]`, `[Tytuł dokumentu]`). Wzorzec rozpoznaje
nawiasy kwadratowe zawierające napis WIELKIMI literami (≥3 znaki). Skanuje
wszystkie sekcje pisma: komparycję, petitum, uzasadnienie, załączniki.

### Walidator bibliografii (`waliduj_bibliografie_obowiazkowa`)

Każde pismo procesowe wymaga:
- co najmniej 1 cytowanego przepisu (wykrywanego z treści lub eksplicytnej sekcji bibliografii)
- co najmniej 1 cytowanego orzeczenia LUB linii orzeczniczej (poza profilem `oswiadczenie`)

Walidator analizuje treść uzasadnienia w poszukiwaniu wzorców `art. X § Y k.X.`,
sygnatur sądowych (`I CSK 234/22`) oraz odwołań do linii orzeczniczych. Fallback
na vault.wzmocnienia z DanacoRatio.

### Walidator pełnej kotwicy subsumpcji (`waliduj_pelna_kotwica_subsumpcji`)

Pięcioelementowa kotwica wg specyfikacji w `danaco_ratio/instrukcja.md`:

| Element | Wymóg | Walidacja |
|---|---|---|
| **Norma** | `art. X § Y k.X.` (pełen format) | regex |
| **Próg uznania** | wymagany gdy norma zawiera pojęcie nieostre | wykrycie 12 pojęć (rażące, istotne, należyta, ...) |
| **Fakt** | konkretny fakt z akt ≥30 znaków | długość |
| **Dowód** | identyfikator `D-XX` w `zrodla_dokumenty` lub w `fakty` | regex |
| **Skutek** | żądanie procesowe ≥20 znaków z czasownikiem performatywnym | wykrycie 14 czasowników (wnoszę, żądam, uchylić, ...) |

### Walidator argumentów nieoczywistych (`waliduj_argumenty_nieoczywiste`)

Wymusza identyfikację co najmniej jednego argumentu z katalogu siedmiu typów argumentów nieoczywistych
po trzech przebiegach akt:

- **N-1**: zachowanie strony jako dowód (milczenie/opóźnienie/zmiana stanowiska)
- **N-2**: luka dowodowa przeciwnika (art. 6 KC + art. 231 KPC)
- **N-3**: wewnętrzna sprzeczność pism (rozbieżność między pismami)
- **N-4**: błąd kwalifikacyjny sądu I inst.
- **N-5**: argument systemowy/celowościowy (ratio legis, a absurdo)
- **N-6**: nadużycie prawa procesowego (art. 3 KPC)
- **N-7**: venire contra factum proprium (art. 5 KC)

Każdy argument wymaga: kategorii z katalogu, opisu ≥50 znaków, dokumentów
źródłowych, użycia procesowego ≥20 znaków. Dla profilu `oswiadczenie` walidator
zwolniony.

### Integracja z pipeline

- DanacoDraft `uruchom_draft()` wywołuje walidatory placeholderów i bibliografii
  przed zapisem draftu — blokada na poziomie modułu (przed Gate 4 audytu).
- DanacoRatio i DanacoCompas — walidatory dostępne jako standalone funkcje;
  integracja w `uruchom_*()` w kolejnych sesjach (sesja korelacji krossdok i integracji DanacoProc).

### Backward compatibility

Fixture `_baza_drafta()` w `test_a2_architektura.py` zaktualizowane —
dodane cytaty orzecznictwa (V KK 234/18) i odwołanie do linii orzeczniczej
zaspakajające walidator bibliografii. Wszystkie 749 dotychczasowych testów PASS.

### Nowe testy

- `testy/test_S2_walidatory_inzynierskie.py` — 21 testów (4 klasy testowe)
- Łącznie: **749 → 770 testów PASS**

---

Wersja **8.3.2** (komponent ekosystemu Danaco Core CRS v0.5.2) · 3 maja 2026 r.

---

## Zmiany w 8.3.2 — naprawa kategoryzacji orzecznictwa SA (Sesja S1)

Patch release naprawiający krytyczny błąd kategoryzacji w bazie orzecznictwa
wykryty w audycie v0.5.1: 698 wyroków karnych SA (sygnatury II AKa, III AKa,
VIII AKa itd.) było umieszczonych w katalogu `SA/cywilne/`. Brak katalogu
`SA/karne/` powodował, że filtrowanie po reżimie nie działało — model szukając
orzeczeń karnych SA dostawał pustkę i wracał do wiedzy własnej (główna
przyczyna pomyłek proceduralnych w sprawach karnych).

### Reorganizacja struktury bazy orzeczeń

| Przed | Po |
|---|---|
| `SA/cywilne/<rok>/` (zawiera 887 plików, w tym 698 karne) | `SA/cywilne/<rok>/` (189 plików — tylko cywilne i gospodarcze) |
| (brak `SA/karne/`) | `SA/karne/<rok>/` (698 plików — wszystkie wyroki II/III/VIII AKa) |

### Statystyki migracji
- Przeniesione SA/cywilne → SA/karne: **698**
- Pozostawione w SA/cywilne: **189**
- Łączna liczba orzeczeń: 2161 (bez zmian)
- Błędy parsowania front-matter: 0

### Indeksy zregenerowane
- `index_meta.json` — 2161 orzeczeń z pełnymi metadanymi
- `index_sygnatury.json` — 2097 unikalnych sygnatur (używany przez `walidatory_lex.py` Gate 3)
- `index_lex_nr.json` — 2158 numerów LEX
- `index_przepisy.json` — 665 przepisów z orzecznictwem

### Smoke test po reorganizacji
- art. 286 § 1 k.k. (oszustwo): 59 orzeczeń → 54 SA/karne, 3 SA/cywilne (sąd pracy III APa cytujący przepis karny), 2 SN
- art. 233 § 1 k.p.c. (swobodna ocena dowodów): 14 orzeczeń → 0 SA/karne, 13 SA/cywilne, 1 SN — filtrowanie po reżimie działa prawidłowo

### Backward compatibility
- LexNavigator nadal znajduje wyroki SA-karne (test `test_S1_07`)
- Walidatory `walidatory_lex.py` Gate 3/4 działają bez zmian
- Wszystkie 739 dotychczasowych testów PASS

### Nowe testy
- `testy/test_S1_reorganizacja_SA_karne.py` — 10 testów (struktura, klasyfikacja, indeksy, BC)
- Łącznie: **739 → 749 testów PASS**

---

Wersja **8.3.1** (komponent ekosystemu Danaco Core CRS v0.5.1) · 1 maja 2026 r.

---

## Zmiany w 8.3.1 — zamknięcie luk anti-halucynacja (istnienie sygnatur, walidator pisma w workflow, istnienie przepisów, zgodność tez)

Patch release zamykający cztery luki integracyjne wykryte w audycie v8.3.0.
Walidatory anti-halucynacja istniały jako standalone skrypty, ale **nie były
wbudowane w pipeline** — Gate 3/4 sprawdzały tylko formę, nie istnienie
w bazie LEX. LLM mógł wymyślić sygnaturę "I CSK 99999/2050" i przejść do pisma.

### Nowy moduł `danaco_audit/walidatory_lex.py`

Trzy walidatory korzystające z aktualnej infrastruktury LexNavigator:

| Walidator | Zakres | Status |
|---|---|---|
| `waliduj_orzecznictwo()` | sygnatury w bazie LEX (~2163 tezy SN/SA) | istnienie sygnatury + zgodność tezy (TEZA_MISMATCH) |
| `waliduj_przepisy()` | artykuły w 53 kodeksach (16 635 art.) | istnienie przepisu |
| `waliduj_pismo_deep()` | markery hipotez, ID wewnętrznych w piśmie | podpięcie walidatora pisma |

### Integracja z Gate 3 i Gate 4

- **Gate 3 — `gate3_prawo()`** rozszerzona: po istniejącej walidacji formy norm
  i obecności sygnatur, wywołuje `waliduj_orzecznictwo()` i `waliduj_przepisy()`.
  Blokady: `NOT_FOUND` (sygnatura), `NORMA_NOT_FOUND` (przepis).
  Ostrzeżenia: `TEZA_NIESPOJNA` (cytat nie pasuje do tezy), `KODEKS_NIEZNANY`.
- **Gate 4 — `gate4_formalia_narracyjnosc()`** rozszerzona: po hedging-checku
  uruchamia `waliduj_pismo_deep()`, blokuje markery `HIPOTEZA_*`,
  identyfikatory wewnętrzne (D001, AR-1), markery `[do weryfikacji]`.

### Zamknięte luki

| ID | Luka (przed 8.3.1) | Naprawa w 8.3.1 |
|---|---|---|
| L1 | Gate 3 sprawdzał tylko formę sygnatury, nie istnienie w bazie | `waliduj_orzecznictwo()` używa `index_sygnatury.json` (2099 unikalnych sygnatur) |
| L2 | `walidator_pisma.py` istniał, ale nie podpięty do workflow | `waliduj_pismo_deep()` w Gate 4 czyta `draft_pisma` z DanacoIndex |
| L3 | Brak walidatora istnienia przepisu w kodeksie | `waliduj_przepisy()` parsuje normę → `LexNavigator.pokaz_artykul()` |
| L4 | Logika `TEZA_MISMATCH` istniała, ale nie podpięta | `waliduj_orzecznictwo()` wczytuje plik MD i sprawdza fragment cytatu |

### Test integracyjny end-to-end

Stan sprawy z 4 halucynacjami (przepis art. 999 k.p.c., sygnatura I CSK 99999/2050,
marker HIPOTEZA_ORZECZNICZA w piśmie, identyfikator D001) wywołany przez Gate 3+4 →
**4/4 halucynacje zablokowane**.

### Nowe testy

- `testy/test_walidatory_lex.py` — 26 nowych testów pokrywających wszystkie cztery luki anti-halucynacja
- Łącznie: 713 → **739 testów PASS**

### Backward compatibility

Walidatory działają w trybie degradowanym gdy:
- Baza LEX niedostępna (`status_baz()['tryb'] == 'brak_baz'`) → ostrzeżenie, nie blokada
- Walidator_pisma.py niedostępny (np. import error) → ostrzeżenie

Operator może świadomie obejść walidatory używając niezależnego API DanacoIndex,
ale w standardowym workflow (Brief → ... → Audit) Gate 3+4 są wymagane.

---

Wersja **8.3.0** (komponent ekosystemu Danaco Core CRS v0.5.1) · 1 maja 2026 r.

---

## Zmiany w 8.3.0

Major bump silnika realizujący cały plan ROADMAP (wszystkie 11 pozycji wykonane w ramach wydania 0.5.0 ekosystemu, patch 0.5.1 dograł chronioną warstwę LEX).

### Nowe moduły (4)

- `danaco_contra/contra.py` — **R2 czerwony zespół** (macierz kontrargumentów na 6 wymiarach: premisa / inferencja / konkluzja / kontrprzykład / kontr-orzecznictwo / relewantność)
- `danaco_zarzuty/zarzuty.py` — **R3 kreator zarzutów apelacyjnych** (5 podstaw karnych z art. 438 KPK, 4 cywilne z art. 368 § 1 KPC, 2 administracyjne z art. 174 PPSA + podatkowe/pracownicze/ubezpieczeniowe)
- `danaco_render/render.py` — **R6 tryby audience** (pełny / klient / sąd) adaptujące raport audytowy
- `danaco_wspolne/role_stron.py` — **R1 profile ról stron procesowych per reżim** (6 reżimów × właściwe nagłówki strony aktywnej/pasywnej)

### Rozszerzenia istniejących modułów

- `danaco_audit/raport.py` — **R5** executive summary `AUDIT_REPORT.md` + `AUDIT_REPORT.html`, heurystyka pewności 0–100 % z kolor-kodem ZIELONY/ŻÓŁTY/CZERWONY
- `danaco_audit/audit.py` — **R8** szósta bramka **Gate 5** (zarzuty apelacyjne, walidacja siedmiowymiarowa)
- `danaco_audit/terminy.py` — **R4** tabela `TERMINY_USTAWOWE` rozszerzona z 21 do 55 konfiguracji profil + reżim, nowa funkcja `sprawdz_termin_pro()` z pewnością 0–100 % uwzględniającą sposób doręczenia
- `danaco_lex/navigator.py` — **R0** `status_baz()` z trybami `pelny` / `tylko_publiczne` / `brak_baz`, atomowe rozpakowywanie obu warstw (publiczna + chroniona)
- `danaco_index/index.py` — **R7** rozbudowa dashboardu sprawy

### Bramki jakości

Pipeline rozszerzony z 4 do 6 bramek:

| Gate | Zakres |
|---|---|
| Gate 0 | Spójność stanu sprawy (Brief vs Compas) |
| Gate 1 | Termin procesowy + format sygnatury |
| Gate 2 | Subsumpcja: rejestr argumentów, ATUT_WLASNY/PRZECIWNIKA |
| Gate 3 | Kontradyktoryjność: hardkodowane bariery hedgingu |
| Gate 4 | Narracyjność (12 zakazanych zwrotów hedgujących) |
| **Gate 5** | **Zarzuty apelacyjne** (NEW: tylko profile zaskarżeniowe) |

### Pipeline operacyjny (nowy schemat)

```
Brief → Compas → Ratio → Contra → Draft → Zarzuty → Audit (Gate 0–5) → Render → Index
```

### Stan techniczny

- Modułów: 6 → **9**
- Bramek: 4 → **6** (Gate 0–5)
- Konfiguracji terminów: 21 → **55**
- Testów regresyjnych: 490 → **517** (+27)
- `LexNavigator` wspiera 2 warstwy LEX (publiczna + chroniona) z auto-unpack

---

Wersja **8.2.4** (komponent ekosystemu Danaco Core CRS v0.4.6) · 21 marca 2026 r.

---

## Zakres silnika

Danaco LexAI Pro to silnik analizy prawnej i kompilacji pism procesowych z architekturą workflow-driven. Sześć modułów operacyjnych egzekwuje dyscyplinę pracy poprzez twarde wymuszenia w kodzie, nie sugestie tekstowe.

## Architektura modułów

| Moduł | Rola |
|---|---|
| **DanacoBrief** | Wywiad o sprawie — sygnatura, reżim, rola, cel procesowy, tryb pracy. Twarde wymuszenia: 5 pól obowiązkowych, walidacja enumeratów, weryfikacja formatu sygnatury. |
| **DanacoCompas** | Mapowanie akt — tabela COVERAGE z dokumentami, oś chronologiczna, rejestr niespójności. Wymóg: ≥ 1 dokument o roli RDZEŃ, `kluczowe_fakty` ≥ 20 znaków per dokument. |
| **DanacoRatio** | Analiza prawna — subsumpcja, weryfikacja, rejestr argumentów (≥ 3 + ATUT_WLASNY + ATUT_PRZECIWNIKA), macierz ryzyka, PVP A/B/C, rekomendacja strategiczna. Auto-wzmocnienia z bazy LEX (flag `--auto-wzmocnij-z-lex`). |
| **DanacoDraft** | Kompilacja pism procesowych — komparycja, petitum, uzasadnienie, załączniki. Bramka 4 narracyjności (12 zakazanych zwrotów hedgujących). Generowanie DOCX wbudowane lub przez `DocxBridge`. |
| **DanacoAudit** | Bramki jakości Gate 0–4 + 15-punktowa lista kontrolna. Gate 1 wykonuje automatyczną kalkulację terminów dla 21 konfiguracji profil + reżim. |
| **DanacoIndex** | Persystencja vault — `stan_sprawy.json` + checkpointy + auto-regenerator artefaktów (mapa akt, karta kontrolna, dashboard HTML). |

## Komponenty pomocnicze

- **DanacoLexNavigator** (`danaco_lex/navigator.py`) — wyszukiwarka po bazach LEX. API: `wzmocnij()`, `znajdz_orzeczenia_dla_przepisu()`, `pokaz_artykul()`. Auto-unpack baz przy pierwszym użyciu.
- **DanacoKoszty** (`danaco_koszty/koszty.py`) — kalkulator opłat sądowych dla 4 reżimów + heurystyka zwolnień od kosztów.
- **DocxBridge** (`danaco_draft/docx_bridge.py`) — adapter DanacoDraft ↔ Danaco Docx MCP, mapowanie schematów (komparycja, petitum, uzasadnienie), 11 profili pism → 9 typów Docx.
- **Terminy** (`danaco_audit/terminy.py`) — kalkulator terminów procesowych z polskimi świętami i przesuwaniem z weekendu.

## Pipeline operacyjny

```
START → Brief → Compas → Ratio → Draft → Audit → GOTOWE
```

Router (`workflow.py`) wykrywa stan sprawy i wskazuje następny moduł. Każdy moduł ma własną instrukcję (`<modul>/instrukcja.md`).

## Reżimy wspierane

Cywilny (KPC, KC) · karny (KPK, KK, KW) · administracyjny (KPA, PPSA) · podatkowy (OP) · pracowniczy (KP) · ubezpieczeniowy.

## Profile pism (11)

`pozew` · `apelacja` · `zazalenie` · `skarga_kasacyjna` · `skarga_wsa` · `odpowiedz_na_pozew` · `sprzeciw` · `wniosek` · `odwolanie` · `subsydiarny_akt_oskarzenia` · `oswiadczenie`

## Twarde wymuszenia (egzekwowane przez kod)

- DanacoBrief: 5 pól obowiązkowych, format sygnatury, dozwolone enumeraty (reżim, rola, tryb).
- DanacoCompas: ≥ 1 dokument RDZEŃ, format `D-NN`, `kluczowe_fakty` ≥ 20 znaków.
- DanacoRatio: bramka źródłowa (każde subsumpcje musi cytować dokument z COVERAGE), ≥ 3 argumenty z ATUT_WLASNY i ATUT_PRZECIWNIKA, PVP z trzema wariantami A/B/C, rekomendacja ≥ 30 znaków.
- DanacoDraft: profil zgodny z reżimem (Gate 0), komparycja kompletna, ≥ 2 sekcje uzasadnienia, brak hedgingu (12 zakazanych zwrotów).
- DanacoAudit: 5/5 bramek Gate 0–4, 15/15 punktów listy kontrolnej, blokada KRYTYCZNA przy przekroczeniu terminu (Gate 1).

## Stan techniczny

- 517 testów regresyjnych w 18 plikach testowych, czas wykonania poniżej 1 sekundy.
- Pełen pipeline e2e przetestowany: Brief → Compas → Ratio → Draft → Audit z generowaniem DOCX.
- Auto-regeneracja artefaktów po każdej istotnej zmianie vault (mapa akt, karta kontrolna, dashboard HTML).

## Wymagania techniczne

Python 3.10+. Opcjonalnie: `pytest` (testy), `python-docx` (DOCX), `pdfplumber` (PDF), `pytesseract`+`Pillow`+`tesseract-ocr-pol` (OCR).

---

© 2026 Danaco Holding Group sp. z o.o. — grupa kapitałowa Danaco Group.
