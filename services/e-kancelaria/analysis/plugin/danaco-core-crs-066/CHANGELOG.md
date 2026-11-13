# Changelog — Danaco Core CRS

## 0.6.6-ekancelaria — zmiany z 8 października 2026 r. (decyzje właściciela)

- Sygnatury spoza bazy LEX nie blokują: `NOT_FOUND` (SN, NSA, sądy apelacyjne, WSA) i `SYGNATURA_POZA_BAZA` (pozostałe sądy) mają zawsze wagę ostrzeżenia, w treści pisma, w `rulings`, wzmocnieniach, subsumpcjach i rejestrze argumentów (`danaco_audit/walidatory_lex.py`). Gate 3 i `ekancelaria_etapy.py audyt-wyniku` nie obniżają przez nie `ok`; lista `sygnatury_spoza_bazy` (do usunięcia z `rulings` przez silnik) powstaje z ostrzeżeń. Blokują nadal: przepis spoza bazy (`NORMA_NOT_FOUND`) oraz niedostępna albo przerwana baza (`LEX_NIEDOSTEPNA`, `NIEZWERYFIKOWANE`).
- Bez szablonów DOCX: usunięte `danaco_draft/assets/szablon_pism.docx`, `danaco_draft/docx_bridge.py` i całe `danaco-tools/danaco-docx/` (z `szablony/pismo_procesowe.docx`); `draft.py` nie ma `--generuj-docx` ani `_generuj_docx`, a `skrypty/generowanie_docx.py` nie ma typu `pismo`. Plik pisma (PDF) tworzy wyłącznie generator PDF e-kancelaria.app (`infrastruktura/generator-pdf`), wywoływany przez witrynę i Workera.
- Testy: usunięte testy DocxBridge (`test_a2_architektura.py::TestDocxBridge`, trzy testy w `test_R1_role_stron.py`, `test_ai10_bridge_dostaje_nowy_draft`) — dotyczyły usuniętego kodu; nowe: `test_sygnatura_spoza_bazy_sn_nsa_sa_wsa_nie_blokuje`, `test_wtyczka_bez_szablonow_i_sciezki_docx_pisma`.

## 0.6.6-ekancelaria — 7 października 2026 r.

Wydanie dla silnika e-kancelaria.app (decyzja właściciela z 07.10.2026: wersja bez próbnego sądu, starszego referenta i Herbi, bez pytań do klienta w trakcie analizy, wyłącznie na pełnej bazie LEX).

- Usunięta wbudowana mini-baza (`bazy.tar.gz`, `danaco-tools/danaco-lex/`, archiwa `bazy_publiczne`/`bazy_chronione`) oraz `bootstrap.py` i `verify_manifest.py`, które ją rozpakowywały i weryfikowały.
- `danaco_lex/navigator.py`: LexNavigator pyta pełną bazę Danaco LEX przez most MCP `lex-baza-prawa` (`DANACO_LEX_MCP_URL`, domyślnie 127.0.0.1:8013). API 8.3.15 bez zmian; klucze orzeczeń `lex:<id>`; nowe metody `orzeczenie`, `orzeczenie_istnieje`, `wiernosc_cytatu`. Brak zapasu: niedostępna baza → `LexNiedostepny` / tryb `brak_baz`.
- `danaco_audit/walidatory_lex.py`: sygnatury i tezy sprawdzane w pełnej bazie; niedostępna baza blokuje (`LEX_NIEDOSTEPNA`) zamiast ostrzegać.
- Wtyczka Claude Code: `.claude-plugin/plugin.json`, skill `skills/danaco-core-crs/SKILL.md` w trybie e-kancelaria (bez pytań, wyjście JSON, prawo tylko z pełnej bazy).
- Testy: usunięte testy oddzielenia kodu analizy od chronionych baz LEX i testy reorganizacji orzeczeń karnych sądów apelacyjnych (dotyczyły układu mini-bazy), dodany `test_pelna_baza_lex.py`; 915 testów przechodzi.

---


Wersja **0.6.5** · 3 maja 2026 r.

---

## Co nowego w 0.6.5 — paczka linii orzeczniczych #3

Patch release dotyczący wyłącznie baz danych. Silnik Danaco LexAI Pro 8.3.15
bez zmian (924 testy PASS jak w 0.6.4).

### 28 nowych linii orzeczniczych (wszystkie cywilne, KC + KPC)

**Prawo materialne (KC):** dobra osobiste (definicja, ochrona życia
intymnego, osadzeni, naruszyciel) · zasady współżycia społecznego
(art. 5 k.c.) · błąd istotny (art. 84 k.c.) · zbycie rzeczy użyczonej ·
zawezwanie do próby ugodowej · oświadczenia woli redagowane przez sąd.

**Procedura cywilna (KPC):** zastrzeżenie do protokołu (art. 162) ·
konfrontacja świadków · skarga na przewlekłość · wezwanie do usunięcia
braków · kapitalizacja odsetek a WPS · niewskazanie kwoty/żądania ·
nierozpoznanie istoty sprawy · pełnomocnik z urzędu · ponowny wniosek
o zwolnienie od kosztów · badanie postanowień przez sąd II inst. ·
zmiana/uchylenie postanowień (art. 359) · uzupełnienie orzeczenia ·
zasądzenie kosztów procesu · wykładnia orzeczeń · doręczenia ·
prejudycjalność · związanie sądu petitum pozwu.

### Stan baz po 0.6.5

| Baza | 0.6.4 | 0.6.5 |
|---|---|---|
| Linie orzecznicze | 32 | **60** |
| Komentarze | 2 | 2 |
| Wpisy w `index_linie.json` | 34 | **62** |
| Indeks przepisów | 286 mapowań | **380** |
| Indeks orzeczeń | 721 sygnatur | **1 343** |
| Indeks LEX nr | 724 numerów | **1 349** |
| Indeks autorów | 8 | 8 |
| `bazy.tar.gz` | 16 MB | ~17 MB |

### Funkcjonalna konsekwencja

DanacoRatio dla niemal każdej polskiej sprawy cywilnej zwraca teraz
gotowy materiał do zarzutów apelacyjnych: art. 23 k.c. (dobra osobiste),
art. 5 k.c., art. 84 k.c. (błąd), art. 162 k.p.c. (zastrzeżenie),
art. 386 § 4 k.p.c. (nierozpoznanie istoty), art. 102 k.p.c. (koszty),
art. 117 k.p.c. (pełnomocnik z urzędu).

### Pliki release v0.6.5

- `version.json` ekosystemu → **0.6.5** (silnik 8.3.15 bez zmian)
- `bazy.tar.gz` → ~17 MB
- `silnik.tar.gz` → bez zmian
- `PACKAGE.json` → skill_version **0.6.5**, danaco-lex 0.1.12 → 0.1.13

---

Wersja **0.6.4** · 3 maja 2026 r.

---

## Co nowego w 0.6.4 — rozszerzenie linii orzeczniczych

Patch release dotyczący wyłącznie baz danych. Silnik Danaco LexAI Pro 8.3.15
bez zmian (924 testy PASS jak w 0.6.3).

### 23 nowe linie orzecznicze

- **21 linii cywilnych** (KPC) — ciężar dowodu (art. 6 k.c., art. 232 k.p.c.),
  inicjatywa dowodowa, fakty przyznane/niezaprzeczone, domniemania faktyczne,
  zaprzeczenie ogólnikowe, zarzut naruszenia procedury, postanowienie
  dowodowe, teza dowodowa, opinie biegłych, opinie prywatne, świadkowie
  (wiarygodność, zeznania ze słyszenia), uprawdopodobnienie roszczenia
  w postępowaniu zabezpieczającym, WPS, koszty sądowe, pełnomocnik z urzędu,
  przywrócenie terminu, sprzeczność z zasadami współżycia, nierozpoznanie
  istoty sprawy.

- **1 linia karna** (KPK) — skutki procesowe zgłoszenia wniosku o uzasadnienie.

- **1 linia sądowoadministracyjna** (PPSA) — brak zawinienia jako przesłanka
  przywrócenia terminu.

### Stan baz po 0.6.4

| Baza | 0.6.3 | 0.6.4 |
|---|---|---|
| Linie orzecznicze | 9 | **32** |
| Komentarze | 2 | 2 |
| Wpisy w `index_linie.json` | 11 | **34** |
| Indeks przepisów | 202 mapowań | **286** |
| Indeks orzeczeń | 103 sygnatur | **721** |
| Indeks LEX nr | 113 numerów | **724** |
| Indeks autorów | 6 | **8** |
| `bazy.tar.gz` | 16.3 MB | ~17 MB |

### Funkcjonalna konsekwencja

Każda subsumpcja DanacoRatio (z `auto_wzmocnij_z_lex=True`) odwołująca się
do przepisów objętych liniami zwraca teraz pełną teczkę orzecznictwa:
poglądy autorów, cytaty wyroków SN/SA z numerami LEX. LexNavigator obsługuje
wszystkie 5 rodzajów wyszukiwania: po przepisie, po sygnaturze, po numerze
LEX, po autorze, po zagadnieniu.

### Pliki release v0.6.4

- `version.json` ekosystemu → **0.6.4** (silnik 8.3.15 bez zmian)
- `bazy.tar.gz` → ~17 MB
- `silnik.tar.gz` → bez zmian
- `PACKAGE.json` → skill_version **0.6.4**, danaco-lex 0.1.11 → 0.1.12

---

Wersja **0.6.3** · 3 maja 2026 r.

---

## Co nowego w 0.6.3 — rozszerzenie baz LEX o komentarz KPA

Patch release dotyczący wyłącznie baz danych. Silnik Danaco LexAI Pro 8.3.15
bez zmian (924 testy PASS jak w 0.6.2).

### Nowy komentarz: Przybysz, KPA

| Atrybut | Wartość |
|---|---|
| Tytuł | Kodeks postępowania administracyjnego. Komentarz aktualizowany |
| Autor | Piotr Marek Przybysz |
| Publikator | LEX/el. 2026 |
| Stan prawny | 1 lutego 2026 r. |
| Liczba artykułów | 158 |
| Rozmiar MD | 1.29 MB (z 614-stronicowego PDF źródłowego) |

### Stan baz po 0.6.3

| Baza | 0.6.2 | 0.6.3 |
|---|---|---|
| Komentarze doktrynalne | 1 | **2** |
| Linie orzecznicze (wpisy w indeksie) | 10 | **11** |
| Indeks przepisów (mapowania) | 49 | **202** |
| Indeks autorów | 5 | **6** |
| Rozmiar `bazy.tar.gz` | 15.9 MB | **31.1 MB** |

### Funkcjonalna konsekwencja

DanacoRatio z `auto_wzmocnij_z_lex=True` automatycznie pobierze fragment
komentarza Przybysza dla każdej subsumpcji powołującej artykuł KPA.
LexNavigator zwraca komentarz dla wszystkich 158 zindeksowanych artykułów
(`art. 1 k.p.a.` … `art. 268 k.p.a.`).

### Pliki release v0.6.3

- `version.json` ekosystemu → **0.6.3** (silnik 8.3.15 bez zmian)
- `bazy.tar.gz` → 15.9 MB → **31.1 MB**
- `silnik.tar.gz` → bez zmian
- `PACKAGE.json` → skill_version **0.6.3**, danaco-lex 0.1.10 → 0.1.11

---

Wersja **0.6.2** · 3 maja 2026 r.

---

## Co nowego w 0.6.2 — Sprint S15: zamknięcie pozostałych luk audytu

Patch release zamykający 6 pozostałych luk z audytu v0.6.0: LEX_TRACE w Gate 3, walidatory korelacji w Compas, Strategia/Mowa/Egzekucja w workflow, Gate 5 KRYTYCZNA dla zaskarżeń, DanacoKoszty w Gate 1, DanacoContra jako opcjonalny etap.
Razem ze sprintem aktywacji DanacoStyl i audytu szczerości (0.6.1) — wszystkie 12 z 12 luk audytu zamknięte.

### Zmiany silnika (v8.3.14 → v8.3.15)

| Luka | Status v0.6.1 | Status v0.6.2 |
|---|---|---|
| **K2** — LEX_TRACE w Gate 3 | ❌ walidator nie wywoływany, nav.trace pusty | ✅ persystencja per sygnatura w `_lex_trace.json`, Ratio flushuje, Audit walidatuje |
| **K4** — Walidatory korelacji w Compas | ❌ funkcje istniały, nigdy wywoływane | ✅ uruchom_compas przyjmuje 4 parametry, waliduje, zapisuje do vault |
| **W2** — Strategia/Mowa/Egzekucja w workflow | ❌ 0 importów poza testami | ✅ ETAPY_OPCJONALNE + `workflow.py optional` + CLI dla 4 modułów |
| **W3** — Gate 5 KRYTYCZNA dla zaskarżeń | ❌ wszystko WYSOKA, --force pomijał konstrukcyjne braki | ✅ KRYTYCZNA dla braku fragment_wyroku/przepisu/wpływu/duplikatów |
| **W5** — DanacoKoszty w Gate 1 | ❌ kalkulator UKSC niewpięty w Audit | ✅ Gate 1 sprawdza spójność WPS ↔ oplata_uiszczona |
| **W6** — DanacoContra opcjonalny etap | ❌ uruchom_contra istniał, brak routingu | ✅ ETAPY['RATIO_OK'].opcjonalne_etapy = ['DanacoContra'] |

### Nowe komendy CLI

- `workflow.py optional [--sygnatura X]` — listuje opcjonalne moduły (Contra/Strategia/Mowa/Egzekucja),
  z sygnaturą pokazuje kontekst dostępności + flagę ⭐ REKOMENDOWANY dla pasującego profilu pisma
- `audit.py --rygor-styl {liberalny,rygor,sciezka_sn}` (ze sprintu aktywacji DanacoStyl i audytu szczerości)
- `strategia.py --root --sygnatura --profil --data-startu` — generuj plan długoterminowy
- `mowa.py --tryb {plan_przesluchan,mowa_koncowa,pelne}` — przesłuchania i mowa końcowa
- `egzekucja.py --tryb {klauzula,wniosek_komornik,skarga_767,oplata}` — pisma egzekucyjne
- `styl.py --sygnatura X | --plik Y` — standalone walidacja stylu pisma

### Nowe testy regresyjne (sprint zamknięcia pozostałych luk audytu)

Pięć plików × 26 testów:
- `test_S15_lex_trace_persystencja.py` (4 testy)
- `test_S15_korelacje_compas.py` (4 testy)
- `test_S15_gate5_krytyczna.py` (4 testy)
- `test_S15_oplaty_gate1.py` (6 testów)
- `test_S15_workflow_optional.py` (8 testów)

Pełen suit: **924 PASS, 1 skipped** (894 baseline + 4 testy sprintu aktywacji DanacoStyl i audytu szczerości + 26 testów sprintu zamknięcia pozostałych luk audytu). Run time: ~22s.

### Pliki release v0.6.2

- `version.json`: 8.3.14 → **8.3.15** (test_count 898 → 924)
- `PACKAGE.json`: 0.6.1 → **0.6.2**
- `silnik.tar.gz`: rozpakowane w `danaco-lexai-pro/`
- `bazy.tar.gz`: bez zmian (Sprint baz LEX planowany v0.7+)

### Stan po sprincie zamknięcia pozostałych luk audytu

Wszystkie 12 luk audytu v0.6.0 zamknięte. Pipeline ekosystemu jest spójny —
każdy moduł reklamowany w SKILL.md i wymieniony w `required_files` jest faktycznie
wpięty w workflow lub dostępny jako etap opcjonalny, pokryty testami regresyjnymi.

Następny Sprint planowany — uzupełnienie baz LEX (SN/cywilne, dodatkowe komentarze
doktrynalne, rozszerzenie 10 → 21 linii orzeczniczych).

---

Wersja **0.6.1** · 3 maja 2026 r.

---

## Co nowego w 0.6.1 — Sprint S14: aktywacja DanacoStyl + audyt szczerości

Patch release zamykający 4 z 6 krytycznych luk wykrytych w audycie v0.6.0:
**DanacoStyl wpięty w Audit**, **DocxBridge wpięty w Draft**, **profile per reżim (sync profili)**,
**uczciwa dokumentacja stanu baz**. Pozostałe luki LEX_TRACE w Gate 3,
walidatory korelacji w Compas, Strategia/Mowa/Egzekucja w workflow, Gate 5 KRYTYCZNA dla zaskarżeń, DanacoKoszty w Gate 1, DanacoContra jako opcjonalny etap — sprint zamknięcia pozostałych luk audytu (v0.6.2).

### Zmiany silnika (v8.3.13 → v8.3.14)

| Luka | Status v0.6.0 | Status v0.6.1 |
|---|---|---|
| **K1** — DanacoStyl wpięty w Audit | ❌ dead code (mimo deklaracji w SKILL.md) | ✅ wpięty jako Gate 6 z 3 poziomami rygoru (liberalny / rygor / sciezka_sn) |
| **K3** — DocxBridge wpięty w Draft | ❌ pełny szablon pisma z sekcjami od komparycji do bibliografii nieużywany | ✅ DocxBridge → pełny szablon pisma z sekcjami od komparycji do bibliografii → fallback python-docx → fallback Markdown |
| **W1** — Profile per reżim | ❌ rozjazd Audit ↔ Draft (np. `pracowniczy:odwolanie` blokowany w Audit Gate 0 mimo art. 264 KP) | ✅ pełna synchronizacja Audit ↔ Draft, dodane `oswiadczenie` i `skarga_kasacyjna` we wszystkich reżimach gdzie dopuszczalne |
| **K5** — Dokumentacja stanu baz | ❌ deklarowano "34 komentarze, 21 linii, 16635 art." gdy faktycznie 1 komentarz, 10 linii | ✅ uczciwe liczby w SKILL.md, README.md, version.json, PACKAGE.json |

### Audit Gate 6 — co diagnozuje DanacoStyl

W `audit_wynik['gate6']` każda sprawa otrzymuje:
- **`raport_8pkt`** — 8 punktów listy kontrolnej DanacoStyl: 1) teza bezwzględna,
  2) konkluzje akapitów, 3) zdanie aplikacyjne, 4) brak fraz zakazanych, 5) argument
  nieoczywisty z katalogu DanacoCompas, 6) pinpointy D-XX/karty, 7) most argumentacyjny, 8) teza w petitum
- **`sila_zarzutow`** — skala 1-5 per zarzut z `zarzuty_apelacji` z konkretnymi
  rekomendacjami wzmocnienia
- **`procent_mostu_argumentacyjnego`** — % akapitów ≥200 znaków z mostem
  TEZA→NORMA→AUTORYTET→SKUTEK
- **`ostrzezenia`** — lista usterek z propozycjami zamienników (39 fraz katalogu
  `zwroty_i_wzorce.json`)

### Trzy poziomy rygoru Gate 6

```bash
# Domyślny — Gate 6 informacyjny, nie blokuje
python3 audit.py --root <vault> --sygnatura "..." --rygor-styl liberalny

# Pismo do złożenia w I instancji
python3 audit.py --root <vault> --sygnatura "..." --rygor-styl rygor

# Skarga kasacyjna do SN, kasacja, skarga konstytucyjna
python3 audit.py --root <vault> --sygnatura "..." --rygor-styl sciezka_sn
```

### Nowe testy regresyjne (sprint aktywacji DanacoStyl i audytu szczerości)

`testy/test_S14_gate6_styl.py` — 4 nowe testy. Pełen suit: **898 PASS, 1 skipped**
(894 baseline + 4 nowe). Run time: 18s.

### Pliki release v0.6.1

- `version.json`: 8.3.13 → **8.3.14** (test_count 894 → 898)
- `PACKAGE.json`: 0.6.0 → **0.6.1**
- `SKILL.md`: aktualizacja sekcji 1, 3, 8a (NOWA — Gate 6), 9, 10
- `README.md`: aktualizacja tabeli komponentów + sekcji "Stan baz LEX"
- `silnik.tar.gz`: rozpakowane w `danaco-lexai-pro/`
- `bazy.tar.gz`: bez zmian (Sprint baz LEX planowany v0.7+)

### Co planowane w sprincie zamknięcia pozostałych luk audytu (v0.6.2)

- LEX_TRACE w Gate 3 + persystencja `nav.trace[]` w vault per sygnatura
- walidatory korelacji w `uruchom_compas` (entity_tracking, timeline,
  cross_statements, argumenty_nieoczywiste)
- Strategia/Mowa/Egzekucja w workflow.py (etapy po AUDIT_OK)
- Gate 5 KRYTYCZNA dla zaskarżeń (zamiast WYSOKA)
- DanacoKoszty w Gate 1 (walidacja opłaty UKSC)
- DanacoContra opcjonalny etap między Ratio a Draft

---

Wersja **0.5.2** · 1 maja 2026 r.

---

## Co nowego w 0.5.2 — zamknięcie luk anti-halucynacja w bramkach audytu

Patch release zamykający 4 luki integracyjne wykryte w audycie v0.5.1. Walidatory anti-halucynacja istniały jako standalone skrypty, ale **nie były wbudowane w Gate'y** — Gate 3/4 sprawdzały tylko formę, nie istnienie w bazie LEX.

### Zmiany silnika (v8.3.0 → v8.3.1)

Nowy moduł `danaco_audit/walidatory_lex.py` (3 walidatory) podpięty do Gate 3 i Gate 4:

| Luka | Co teraz blokuje Audit |
|---|---|
| **L1** | Halucynowana sygnatura (`I CSK 99999/2050`) → **BLOKADA Gate 3 (NOT_FOUND)** |
| **L2** | Marker hipotezy w piśmie (`HIPOTEZA_ORZECZNICZA`) → **BLOKADA Gate 4 (HIPOTEZA_IN_PLEADING)** |
| **L3** | Nieistniejący przepis (`art. 999 k.p.c.`) → **BLOKADA Gate 3 (NORMA_NOT_FOUND)** |
| **L4** | Cytat tezy nie pasuje do orzeczenia → **OSTRZEŻENIE Gate 3 (TEZA_NIESPOJNA)** |

Walidatory korzystają z aktualnej infrastruktury LexNavigator (indeks_sygnatury.json — 2099 sygnatur, lista 53 kodeksów). Tryb degradowany gdy baza niedostępna.

### Test integracyjny end-to-end

Symulowane pismo z 4 halucynacjami → **4/4 zablokowane** przez Gate 3+4.

### Pozostałe zmiany

- **Test count: 713 → 739** (poprawiona deklaracja w `version.json` — była 517, a faktycznie testów było 713; teraz +26 nowych testów dla czterech luk anti-halucynacji (sygnatura, marker hipotezy, nieistniejący przepis, cytat tezy) = 739)
- `ZNANE_OGRANICZENIA.md` zaktualizowane: nazewnictwo stron (moduł profili ról stron procesowych dobiera per reżim), 55 konfiguracji terminów (DanacoTerminy Pro), nowa sekcja o anti-halucynacji w Gate 3+4

### Bumps wersji

- `danaco-core-crs`: 0.5.1 → **0.5.2**
- `danaco-lexai-pro`: 8.3.0 → **8.3.1**

---

Wersja **0.5.1** · 1 maja 2026 r.

---

## Co nowego w 0.5.1 — rozszerzenie chronionej warstwy LEX (karne)

Patch release rozszerzający bazy o 10 nowych dokumentów chronionych z LEX (głównie karne/proces karny) plus nową kategorię „orzeczenia podobne".

### Nowe materiały w `bazy_chronione.tar.gz`

**9 nowych linii orzeczniczych (karne, KK/KPK):**

| Tytuł | Autor | Rok |
|---|---|---|
| Czyn ciągły a powaga rzeczy osądzonej | Pacura M., Krudysz M. | 2019 |
| Krótki odstęp czasu jako znamię czynu ciągłego | Gabriel-Węglowski M. | 2022 |
| Pojęcie istotnej szkody w kodeksie karnym | Gabriel-Węglowski M. | 2022 |
| Powołanie dowodu z opinii biegłych — silne wzburzenie | Janczukowicz K. | 2019 |
| Przyznanie się i nieprzyznanie się do winy — wpływ na wymiar kary | Janczukowicz K. | 2021 |
| Uprzednia karalność — wpływ na wymiar kary | Janczukowicz K. | 2021 |
| Wskazanie rodzaju zamiaru przestępczego w opisie czynu | Gabriel-Węglowski M. | 2022 |
| Zdrada jako okoliczność usprawiedliwiająca silne wzburzenie | Janczukowicz K. | 2016 |
| Zerwanie przez pokrzywdzonego więzi ze sprawcą — silne wzburzenie | Janczukowicz K. | 2016 |

**1 nowy komentarz tematyczny (fragment komentarza doktrynalnego):**

- **Wróbel W. (red.), Zoll A. (red.), Kodeks karny. Część szczególna. Tom II. Część II. Komentarz do art. 212–277d** (autor fragmentu: Raglewski Janusz, WKP 2017, 29 stron). Indeksowany w `linie_orzecznicze/` jako `komentarz_tematyczny` (zgodnie z konwencją v0.5.0).

**Nowa kategoria: orzeczenia podobne (eksport LEX):**

- `orzeczenia-podobne-do-III-CZ-44.pdf` — 91 stron, eksport listy orzeczeń podobnych do postanowienia SN III CZ 44 (sprawa cywilna). Format specyficzny dla LEX, dostarczony jako PDF (silnik czyta przez `danaco-pdf` / pdfplumber). Nowy katalog `bazy/orzeczenia_podobne_lex/` — natywna obsługa w `LexNavigator` zostaje dorobiona w kolejnej wersji.

### Statystyki bazy linii (po update)

- Dokumentów: 17 → **27** (+10)
- Linii orzeczniczych: 12 → **21** (+9)
- Komentarzy tematycznych: 5 → **6** (+1)
- Nowi autorzy w bazie: Pacura M., Janczukowicz K., Raglewski J. (fragment)
- Janczukowicz Krzysztof — najpłodniejszy autor (5 nowych linii)
- Cytowanych sygnatur w nowych liniach: 112
- Cytowanych przepisów: 31 (top: art. 148 § 4 k.k. — 3×)

### Architektura paczki

- Skill zawiera teraz **dwa archiwa LEX**:
  - `bazy_publiczne.tar.gz` (4.8 MB) — przepisy + orzecznictwo SN/SA + wzory (warstwa publiczna)
  - `bazy_chronione.tar.gz` (2.9 MB) — komentarze + linie orzecznicze + orzeczenia podobne (warstwa LEX/Legalis)
- `LexNavigator` automatycznie wykrywa i rozpakowuje obie warstwy przy pierwszym użyciu. Tryb pełny aktywuje się gdy obecne są obie warstwy.
- Łączna liczba plików w skill: 154 → **155** (limit 200 ✅, zapas 45)
- Łączny rozmiar `.skill`: 5.3 MB → **8.2 MB**

### Bumps wersji

- `danaco-core-crs`: 0.5.0 → **0.5.1**
- `danaco-tools/danaco-lex`: 0.1.8 → **0.1.9**
- `danaco-lexai-pro`: bez zmian (8.3.0)

---

Wersja **0.5.0** · 1 maja 2026 r.

---

## Co nowego w 0.5.0 — wykonanie ROADMAPY (jedenaście pozycji opisanych poniżej)

Wersja 0.5.0 zamyka pełny ROADMAP-owy zakres jedenastu pozycji roadmapy (od oddzielenia kodu analizy od chronionych baz LEX po potok budowania) zaplanowanych po 0.4.6:

### Silnik analizy (rozszerzenia)

- **R1 — Profile ról stron procesowych per reżim.** Nowy moduł `danaco_wspolne/role_stron.py` mapuje sześć reżimów (cywilny, karny, administracyjny, podatkowy, pracowniczy, ubezpieczeniowy) na właściwe nagłówki strony aktywnej i pasywnej oraz listę dozwolonych ról. Zlikwidowano sklejone POWÓD/POZWANY, dla apelacji karnej pismo zaczyna się prawidłowo OSKARŻYCIEL/OSKARŻONY, dla administracyjnej SKARŻĄCY/ORGAN, etc. DocxBridge przekazuje wynikowe nagłówki do generatora DOCX, DanacoBrief i Gate 0 wykonują cross-walidację „rola pasuje do reżimu".
- **R3 — DanacoZarzuty.** Nowy moduł `danaco_zarzuty/zarzuty.py` aktywujący się przy profilach zaskarżeniowych (apelacja, kasacja, zażalenie, skarga kasacyjna, skarga WSA, sprzeciw). Katalog typów zarzutów per reżim: 5 podstaw karnych z art. 438 KPK, 4 cywilne z art. 368 § 1 KPC, 2 administracyjne z art. 174 PPSA, plus podatkowe/pracownicze/ubezpieczeniowe. Twarde wymuszenia: fragment_wyroku ≥ 50 znaków, wplyw_na_wynik ≥ 100 znaków dla zarzutów procesowych, walidacja formatu przepisu, blokada duplikatów po podobieństwie cytatu (≥ 80 %).
- **R2 — DanacoContra (czerwony zespół).** Nowy moduł `danaco_contra/contra.py` budujący macierz kontrargumentów na sześciu wymiarach ataku (premisa / inferencja / konkluzja / kontrprzykład / kontr-orzecznictwo / relewantność). Hard wymuszenia: ≥ 2 kontrargumenty per subsumpcja, ≥ 1 siły WYSOKA / KRYTYCZNA dla całej sprawy, odpowiedz_taktyczna ≥ 30 znaków. Generator szkieletu pozwala operatorowi startować od wypełnionych szablonów per subsumpcja.
- **R6 — DanacoRender (tryb klient/pełnomocnik/sąd).** Nowy moduł `danaco_render/render.py` adaptujący raport audytowy do trzech audience: pełny (kancelaria), uproszczony bez żargonu (klient — filtruje PVP, kontrargument, hedging, subsumpcję), tylko-faktyczny do akt (sąd — bez ocen procentowych i ryzyk).

### Bramki jakości

- **R5 — DanacoAudit Report.** Nowy moduł `danaco_audit/raport.py` generujący executive summary po audycie w dwóch formatach: `AUDIT_REPORT.md` (do notatki kancelaryjnej) oraz `AUDIT_REPORT.html` (responsywny, drukowalny). Heurystyka pewności 0–100 % (50 pp z bramek + 40 pp z listy kontrolnej + 10 pp z rejestru argumentów) i kolor-kod ZIELONY/ŻÓŁTY/CZERWONY. Pole „najmocniejszy argument" (najdłuższy ATUT_WLASNY z dokumentem), „najbardziej ryzykowny akapit" (heurystyka po flagach „swobodna ocena", „pokrzywdzony", „linia orzecznicza"), oraz „najprawdopodobniejszy kontrargument" (zasilane przez DanacoContra).
- **R8 — Gate 5 (zarzuty apelacyjne).** DanacoAudit rozszerzony o szóstą bramkę aktywującą się przy profilach zaskarżeniowych. Walidacja siedmiowymiarowa: fragment_wyroku, format przepisu, wplyw_na_wynik, spójność petitum z zarzutami, granice zaskarżenia (apelacja/kasacja musi określać „w części co do pkt 2" / „w całości"), brak duplikatów, hierarchia mat → proc.
- **R4 — DanacoTerminy Pro.** Tabela `TERMINY_USTAWOWE` rozszerzona z 21 do 55 konfiguracji profil + reżim. Nowe pozycje: apelacja od wyroku zaocznego, sprzeciw od wyroku zaocznego, skarga o wznowienie postępowania (3 miesiące, art. 407 KPC), zażalenie na koszty, wniosek o przywrócenie terminu, skarga konstytucyjna, skarga do ETPCz (4 miesiące po Protokole 15), odwołanie ZUS, skarga na bezczynność, sprzeciw od orzeczenia lekarza orzecznika ZUS, pozew o przywrócenie do pracy (21 dni), zarzuty od nakazu zapłaty, i inne. Nowa funkcja `sprawdz_termin_pro()` zwracająca status (pewny/wymaga_weryfikacji/ryzykowny/krytyczny), pewnosc_pct uwzględniającą sposób doręczenia (ZPO_OSOBISCIE / AWIZO / PROFIL_ZAUFANY / PORTAL_INFORMACYJNY_SADU), dies_a_quo i dies_ad_quem, alerty (weekend, święto), zalecenia operatora (dla ETPCz wyczerpanie środków, dla skargi konstytucyjnej obowiązek adwokata).

### Dashboard i UX

- **R7 — Pasek Pro w dashboardzie.** Nowa sekcja w `dashboard.html` integrująca dane z DanacoAudit Report (ocena ZIELONY/ŻÓŁTY/CZERWONY z pewnością %) i DanacoTerminy Pro (status terminu z Gate 1). Trzy kolumny 40/35/25 prezentujące najmocniejszy argument, najprawdopodobniejszy kontrargument przeciwnika i listę „do poprawy". Stopka z linkami do `AUDIT_REPORT.md` i `AUDIT_REPORT.html`. Renderuje się tylko gdy audit_report jest dostępny — bez audytu dashboard działa po staremu.

### Pipeline i dystrybucja

- **R9 — Smoke test e2e.** Pełny pipeline `make smoke` przechodzi czysto z 7 etapami (Brief → Compas → Ratio → Contra → Draft → Zarzuty → Audit). Plik `przyklady/ratio_analiza.json` znormalizowany — wartości `ocena_ryzyka` w PVP w formie męskiej (WYSOKI/ŚREDNI/NISKI), DanacoRatio waliduje wartość pola.
- **R0 — Separacja silnika od baz chronionych LEX.** Trzy artefakty dystrybucyjne: `engine.skill` (~420 KB — kod silnika + indeksy publiczne), `bazy-publiczne.tar.gz` (przepisy + orzeczenia + wzory), `bazy-chronione.tar.gz` (komentarze + linie orzecznicze, wymaga subskrypcji). Publiczne API `LexNavigator.status_baz()` zwracające jeden z trzech trybów: `pelny` / `tylko_publiczne` / `brak_baz` z czytelnym komunikatem. Aktualizacja LICENCJA.md § 7.4.1 dokumentująca trzywariantową dystrybucję.
- **R10 — Build pipeline.** Nowy `Makefile` na poziomie root z targetami `make build-engine`, `make build-bazy-publiczne`, `make build-chronione`, `make build-full`, `make dist`, `make manifest`, `make verify`, `make pretest`. Każdy target produkuje artefakt w `dist/` z wersją w nazwie pliku.

## Stan techniczny

- **713 testów regresyjnych** PASS (517 wcześniejszych + 196 nowych dla jedenastu pozycji roadmapy). Wykonanie poniżej 17 sekund.
- Pełny pipeline `make smoke` przechodzi w 6 etapach + audyt z 6 bramkami (Gate 0–5).
- Paczka `engine.skill` waży ~420 KB, paczka `full.skill` ~6 MB.
- Wszystkie nowe moduły mają lokalizację względną (portable) z fallbackiem do `/mnt/skills/user/`.
- Mechanizm chronienia baz LEX (`_ma_chronione_bazy()`) zachowuje legalną konfigurację bez subskrypcji — `znajdz_linie_orzecznicze_dla_przepisu()` zwraca pustą listę zamiast rzucać wyjątek.

---

## Wcześniejsze wersje

### 0.4.6 — 1 maja 2026 r.

#### Zakres ekosystemu

Danaco Core CRS w wersji 0.4.6 udostępnił kompletny pipeline prowadzenia polskiej sprawy procesowej, integrując cztery komponenty: Danaco LexAI Pro (silnik analizy prawnej z sześcioma modułami), Danaco LEX (53 ustawy, 2 163 tezy SN i SA, 17 linii orzeczniczych, 33 komentarze, 34 wzory), Danaco Docx (generator DOCX z szablonem A–J), Danaco OCR / PDF (ekstrakcja tekstu).

#### Funkcjonalność

- Pełny pipeline Brief → Compas → Ratio → Draft → Audit z Gate 0–4 i 15-punktową listą kontrolną.
- Auto-wzmocnienia z LEX: dla każdej normy DanacoRatio wyszukiwał 2 najnowsze orzeczenia SN/SA + linię orzeczniczą.
- Auto-regeneracja artefaktów: MAPA_AKT.md, KARTA_KONTROLNA.md, dashboard.html po każdej istotnej zmianie w vault.
- Automatyczna kalkulacja terminów zaskarżenia (21 konfiguracji).
- Kalkulator kosztów postępowania (cywilne, karne, administracyjne, pracownicze).

#### Stan techniczny

- 517 testów regresyjnych przechodziło w czasie poniżej 1 sekundy.
- Paczka instalacyjna `.skill` zawierała 147 plików, 6,0 MB skompresowane.
- Bazy LEX (2 324 plików, 33 MB) spakowane w `bazy.tar.gz` z auto-rozpakowaniem.

---

## Wymagania

- Python 3.10 lub nowszy.
- pytest (do testów regresyjnych) — opcjonalne.
- python-docx (do generowania DOCX przez DocxBridge) — opcjonalne.
- pdfplumber (DanacoPDF) — opcjonalne.
- pytesseract + Pillow + tesseract-ocr-pol (DanacoOCR) — opcjonalne.

## Licencja

Proprietary — Danaco Holding Group sp. z o.o. Szczegółowe warunki w pliku `LICENCJA.md` (11 paragrafów obejmujących status czterech warstw materiału, dozwolony użytek, ograniczenie odpowiedzialności, klauzule RODO i tajemnicy zawodowej, dystrybucja trzywariantowa od 0.5.0).

## Kontakt

Adw. Dariusz Naharnowicz.

---

© 2026 Danaco Holding Group sp. z o.o. — grupa kapitałowa Danaco Group. Wszelkie prawa zastrzeżone.
