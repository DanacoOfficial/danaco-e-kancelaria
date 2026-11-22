<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# DanacoDraft — kompilacja pisma procesowego

**Piąty moduł** w łańcuchu — wywoływany po DanacoRatio. Realizuje kompilację pisma procesowego, standard narracyjny SN, kontrolę pisma i obsługę 11 profili pism.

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
    "strony": "Oskarżony: Jan Kowalski\nObrońca: adw. [imię i nazwisko]",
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
- ❌ **Kontrola 4 wstępna**: hedging w treści (słowa-bufory: "wydaje się", "być może", "prawdopodobnie", "chyba", "raczej", "podobno", "pewnie", "możliwe że", "sądzę że", "mam wrażenie", "jakby", "niejako")

## Kontrola 4 — wstępny audyt narracyjności

Zanim DanacoAudit wykona pełną kontrolę Gate 0–4, `draft.py` wykonuje **własny wstępny audyt narracyjności**:

1. Wyszukanie słów-buforów (lista 12 zakazanych zwrotów)
2. Sprawdzenie minimalnej długości sekcji (≥100 znaków każda)

Gdy wstępny audyt nie przejdzie — `DraftError` z konkretnym wskazaniem czego brakuje.

**Filozofia narracji procesowej:** pismo nie hedguje. Zamiast „wydaje się, że doszło do naruszenia" — „doszło do naruszenia". Zamiast „prawdopodobnie sąd" — „sąd". Argument procesowy jest zdecydowany, nawet gdy faktycznie istnieje niepewność (tę adresujemy w wariantach PVP, nie w tekście pisma).

## Plik pisma — wyłącznie generator PDF

DanacoDraft nie tworzy pliku DOCX i nie korzysta z szablonów DOCX (ani pism krótkich, ani obszernych; decyzja właściciela z 08.10.2026). Wynikiem modułu jest struktura `draft_pisma` w vault. Plik pisma (PDF) tworzy wyłącznie generator PDF e-kancelaria.app (`infrastruktura/generator-pdf`), wywoływany przez witrynę i Workera na podstawie wyniku silnika.

## Po Drafcie zapisane w vault

```python
draft_pisma:           { profil_pisma, komparycja, petitum, uzasadnienie, zalaczniki, ... }
profil_pisma_uzyty:    { profil }
kontrola4_wstepna:       { ok, hedging_znaleziony, sekcje_problemowe }
_meta_etap:            "DRAFT_OK → AUDIT"
checkpoint:            "po-draft"
```

## Łańcuch wywołań

```
workflow.py → DanacoDraft
  └─ draft.py uruchamia uruchom_draft(root, sygnatura, profil, komparycja, petitum, uzasadnienie, ...)
       ├─ _waliduj_kontekst_wstepny(idx)         # Ratio wykonane
       ├─ waliduj_komparycje() + waliduj_petitum() + waliduj_uzasadnienie()
       ├─ kontrola4_narracyjnosc(draft)            # wstępny audyt
       ├─ DanacoIndex.save('draft_pisma', ...)
       ├─ DanacoIndex.checkpoint('po-draft')
       └─ zwraca: nastepny_modul → DanacoAudit
```

## Materiał historyczny

- `skrypty/kompilator_pisma.py` (305 linii), `generowanie_docx.py` (tylko mapa sprawy i karta kontrolna; bez pisma), `kontrola_pisma.py` (285 linii), `audytor_pisma.py` (350 linii)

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

Odpowiedź „NIE" na jakikolwiek punkt → `DraftError` z dokładnym wskazaniem naruszenia; DanacoDraft nie zapisuje projektu pisma.

---

## Struktura treści pisma

Pismo nie jest wypełnieniem szablonu DOCX. Treść pisma (komparycja, petitum, uzasadnienie, załączniki) DanacoDraft przyjmuje w `draft.json` i zapisuje jako `draft_pisma`; skład graficzny pisma należy do generatora PDF (`infrastruktura/generator-pdf`). Żaden placeholder wielkimi literami w nawiasach kwadratowych (np. `[DANE ODBIORCY]`) nie może pozostać w piśmie (`waliduj_brak_placeholderow`); luki w danych osobowych, sygnaturze i datach zapisuje się małymi literami (np. `[adres pozwanego]`).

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

### Nowe wymuszenie w draft.py — do implementacji

```python
PLACEHOLDER_PATTERN = re.compile(r'\[[A-ZĄĆĘŁŃÓŚŹŻ][^\]]{2,}\]')

def waliduj_brak_placeholderow(tresc: str) -> None:
    """Blokuje pismo z nieuzupełnionymi placeholderami szablonu."""
    remaining = PLACEHOLDER_PATTERN.findall(tresc)
    if remaining:
        raise DraftError(
            f"PLACEHOLDER_NIEZAKONCZONY: {remaining}\n"
            "Wszystkie pola pisma muszą być wypełnione przed zapisem projektu pisma."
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
