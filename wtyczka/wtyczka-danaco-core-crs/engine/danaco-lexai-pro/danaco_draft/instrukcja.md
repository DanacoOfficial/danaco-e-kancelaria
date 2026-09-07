---
name: danaco-draft-instrukcja
description: >-
  Instrukcja modułu draft.py — kompiluje finalne pismo procesowe (komparycja,
  petitum, uzasadnienie, załączniki) wg jednego z 11 profili (pozew, apelacja,
  zażalenie, skarga kasacyjna i inne), wołane przez narzędzie MCP
  studio_draft. Definiuje format wejścia, twarde wymuszenia (min. 3 sekcje
  uzasadnienia, zakaz hedgingu), standard narracji SN, dwa szablony DOCX z
  mapą pól A–J i wymóg niepustej bibliografii LEX. Rozgranicza własny
  wstępny audyt narracyjności od właściwych bramek DanacoGate.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# DanacoDraft — kompilacja pisma procesowego

**Piąty moduł** w łańcuchu — wywoływany po DanacoSubsumpcja. Realizuje kompilację pisma procesowego, standard narracyjny SN, generowanie DOCX, kontrolę pisma i obsługę 11 profili pism.

## Cel modułu

Z gotowej analizy prawnej (DanacoSubsumpcja) zbudować **finalne pismo procesowe** w pełnej strukturze: komparycja → petitum → uzasadnienie → załączniki. Standard SN, język prawniczy, brak hedgingu, pełna subsumpcja.

## Profile pism (wymóg `--profil-pisma`)

| Profil | Reżim | Charakter |
|---|---|---|
| `pozew` | cywilny | Inicjacja postępowania |
| `apelacja` | wszystkie | Środek odwoławczy |
| `zazalenie` | wszystkie | Środek incydentalny |
| `skarga_kasacyjna` | cywilny/karny | Nadzwyczajny środek |
| `skarga_wsa` | administracyjny | Skarga do WSA |
| `odpowiedz_na_pozew` | cywilny | Strona pozwana |
| `sprzeciw` | cywilny/karny | Od nakazu zapłaty / wyroku zaocznego |
| `wniosek` | wszystkie | Wnioski incydentalne |
| `odwolanie` | administracyjny | Od decyzji organu |
| `subsydiarny_akt_oskarzenia` | karny | Pokrzywdzony |
| `oswiadczenie` | wszystkie | Stanowisko procesowe |

## Format wejścia — wymagany przez `draft.py`

### Komparycja

```python
{
    "oznaczenie_sadu": "Sąd Okręgowy w Bielsku-Białej, VII Wydział Karny Odwoławczy",
    "sygnatura": "II K 1329/24",
    "strony": "Oskarżony: Dariusz Naharnowicz\nObrońca: Dariusz Naharnowicz",
    "oznaczenie_pisma": "APELACJA"
}
```

### Petitum (lista wniosków)

```python
[
    {"tresc": "uchylenie zaskarżonego wyroku w całości i umorzenie postępowania na podstawie art. 17 §1 pkt 7 k.p.k. (ne bis in idem)"},
    {"tresc": "ewentualnie — uchylenie zaskarżonego wyroku i przekazanie sprawy sądowi I instancji do ponownego rozpoznania"},
    {"tresc": "zwolnienie oskarżonego od ponoszenia kosztów postępowania apelacyjnego"}
]
```

### Uzasadnienie (lista sekcji ≥3)

```python
[
    {
        "tytul": "I. Stan faktyczny",
        "tresc": "Zaskarżonym wyrokiem z dnia 22 stycznia 2026 roku Sąd Rejonowy... [≥100 znaków]"
    },
    {
        "tytul": "II. Zarzut naruszenia art. 17 §1 pkt 7 k.p.k. (ne bis in idem)",
        "tresc": "W realiach niniejszej sprawy doszło do rażącego naruszenia... [pełna subsumpcja, cytaty SN, wnioski]"
    },
    {
        "tytul": "III. Wnioski końcowe",
        "tresc": "Mając na uwadze powyższe, wnoszę jak w petitum..."
    }
]
```

### Załączniki (opcjonalne)

```python
[
    "Pełnomocnictwo procesowe",
    "Odpis pisma dla strony przeciwnej",
    "Dowód uiszczenia opłaty"
]
```

## TWARDE wymuszenia — `--force` NIE pomaga

`draft.py` zwraca `DraftError` gdy:

- ❌ Ratio nie wykonane (brak `material_do_pisma` lub `strategia_zatwierdzona` w vault)
- ❌ Profil pisma spoza listy 11 dozwolonych
- ❌ Komparycja bez oznaczenia sądu, sygnatury, stron lub oznaczenia pisma
- ❌ Petitum puste (≥1 wniosek wymagany)
- ❌ Wniosek z treścią < 10 znaków
- ❌ Uzasadnienie < 3 sekcje
- ❌ Sekcja uzasadnienia bez tytułu lub treści
- ❌ Sekcja uzasadnienia z treścią < 100 znaków (wymóg merytorycznej argumentacji)
- ❌ **`bramka4_narracyjnosc` (wstępna, wewnętrzna)**: hedging w treści (słowa-bufory: "wydaje się", "być może", "prawdopodobnie", "chyba", "raczej", "podobno", "pewnie", "możliwe że", "sądzę że", "mam wrażenie", "jakby", "niejako")

## `bramka4_narracyjnosc` — wstępny audyt narracyjności (UWAGA: nazwa myląca)

Zanim operator wywoła właściwy audyt DanacoGate (`gate_audyt`), `draft.py` wykonuje **własny, wstępny audyt narracyjności** funkcją `bramka4_narracyjnosc()`:

1. Wyszukanie słów-buforów (lista 12 zakazanych zwrotów, `wykryj_hedging()`)
2. Sprawdzenie minimalnej długości sekcji (≥100 znaków każda)

Gdy wstępny audyt nie przejdzie — `DraftError` z konkretnym wskazaniem czego brakuje.

> **Nie mylić z kanoniczną bramką 4.** Nazwa `bramka4_narracyjnosc` pochodzi z kodu `draft.py` i jest historyczną etykietą myląca co do numeru: **prawdziwa** bramka 4 DanacoGate to *„Formalia + zgodność z briefem"* (`gate4()` w `danaco_audit/gate.py`, sekcja `brief` vs `pismo.realizuje`) — zupełnie inna kontrola. Wstępny audyt narracyjności opisany tutaj jest tematycznie bliższy **bramce 6 (styl/język)**: sprawdza hedging i długość akapitów, czyli dokładnie to, co później ocenia `gate6()` przez `danaco_styl`. Model wykonujący ten moduł powinien traktować `bramka4_narracyjnosc` jako **wewnętrzny alarm wstępny draft.py**, nie jako wynik którejkolwiek z dziesięciu bramek 0–9 — właściwy audyt bramek uruchamia się osobno narzędziem `gate_audyt(katalog_sprawy, sygnatura, ktore=[...])`.

**Filozofia narracji procesowej:** pismo nie hedguje. Zamiast „wydaje się, że doszło do naruszenia" — „doszło do naruszenia". Zamiast „prawdopodobnie sąd" — „sąd". Argument procesowy jest zdecydowany, nawet gdy faktycznie istnieje niepewność (tę adresujemy w wariantach PVP, nie w tekście pisma).

## Generowanie DOCX

Flagą `--generuj-docx` skrypt zapisuje plik DOCX w `<vault>/<sygnatura>/pisma/`:
- Format: Cambria 11pt, interlinia 1.15, nagłówki pogrubione
- Nazwa: `<PROFIL>_<sygnatura>.docx` (np. `APELACJA_II-K-1329-24.docx`)
- Ścieżka awaryjna: gdy `python-docx` niedostępny → zapis jako Markdown (`.md`) z analogiczną strukturą

Generację DOCX zapewnia generator `danaco-tools/docxgen/generator.py` oraz narzędzie serwera `tools_docx_na_pdf` (skład DOCX→PDF przez LibreOffice).

## Po Drafcie zapisane w vault

```python
draft_pisma:           { profil_pisma, komparycja, petitum, uzasadnienie, zalaczniki, ... }
profil_pisma_uzyty:    { profil }
bramka4_wstepna:       { ok, hedging_znaleziony, sekcje_problemowe }
sciezka_docx:          { sciezka }    # gdy --generuj-docx
_meta_etap:            "DRAFT_OK → AUDIT"
checkpoint:            "po-draft"
```

## Łańcuch wywołań (rzeczywisty — narzędzie MCP, nie skrypt)

Nie istnieje żaden `workflow.py`. Operator/model wywołuje **narzędzie serwera MCP `studio_draft`** (`danaco_server/tools/studio.py`), które importuje moduł i woła jego funkcję uruchomieniową:

```
studio_draft(katalog_sprawy, sygnatura, profil_pisma, ...)      # narzędzie MCP
  └─ danaco_draft.draft.uruchom_draft(<katalog vault>, sygnatura, profil, komparycja, petitum, uzasadnienie, ...)
       ├─ _waliduj_kontekst_wstepny(idx)         # Ratio wykonane
       ├─ waliduj_komparycje() + waliduj_petitum() + waliduj_uzasadnienie()
       ├─ bramka4_narracyjnosc(draft)            # wstępny audyt WEWNĘTRZNY (patrz uwaga wyżej — nie kanoniczna bramka 4)
       ├─ _generuj_docx(idx, draft)              # gdy --generuj-docx
       ├─ DanacoIndex.save('draft_pisma', ...)
       ├─ DanacoIndex.checkpoint('po-draft')
       └─ zwraca: nastepny_modul → DanacoAudit (danaco_audit/gate.py)
```

Pierwszy argument funkcji uruchomieniowej wskazuje katalog główny danych sprawy (vault) — narzędzie MCP wyprowadza go z parametru `katalog_sprawy`, więc model nigdy nie podaje tej ścieżki samodzielnie.

## Materiał historyczny

- `skrypty/kompilator_pisma.py` (305 linii), `generowanie_docx.py` (304 linii), `kontrola_pisma.py` (285 linii), `audytor_pisma.py` (350 linii)

## Następny krok

Po Drafcie wywołaj narzędzie MCP **`gate_audyt(katalog_sprawy, sygnatura, ktore=[0,1,2,3,4])`** — realny audyt bramek 0–4 (`danaco_audit/gate.py`, funkcje `gate0`…`gate4`), NIE `bramka4_narracyjnosc` opisaną wyżej. Moduł `danaco_audit` (DanacoAudit) nie ma osobnego pliku `instrukcja.md` — jego trzy pliki źródłowe to `gate.py` (bramki DanacoGate 0–9), `walidatory_etapow.py` (kontrakty etapów) i `terminy.py` (kalkulacja terminów zasilająca bramkę 1); dokumentacja bramek jako całości: `engine/danaco-kontrakty/_bramki.yaml`.

---

## ROZSZERZENIE JAKOŚCIOWE — Standard pisma na poziomie judykatury SN (obowiązuje bezwzględnie)

### Architektura wywodu — teza przewodnia jako leitmotiv

Każde pismo procesowe konstruowane jest wokół jednej dominującej tezy procesowej, formułowanej stanowczo i jednoznacznie, widocznej zarówno w petitum, jak i powracającej jako element domykający każdy kluczowy akapit uzasadnienia. Sąd orzekający musi móc odtworzyć tezę i jej uzasadnienie bez odgadywania intencji strony — pismo, które nie artykułuje tezy przewodniej, jest zbiorem obserwacji, nie argumentem procesowym.

### Standard minimalny zdania w uzasadnieniu

Każde zdanie argumentacyjne budowane według formuły:
`[podmiot z rolą procesową] + [predykat stanowczy, bez hedgingu] + [fakt z zakotwiczeniem] + [norma lub autorytet] + [skutek procesowy]`

**Wzorzec wymagany:**
> *„Pozwany naruszył § 5 ust. 2 umowy z dnia 15 marca 2023 r. poprzez zaniechanie zapłaty wynagrodzenia w terminie określonym w harmonogramie stanowiącym załącznik nr 3 do tejże umowy — wskutek czego zobowiązanie stało się wymagalne z dniem 15 kwietnia 2023 r., rodzącym po stronie powoda, w myśl art. 481 § 1 Kodeksu cywilnego, roszczenie o zapłatę odsetek za opóźnienie od dnia wymagalności do dnia rzeczywistej zapłaty."*

### Agresja prawna — operacyjna definicja

„Agresja prawna" oznacza stanowczość tezy opartej na autorytecie, niezostawiającą sądowi przestrzeni interpretacyjnej bez wyraźnego odstępstwa od utrwalonej linii orzeczniczej. Realizuje ją łańcuch czterech elementów:

1. **Teza bezwzględna** — twierdzenie bez warunku: *„Wyrok Sądu pierwszej instancji narusza art. 233 § 1 KPC w stopniu mającym istotny wpływ na wynik sprawy"* — nie: *„wydaje się, że Sąd mógł naruszyć"*.
2. **Zakotwiczenie normatywne** — pełne brzmienie przepisu z LEX, nie parafraza.
3. **Autorytet orzeczniczy verbatim** — teza cytowana słowo po słowie z pełną metryką (sąd, data, sygnatura, LEX nr) i zdaniem aplikacyjnym wykazującym zastosowanie do stanu faktycznego sprawy.
4. **Domknięcie skutkiem procesowym** — każdy akapit kończy się jednoznacznym żądaniem: uchylenie · zmiana · zasądzenie · oddalenie · przekazanie do ponownego rozpoznania.

### Wzorce narracyjne do użycia przez DanacoDraft

**Wzorzec naruszenia art. 233 § 1 KPC:**
> *„Sąd pierwszej instancji naruszył art. 233 § 1 Kodeksu postępowania cywilnego poprzez dowolną, a nie swobodną ocenę dowodów, polegającą na odmowie przyznania mocy dowodowej zeznaniom świadka [X] w zakresie dotyczącym [okoliczności], pomimo że zeznania te pozostawały spójne wewnętrznie i znajdowały potwierdzenie w treści [dokumentu D-0X z dnia Y]. Sąd Najwyższy konsekwentnie wskazuje, że swobodna ocena dowodów musi uwzględniać całokształt zebranego materiału, zaś pominięcie dowodu bez należytego uzasadnienia narusza zasadę bezpośredniości ([pełna metryka orzeczenia]: „[teza verbatim]"). W stanie faktycznym niniejszej sprawy odmowa dania wiary zeznaniom świadka skutkowała błędnym ustaleniem [faktu], co doprowadziło do [skutek] — wbrew wnioskom płynącym z materiału dowodowego ocenianego w całości."*

**Wzorzec venire contra factum proprium:**
> *„Zachowanie pozwanego w toku niniejszego postępowania jest wewnętrznie sprzeczne i narusza zasadę lojalności procesowej wywodzoną z art. 3 Kodeksu postępowania cywilnego. W odpowiedzi na pozew pozwany twierdził, iż [Y] (pismo z dnia X, k. [strona akt]), tymczasem w korespondencji przedprocesowej z dnia Z — złożonej przez samego pozwanego jako dowód w sprawie (załącznik nr A) — pozwany powoływał się na [twierdzenie sprzeczne]. Zestawienie tych oświadczeń ujawnia fundamentalną niespójność stanowiska procesowego, czyniąc twierdzenie o [kwestia] niewiarygodnym w świetle zasady nemo potest venire contra factum proprium."*

### Bezwzględna lista zakazanych formuł (blokada w draft.py — do rozszerzenia)

| Formuła zakazana | Zamiennik wymagany |
|---|---|
| „wydaje się", „być może", „można przyjąć", „nie można wykluczyć" | Teza stanowcza lub rezygnacja z argumentu |
| „Na wstępie należy wskazać", „Na początku warto zaznaczyć" | Zacznij od tezy materialnej |
| „Jak wynika z powyższego", „W świetle powyższego" | Powtórz konkluzję wprost bez introduktora |
| „Po pierwsze… Po drugie… Po trzecie…" | Narracja z łącznikami logicznymi: „Niezależnie od powyższego", „Co więcej", „Dodatkowo" |
| „Warto podkreślić", „Warto zauważyć", „Należy wskazać" | Podkreśl wprost: „Decydujące znaczenie ma…", „Kluczowym dowodem jest…" |
| „W zależności od okoliczności" | DanacoSubsumpcja ustala i rekomenduje stanowczo |
| „Niniejszym wnoszę" | „[Powód] wnosi…" / „[Strona skarżąca] domaga się…" |
| „pismo ma na celu", „niniejsze pismo" | Wchodzisz od razu w meritum — bez introduktora |

### Nowe wymuszenie w draft.py — do implementacji

```python
HEDGING_ROZSZERZONE = [
    "wydaje się", "być może", "można przyjąć", "nie można wykluczyć",
    "prawdopodobnie", "chyba", "raczej", "podobno", "pewnie",
    "na wstępie należy", "warto podkreślić", "warto zauważyć",
    "jak wynika z powyższego", "po pierwsze", "po drugie",
    "w zależności od okoliczności", "niniejszym wnoszę",
    "pismo ma na celu", "niniejsze pismo"
]

def waliduj_styl_sn(sekcja: str) -> list[str]:
    """Zwraca listę naruszeń stylistycznych. Pusta lista = OK."""
    naruszenia = []
    for fraza in HEDGING_ROZSZERZONE:
        if fraza.lower() in sekcja.lower():
            naruszenia.append(f"STYL_NARUSZENIE: '{fraza}' — zastąp stanowczą tezą")
    # Minimalna długość akapitu argumentacyjnego: 200 znaków
    for i, akapit in enumerate(sekcja.split("\n\n")):
        if 50 < len(akapit) < 200:
            naruszenia.append(f"AKAPIT_ZBYT_KROTKI [{i+1}]: {len(akapit)} znaków — wymóg ≥200 dla akapitu argumentacyjnego")
    return naruszenia
```

### Ośmiopunktowa lista kontrolna jakości — blokuje wejście do DanacoAudit

1. Czy każdy zarzut posiada tezę bezwzględną (nie warunkową)?
2. Czy każdy akapit argumentacyjny zamknięty jest konkluzją procesową?
3. Czy każde przywołane orzeczenie posiada zdanie aplikacyjne wykazujące zastosowanie do tej sprawy?
4. Czy w uzasadnieniu nie pojawia się żadna formuła z listy zakazanej?
5. Czy pismo zawiera co najmniej jeden argument nieoczywisty z kategorii N-1 do N-7 (z „Warstwy 6 — Nieoczywiste kierunki" diagnostyki DanacoSubsumpcja, zob. `danaco_ratio/instrukcja.md`; DanacoCompas nie istnieje w silniku)?
6. Czy każde twierdzenie o faktach posiada pinpoint do dokumentu źródłowego?
7. Czy w każdym akapicie kluczowym i głównym zastosowany jest pełny most argumentacyjny?
8. Czy teza przewodnia pisma powraca w petitum i konkluzji?

Odpowiedź „NIE" na jakikolwiek punkt → `DraftError` z dokładnym wskazaniem naruszenia; DanacoDraft nie generuje pliku DOCX.

---

## SZABLON OBOWIĄZKOWY — dwa szablony operatora (obszerne / krótkie)

### Zasada naczelna

**Każde pismo procesowe generowane przez DanacoDraft musi być wypełnieniem jednego z DWÓCH szablonów operatora**, dobieranego wg klasy pisma:
```
danaco_draft/assets/szablon_pism_obszerne.docx   # pozwy, sprzeciwy, akty oskarżenia, pisma inicjujące i pierwsze stanowiska procesowe
danaco_draft/assets/szablon_pism_krotkie.docx    # wnioski (uzasadnienie/doręczenie/informacja/pełnomocnik/zwolnienie/dowodowy), pisma przewodnie, wszystkie pisma incydentalne
```
Klasę dobiera automatycznie `danaco_draft/generator_pism.klasa_dla_profilu(profil)`. Produkcja wpięta jest jako **PRIORYTET 0** w `DanacoDraft._generuj_docx` (przez `docx_bridge.generuj_pismo_z_szablonu`): silnik otwiera właściwy szablon, podstawia pola (w tym pozycyjnie rolę i kod+miasto nadawcy vs strony przeciwnej), rozwija bloki powtarzalne (petitum, rozdziały uzasadnienia, **załączniki z filtrem `status_zlozenia`** — dokument w aktach sądu się nie załącza), waliduje brak pozostałych placeholderów i zapisuje w `VAULT/pisma/`. Tworzenie dokumentów od zera jest zakazane. Tożsamość nadawcy jest wpisana w szablon — nie podstawiamy. Stary szablon A–J (`szablon_09`) pozostaje wyłącznie ścieżką awaryjną (gdy generator dwuszablonowy jest niedostępny).

### Mapa pól szablonu — obowiązkowe wypełnienie

Szablon zawiera następujące sekcje i pola oznaczone nawiasami kwadratowymi `[...]`. Każde musi zostać wypełnione — żaden placeholder nie może pozostać w gotowym piśmie.

#### Nagłówek (header1 / header2)
```
[Tytuł dokumentu]  → TYTUŁ PISMA (np. APELACJA, WNIOSEK O ZWOLNIENIE OD KOSZTÓW)
[Data]             → data sporządzenia pisma (DD miesiąc RRRR)
```

#### Stopka (footer1)
```
[nr ewidencji wew] → sygnatura wewnętrzna kancelarii lub sygnatura akt sądu
[autor]            → Dariusz Naharnowicz (wpisane na stałe w szablonie)
```

#### A. KOMPARYCJA PROCESOWA
```
[DANE ODBIORCY]    → pełna nazwa sądu/organu
[WYDZIAŁ]          → wydział i jego numer
[adres]            → ulica i numer
[kod pocztowy i miasto]

SYGNATURA AKT:     → sygnatura lub „(do nadania)" jeśli pierwsze pismo
[sąd i wydział]    → pełna nazwa
[ROLA PROCESOWA]   → Powód / Pozwany / Skarżący / Wnioskodawca / Oskarżony
                     (po stronie nadawcy I PO stronie przeciwnej)

Dane przeciwnika:
[IMIĘ I NAZWISKO]  → strona przeciwna
[adres korespondencyjny]
[kod pocztowy i miasto]
[nr pesel lub inne dane identyfikacyjne]
```

#### B. TYTUŁ DOKUMENTU
```
[TYTUŁ - RODZAJ PISMA PROCESOWEGO] → np. APELACJA OD WYROKU SĄDU PIERWSZEJ INSTANCJI
[PODTYTUŁ I ZAKRES PROCESOWY PISMA] → np. w zakresie rozstrzygnięcia o kosztach postępowania
```

#### C. PODSTAWA PRAWNA I FAKTYCZNA
```
C.1. PODSTAWA PRAWA   → wykaz przepisów z pełnym brzmieniem (z LEX)
C.2. PODSTAWA FAKTYCZNA → zwięzłe wskazanie faktów stanowiących podstawę pisma (z akt)
```

#### D. WSTĘP I WPROWADZENIE
Synteza sprawy, oś sporu, cel pisma — max 3–4 akapity, bez wypunktowań, styl narracyjny.

#### E. WNIOSEK O ZABEZPIECZENIE
Wypełnić gdy dotyczy. Jeśli nie dotyczy — pozostawić pusty lub usunąć sekcję.

#### F. PETITUM
Lista wniosków (I. główny; II. ewentualny; III. koszty; IV. wnioski procesowe i dowodowe).

#### G. UZASADNIENIE
5 rozdziałów tytułowanych. **Tytuł rozdziału:** Cambria Bold 11,5 pt.

> **KANON STYLÓW PISMA (źródło prawdy):** Nagłówek 1 (sekcje A.–I.): Garamond 14 pt, RGB(49,105,29), dolne obramowanie. Nagłówek 2 (tytuły rozdziałów): Cambria 11,5 pt Pogrubienie, RGB(46,99,27), wyjustowany. Tytuł pisma: Garamond 16 pt Pogrubienie, wyśrodkowany. Podtytuł: Garamond 12 pt Pogrubienie, wyśrodkowany. Komparycja — nazwa sądu i wydział (adresat): Garamond 14 pt Pogrubienie, do prawej, WIELKIE LITERY. Komparycja — oznaczenia (SYGNATURA AKT i dane sygnatury, ROLA PROCESOWA/strona, STRONA PRZECIWNA, IMIĘ I NAZWISKO STRON, sąd i wydział): Garamond 12 pt Pogrubienie, WIELKIE LITERY. Komparycja — dane adresowe (adresy sądu i stron, PESEL, kontakt): 10,5 pt, wyjustowany. Treść (Normalny): Cambria 11 pt. Źródło prawdy: style szablonu. **Treść rozdziału:** Cambria 11 pt (rozmiar 11,5 dotyczy WYŁĄCZNIE tytułów, nie treści). Każdy rozdział to ciągły wywód narracyjny. Formatowanie treści: interlinia 1,15 | odstęp między akapitami 6 pt | odstęp między rozdziałami górny 9 dolny 3 pt.

#### H. KONKLUZJA I WNIOSKI KOŃCOWE
Zamknięcie wywodu, powtórzenie tezy przewodniej, żądanie w formie stanowczej.

#### I. ZAŁĄCZNIKI
Lista z numeracją:
```
[rodzaj dokumentu - załącznik nr 1];
...
Łączna liczba załączników: [ilość]
```

#### BIBLIOGRAFIA (pole BIBLIOGRAPHY)
Sekcja obowiązkowa w każdym piśmie procesowym. Zawiera:
- cytowane przepisy z LEX (z pełnym brzmieniem i aktualnym stanem prawnym)
- orzecznictwo SN/SA z LEX (pełna metryka: sąd, data, sygnatura, LEX nr, teza verbatim)
- doktrynę prawniczą (komentarze, monografie z bazy LEX — autor, tytuł, rok, wyd., strona)
- linie orzecznicze z bazy Danaco LEX (numer linii, teza, data)

Format każdej pozycji bibliograficznej:
```
[PRZEPIS]    Ustawa z dnia [data] r. — [nazwa aktu] (t.j. Dz.U. z [rok] r. poz. [nr] ze zm.)
[ORZECZENIE] [Sąd], [wyrok/postanowienie] z dnia [data], sygn. akt [sygnatura], LEX nr [nr]: „[teza verbatim]"
[DOKTRYNA]   [Autor], [Tytuł], [Wydawnictwo] [rok], s. [strony]
[LINIA]      Linia orzecznicza nr [nr]: [temat] — [teza syntetyczna]
```

#### J. SPIS TREŚCI
Generowany automatycznie przez pole TOC — model nie wypełnia ręcznie, aktualizacja przez Word przy otwarciu dokumentu.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
