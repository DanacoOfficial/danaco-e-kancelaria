# DanacoDraft — kompilacja pisma procesowego

**Piąty moduł** w łańcuchu — wywoływany po DanacoRatio. Realizuje kompilację pisma procesowego, standard narracyjny SN, generowanie DOCX, kontrolę pisma i obsługę 11 profili pism.

## Cel modułu

Z gotowej analizy prawnej (DanacoRatio) zbudować **finalne pismo procesowe** w pełnej strukturze: komparycja → petitum → uzasadnienie → załączniki. Standard SN, język prawniczy, brak hedgingu, pełna subsumpcja.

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
    "strony": "Oskarżony: Dariusz Naharnowicz\nObrońca: adw. Dariusz Naharnowicz",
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
- ❌ **Bramka 4 wstępna**: hedging w treści (słowa-bufory: "wydaje się", "być może", "prawdopodobnie", "chyba", "raczej", "podobno", "pewnie", "możliwe że", "sądzę że", "mam wrażenie", "jakby", "niejako")

## Bramka 4 — wstępny audyt narracyjności

Zanim DanacoAudit wykona pełną kontrolę Gate 0–4, `draft.py` wykonuje **własny wstępny audyt narracyjności**:

1. Wyszukanie słów-buforów (lista 12 zakazanych zwrotów)
2. Sprawdzenie minimalnej długości sekcji (≥100 znaków każda)

Gdy wstępny audyt nie przejdzie — `DraftError` z konkretnym wskazaniem czego brakuje.

**Filozofia narracji procesowej:** pismo nie hedguje. Zamiast „wydaje się, że doszło do naruszenia" — „doszło do naruszenia". Zamiast „prawdopodobnie sąd" — „sąd". Argument procesowy jest zdecydowany, nawet gdy faktycznie istnieje niepewność (tę adresujemy w wariantach PVP, nie w tekście pisma).

## Generowanie DOCX

Flagą `--generuj-docx` skrypt zapisuje plik DOCX w `<vault>/<sygnatura>/pisma/`:
- Format: Cambria 11pt, interlinia 1.15, nagłówki pogrubione
- Nazwa: `<PROFIL>_<sygnatura>.docx` (np. `APELACJA_II-K-1329-24.docx`)
- Fallback: gdy `python-docx` niedostępny → zapis jako Markdown (`.md`) z analogiczną strukturą

Pełniejsza integracja z **danaco-tools/danaco-docx/** (MCP server v1.0.0) — w przyszłej wersji.

## Po Drafcie zapisane w vault

```python
draft_pisma:           { profil_pisma, komparycja, petitum, uzasadnienie, zalaczniki, ... }
profil_pisma_uzyty:    { profil }
bramka4_wstepna:       { ok, hedging_znaleziony, sekcje_problemowe }
sciezka_docx:          { sciezka }    # gdy --generuj-docx
_meta_etap:            "DRAFT_OK → AUDIT"
checkpoint:            "po-draft"
```

## Łańcuch wywołań

```
workflow.py → DanacoDraft
  └─ draft.py uruchamia uruchom_draft(root, sygnatura, profil, komparycja, petitum, uzasadnienie, ...)
       ├─ _waliduj_kontekst_wstepny(idx)         # Ratio wykonane
       ├─ waliduj_komparycje() + waliduj_petitum() + waliduj_uzasadnienie()
       ├─ bramka4_narracyjnosc(draft)            # wstępny audyt
       ├─ _generuj_docx(idx, draft)              # gdy --generuj-docx
       ├─ DanacoIndex.save('draft_pisma', ...)
       ├─ DanacoIndex.checkpoint('po-draft')
       └─ zwraca: nastepny_modul → DanacoAudit
```

## Materiał historyczny

- `skrypty/kompilator_pisma.py` (305 linii), `generowanie_docx.py` (304 linii), `kontrola_pisma.py` (285 linii), `audytor_pisma.py` (350 linii)

## Następny krok

Po Drafcie — **DanacoAudit** wykonuje pełne Gate 0–4. Wracaj do `workflow.py` lub od razu do `danaco_audit/instrukcja.md`.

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
2. **Zakotwiczenie normatywne** — pełne brzmienie przepisu z LEX_MD, nie parafraza.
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
| „W zależności od okoliczności" | DanacoRatio ustala i rekomenduje stanowczo |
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
5. Czy pismo zawiera co najmniej jeden argument nieoczywisty z kategorii N-1 do N-7 (z DanacoCompas)?
6. Czy każde twierdzenie o faktach posiada pinpoint do dokumentu źródłowego?
7. Czy w każdym akapicie kluczowym i głównym zastosowany jest pełny most argumentacyjny?
8. Czy teza przewodnia pisma powraca w petitum i konkluzji?

Odpowiedź „NIE" na jakikolwiek punkt → `DraftError` z dokładnym wskazaniem naruszenia; DanacoDraft nie generuje pliku DOCX.

---

## SZABLON OBOWIĄZKOWY — szablon_pism.docx

### Zasada naczelna

**Każde pismo procesowe generowane przez DanacoDraft musi być wypełnieniem szablonu** zapisanego w:
```
danaco_draft/assets/szablon_pism.docx
```
Tworzenie nowych dokumentów od zera jest bezwzględnie zakazane. Model otwiera szablon przez `DocxBridge`, wypełnia wszystkie pola i zapisuje wynik w `VAULT/pisma/`. Tryb fallback (Cambria 11 pt wbudowany) stosowany wyłącznie gdy MCP DocxBridge jest niedostępny — w takim przypadku model sygnalizuje w czacie: `⚠️ TRYB FALLBACK — szablon MCP niedostępny. Pismo zachowuje strukturę A–J lecz bez formatowania szablonowego.`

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
[autor]            → Dariusz Naharnowicz (pre-filled in template)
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
C.1. PODSTAWA PRAWA   → wykaz przepisów z pełnym brzmieniem (z LEX_MD)
C.2. PODSTAWA FAKTYCZNA → zwięzłe wskazanie faktów stanowiących podstawę pisma (z akt)
```

#### D. WSTĘP I WPROWADZENIE
Synteza sprawy, oś sporu, cel pisma — max 3–4 akapity, bez wypunktowań, styl narracyjny.

#### E. WNIOSEK O ZABEZPIECZENIE
Wypełnić gdy dotyczy. Jeśli nie dotyczy — pozostawić pusty lub usunąć sekcję.

#### F. PETITUM
Lista wniosków (I. główny; II. ewentualny; III. koszty; IV. wnioski procesowe i dowodowe).

#### G. UZASADNIENIE
5 rozdziałów tytułowanych (Cambria Bold 11,5 pt). Każdy rozdział to ciągły wywód narracyjny. Formatowanie: Cambria 11 pt | interlinia 1,15 | odstęp między akapitami 6 pt | odstęp między rozdziałami górny 9 dolny 3 pt.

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
- cytowane przepisy z LEX_MD (z pełnym brzmieniem i aktualnym stanem prawnym)
- orzecznictwo SN/SA z LEX_ORZ (pełna metryka: sąd, data, sygnatura, LEX nr, teza verbatim)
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

### Reguła LEX Omega — brak materiałów w bazie

Gdy DanacoRatio lub DanacoDraft stwierdza, że dla danego przepisu, zagadnienia prawnego lub linii orzeczniczej **baza Danaco LEX nie zawiera wystarczającego materiału** (orzecznictwa, komentarzy doktrynalnych, pełnych brzmień przepisów w aktualnej wersji), model **natychmiast sygnalizuje** to operatorowi w formacie:

```
⚠️ LEX OMEGA WYMAGANE
Brakujący materiał: [dokładny tytuł aktu / zagadnienie / przepis / teza]
Rekomendowane źródło: [orzecznictwo SN dla art. X k.p.c. / komentarz do art. Y / linia orzecznicza Z]
Działanie: Proszę o pobranie z LEX Omega i dodanie do bazy przed kontynuacją pisma.
Status pisma: ZAWIESZONE — akapit [nr] oznaczony AKAPIT_ZABLOKOWANY_LEX_OMEGA
```

Model **nie kontynuuje sporządzania akapitu wymagającego brakującego autorytetu** — oznacza go jako `AKAPIT_ZABLOKOWANY_LEX_OMEGA` i kontynuuje pozostałe akapity, które mają pełne pokrycie w bazie. Zakaz używania `[HIPOTEZA_ORZECZNICZA]` jako substytutu materiałów LEX Omega w finalnych pismach procesowych.

### Procedura wypełnienia szablonu przez DocxBridge

```python
# Wymagany workflow DanacoDraft z szablonem
szablon_path = "danaco_draft/assets/szablon_pism.docx"

# Krok 1: otwarcie szablonu przez DocxBridge
doc = DocxBridge.open_template(szablon_path)

# Krok 2: wypełnienie pól komparycji
doc.fill_section("A", komparycja)  # sąd, strony, sygnatura

# Krok 3: wypełnienie nagłówka i stopki
doc.fill_header({"[Tytuł dokumentu]": tytul_pisma, "[Data]": data})
doc.fill_footer({"[nr ewidencji wew]": sygnatura_akt, "[autor]": "Dariusz Naharnowicz"})

# Krok 4: wypełnienie B–H treścią merytoryczną
doc.fill_section("B", tytul_i_podtytul)
doc.fill_section("C1", podstawa_prawna)   # przepisy z LEX_MD
doc.fill_section("C2", podstawa_faktyczna) # fakty z akt
doc.fill_sections("D_H", uzasadnienie)    # D, E, F, G, H

# Krok 5: bibliografia
doc.fill_bibliography(rejestr_zrodel)   # wszystkie cytowane źródła LEX

# Krok 6: załączniki
doc.fill_section("I", lista_zalacznikow)

# Krok 7: walidacja — brak placeholderów
assert not doc.has_unfilled_placeholders(), "PLACEHOLDER_ERROR"

# Krok 8: zapis
doc.save(f"VAULT/pisma/{profil}_{sygnatura}.docx")
```

### Nowe wymuszenie w draft.py — do implementacji

```python
SZABLON_PATH = "danaco_draft/assets/szablon_pism.docx"
PLACEHOLDER_PATTERN = re.compile(r'\[[A-ZĄĆĘŁŃÓŚŹŻ][^\]]{2,}\]')

def waliduj_brak_placeholderow(tresc: str) -> None:
    """Blokuje pismo z nieuzupełnionymi placeholderami szablonu."""
    remaining = PLACEHOLDER_PATTERN.findall(tresc)
    if remaining:
        raise DraftError(
            f"PLACEHOLDER_NIEZAKONCZONY: {remaining}\n"
            "Wszystkie pola szablonu muszą być wypełnione przed generacją DOCX."
        )

def waliduj_bibliografie(vault) -> None:
    """Wymusza niepustą bibliografię w każdym finalnym piśmie."""
    biblio = vault.get("bibliografia", [])
    if not biblio:
        raise DraftError("BIBLIOGRAFIA_PUSTA: każde pismo musi zawierać sekcję bibliografii "
                         "z co najmniej jednym cytowanym przepisem lub orzeczeniem z LEX.")
    # Minimum: 1 przepis z LEX_MD + 1 orzeczenie z LEX_ORZ
    has_przepis = any(b.get("typ") == "PRZEPIS" for b in biblio)
    has_orzeczenie = any(b.get("typ") == "ORZECZENIE" for b in biblio)
    if not has_przepis:
        raise DraftError("BIBLIOGRAFIA_BRAK_PRZEPISU: brak cytowanego przepisu z LEX_MD.")
    if not has_orzeczenie:
        raise DraftError("BIBLIOGRAFIA_BRAK_ORZECZENIA: brak cytowanego orzeczenia z LEX_ORZ.")
```
