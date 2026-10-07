---
name: subsumpcja-i-argumentacja
description: >-
  Referencja metodyczna: uczy STOSOWAĆ prawo. Definiuje kotwicę 5-elementową
  (norma/próg/fakt/dowód/skutek) jako atom subsumpcji z sentinel-temporalnym i progiem ≥3 kotwic na tezę
  wiodącą, model siły linii S = 0.4·min(ogniwa) + 0.6·geom-EV oraz typologię argumentacji nieoczywistej
  (klauzule generalne, lex specialis, synteza międzygałęziowa, wykładnia celowościowa, a fortiori/contrario).
  Zawiera worked example PRZED/PO. Konsumenci: danaco-ratio, danaco-strategia, danaco-sad, danaco-redakcja.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# References ③ — Subsumpcja, siła linii i argumentacja nieoczywista

> Serce warstwy wiedzy. To dokument, z którego model **nabywa umiejętność rozumowania
> prawniczego** — nie opisuje prawa, lecz uczy je STOSOWAĆ. Trzy filary:
> (1) **kotwica 5-elementowa** — atom subsumpcji (norma/próg/fakt/dowód/skutek);
> (2) **model siły linii** S = 0.4·min(ogniwa) + 0.6·EV (P8) — jak mierzyć, czy linia
> się obroni; (3) **argumentacja nieoczywista** — warstwa twórcza ponad subsumpcją
> klasyczną. Konsumenci: `danaco-ratio` (M4 subsumpcja, M5 argumentacja),
> `danaco-strategia` (M3 wybór linii — formuła S), `danaco-sad` (atak na kotwicę),
> `danaco-redakcja` (E — most z kotwicy). Bramki: 2 (pokrycie dowodowe), 7, 8, 9.

---

## 0. Czym jest subsumpcja i dlaczego samo powołanie przepisu nie wystarcza

Subsumpcja to **podciągnięcie ustalonego faktu pod normę prawną** w celu wyprowadzenia
skutku prawnego. Sąd, stosując prawo, wykonuje sylogizm prawniczy:

```
PRZESŁANKA WIĘKSZA (norma):    jeśli A, to B          (art. 471 KC: jeśli niewykonanie → odszkodowanie)
PRZESŁANKA MNIEJSZA (fakt):    zachodzi A             (pozwany nie wykonał — D-3)
KONKLUZJA (skutek):            zatem B                (pozwany odpowiada za szkodę)
```

Pismo, które **nie dostarcza sądowi gotowej subsumpcji**, zmusza go do jej samodzielnej
budowy — i tym samym oddaje kontrolę nad wynikiem. Powołanie samego przepisu („zgodnie
z art. 471 KC...") to przesłanka większa **bez** mniejszej i bez konkluzji — sylogizm
urwany. Danaco wymusza **kompletność sylogizmu** poprzez kotwicę 5-elementową.

---

## 1. KOTWICA 5-ELEMENTOWA — atom subsumpcji (pełna metodyka)

Kotwica to **jednostka subsumpcji** w architekturze Danaco. Każda teza prawna jest
kotwiczona w pięciu elementach, które muszą wystąpić **łącznie** — brak jednego = kotwica
nie trzyma i nie wchodzi do linii wiodącej.

```
┌─────────────────────────────────────────────────────────────────┐
│  KOTWICA 5-ELEMENTOWA                                            │
│                                                                 │
│  ① NORMA   przepis (art./§/pkt) + brzmienie + zakres            │
│            R1 SENTINEL-TEMPORALNY: data_wejścia ≤ data_zdarzenia │
│            ↓                                                     │
│  ② PRÓG    przesłanki hipotezy normy (warunki zastosowania)     │
│            ↓                                                     │
│  ③ FAKT    konkretne fakty sprawy wypełniające próg (pinpoint W2)│
│            ↓                                                     │
│  ④ DOWÓD   środek dowodowy potwierdzający fakt (pinpoint mapy)   │
│            ↓                                                     │
│  ⑤ SKUTEK  dyspozycja normy → żądanie / zarzut / skutek prawny  │
└─────────────────────────────────────────────────────────────────┘
   SIŁA KOTWICY = siła najsłabszego ogniwa (łańcuch pęka w najsłabszym miejscu)
```

### 1.1 Element po elemencie

**① NORMA.** Przepis z pełnym oznaczeniem i brzmieniem, **z bazy LEX** (nie z pamięci —
bramka 3). Sprawdź **sentinel-temporalny**: jeśli `norma.data_wejścia > zdarzenie.data`,
kotwica **TEMPORALNIE FAIL** — norma nie obowiązywała w chwili zdarzenia i nie wchodzi
do linii (chyba że prawo intertemporalne nakazuje inaczej).

**② PRÓG.** Rozłożenie normy na **przesłanki** (elementy hipotezy). Pytanie metodyczne:
*co dokładnie musi zajść, by skutek nastąpił?* Np. art. 471 KC: (1) ważne zobowiązanie;
(2) niewykonanie/nienależyte wykonanie; (3) szkoda; (4) adekwatny związek przyczynowy;
(5) brak egzoneracji. Każda przesłanka to osobny „zaczep" dla faktu.

**③ FAKT.** Konkretny fakt sprawy wypełniający daną przesłankę, **z pinpointem z W2**
mapy faktów (`danaco-akta`). Nie „pozwany naruszył umowę" (twierdzenie), lecz „pozwany
nie wydał towaru do 20.03.2023 — D-1 §3 ust. 2; D-5".

**④ DOWÓD.** Środek dowodowy potwierdzający fakt, z pinpointem (dokument:strona:akapit;
karta akt; świadek). Brak dowodu = **luka** → wniosek dowodowy. To realizacja ciężaru
dowodu (art. 6 KC) i bramki 2 (pokrycie dowodowe — KRYTYCZNA).

**⑤ SKUTEK.** Dyspozycja normy przełożona na żądanie/zarzut: „pozwany odpowiada
odszkodowawczo w zakresie utraconych korzyści 47 800 zł".

### 1.2 Progi ilościowe (P2 — egzekwowane jako bramka 2)

```
≥ 3 kotwice 5-elementowe per TEZA WIODĄCA   (poniżej = pokrycie niewystarczające → FAIL)
≥ 1 pinpoint dowodowy per KOTWICA            (brak = FAIL dowodowy)
```

Te progi nie są zaleceniem — są **bramką KRYTYCZNĄ**. Linia wiodąca oparta na 1 kotwicy
jest krucha: jeden cios `danaco-sad` ją obala. Trzy niezależne kotwice tworzą redundancję.

### 1.3 Warianty A / B / C i ocena ogniw

Per kotwica buduj **warianty ścieżki prawnej** (A/B/C — różne podstawy prowadzące do tego
samego skutku) — to zabezpieczenie przed obaleniem jednej drogi. Następnie **oceń wagę
każdego ogniwa** (norma/próg/fakt/dowód/skutek w skali pewności): najsłabsze ogniwo
= siła całej kotwicy. To wejście do modelu siły linii (sekcja 2).

---

## 2. MODEL SIŁY LINII — S = 0.4·min(ogniwa) + 0.6·EV (P8)

Linia wiodąca to **łańcuch kotwic**. Jej siła nie jest średnią — bo średnia **ukrywa
najsłabsze ogniwo**, a proces przegrywa się właśnie tam (pięta Achillesa). Dlatego formuła
jest **ważona z jawnym członem minimum**:

```
   S = 0.4 × min(ogniwa) + 0.6 × geom-EV(węzły)

   min(ogniwa)  = siła NAJSŁABSZEGO ogniwa linii          [odsłania Achillesa]
   geom-EV      = geometryczna wartość oczekiwana pewności WSZYSTKICH węzłów
   wagi:  0.4 → ryzyko przegranej (najsłabsze ogniwo)
          0.6 → oczekiwany wynik (całość linii)
```

**Dlaczego geometryczna, nie arytmetyczna EV.** Średnia geometryczna karze nierównomierność:
linia z węzłami pewności {0.9, 0.9, 0.2} ma geom-EV ≈ 0.56, podczas gdy arytmetyczna dałaby
0.67 — geometryczna **nie pozwala silnym ogniwom zamaskować** słabego. To celowe: jeden
węzeł o niskiej pewności realnie ściąga linię w dół.

**Dlaczego osobny człon min().** Nawet jeśli geom-EV jest przyzwoite, pojedyncze ogniwo
o sile 0.2 to punkt, w który uderzy przeciwnik. Człon 0.4·min() **wymusza widoczność**
tego punktu w wyniku S — operator widzi, co linię ciągnie w dół.

### 2.1 Jawne składowe na checkpoincie (M3 strategii)

```
{
  min_ogniwo:  "dowód związku przyczynowego (przesłanka 4)"
  val_min:     0.35
  geom_ev:     0.61
  S_wynik:     0.4×0.35 + 0.6×0.61 = 0.14 + 0.366 = 0.506
}
```

Operator widzi: linia ~0.5, a **najsłabszym punktem jest dowód związku przyczynowego**
(0.35). To kieruje pracę: albo dobierz dowód uzupełniający, albo przygotuj wariant B.

### 2.2 Ranking i wybór linii

```
kandydaci z ratio → kalkulacja S per kandydat → ranking S malejąco
                  → wybór 1–2 linii wiodących (najwyższe S)
                  → linie zapasowe (ranking pozostałych — gotowe dla PETL WARIANT A)
```

`danaco-tool-orchestrator-armata` liczy S. Linia wiodąca wchodzi do **pętli SAD** —
gdzie jej najsłabsze ogniwo jest celem ataku.

---

## 3. Sprzężenie z SAD — kotwica jako cel ataku

Pętla SAD (PETL×3) atakuje OŚ pisma. Warunek FAIL (≥80% przekonania): m.in. **„pęka
subsumpcja (kotwica 5-elementowa się rozpada: NORMA/PRÓG/FAKT/DOWÓD/SKUTEK)"**. Atak
celuje w **najsłabsze ogniwo** zidentyfikowane przez min(ogniwa):

```
   linia_wiodąca  ──►  min(ogniwa) = ④ DOWÓD (0.35)
                          │
                          ▼
   danaco-sad: teza obalająca → ognisko: "brak dowodu związku przyczynowego"
                          │
            ┌─────────────┴─────────────┐
       cios przebija (≥80%)        cios nie przebija (<80%)
       FAIL → wzmocnij linię       PASS → linia BRONI SIĘ
       (dobierz dowód / wariant B)
```

Wniosek metodyczny: **kotwica z mocnym min(ogniwa) jest odporna na SAD**. Inwestowanie
w najsłabsze ogniwo (dowód uzupełniający, druga podstawa) to najskuteczniejsze wzmocnienie.

---

## 4. ARGUMENTACJA NIEOCZYWISTA — warstwa twórcza ponad subsumpcją (M5 ratio)

Subsumpcja klasyczna podciąga fakt pod normę oczywistą. Argumentacja nieoczywista
**znajduje podstawy, których przeciwnik nie widzi** — to przewaga, która wygrywa sprawy
„nie do wygrania". Typologia (SPEC `danaco-ratio` M5):

### 4.1 Typologia z przykładami

```
① KLAUZULE GENERALNE
   art. 5 KC (zasady współżycia społ. / nadużycie prawa); dobra wiara;
   uzasadnione oczekiwania (art. 2 Konstytucji — zasada państwa prawnego)
   PRZYKŁAD: formalnie roszczenie przedawnione, ale powołanie przedawnienia
   = nadużycie prawa (art. 5 KC), gdy dłużnik sam wywołał zwłokę wierzyciela.

② LEX SPECIALIS UKRYTA
   norma szczególna pomijana przez stronę przeciwną, derogująca normę ogólną
   PRZYKŁAD: strona opiera się na ogólnym art. 471 KC, gdy zastosowanie ma
   szczególny reżim odpowiedzialności (np. przewozowej / konsumenckiej) korzystniejszy.

③ SYNTEZA MIĘDZYGAŁĘZIOWA
   łączenie gałęzi: prawo pracy + cywilne; cywilne + administracyjne
   PRZYKŁAD: skutki cywilnoprawne decyzji administracyjnej jako prejudykat.

④ WYKŁADNIA PROKONSTYTUCYJNA I PROEUROPEJSKA
   art. 91 Konstytucji (pierwszeństwo umów międzynar./prawa UE);
   wykładnia zgodna z Konstytucją i dyrektywami (effet utile)
   PRZYKŁAD: interpretacja przepisu krajowego w świetle dyrektywy konsumenckiej.

⑤ WYKŁADNIA CELOWOŚCIOWA (ratio legis)
   sięgnięcie do CELU przepisu, gdy literalna wykładnia prowadzi do absurdu
   PRZYKŁAD: cel ochronny normy uzasadnia rozszerzenie na sytuację nieobjętą literą.

⑥ ARGUMENTY LOGICZNO-PRAWNE
   a contrario  (z przeciwieństwa)  · a maiori ad minus (z większego na mniejsze)
   a fortiori   (tym bardziej)      · analogia legis / iuris
   PRZYKŁAD a fortiori: skoro norma chroni przed lekkim naruszeniem, tym bardziej
   przed rażącym.
```

### 4.2 Kontrprzykłady — kiedy argumentacja nieoczywista jest PUŁAPKĄ

```
✗ Klauzula generalna jako substytut subsumpcji: powołanie art. 5 KC bo brak
  twardej podstawy → sąd traktuje to jako przyznanie słabości linii głównej.
  ZASADA: argumentacja nieoczywista WZMACNIA linię subsumpcyjną, nie zastępuje jej.

✗ Synteza międzygałęziowa na siłę: łączenie gałęzi bez realnego punktu styku →
  argument sztuczny, łatwy do obalenia.

✗ Wykładnia celowościowa wbrew jasnej literze: gdy przepis jest jednoznaczny,
  sięganie do celu = wbrew clara non sunt interpretanda. Stosuj gdy litera zawodzi.

✗ A contrario z normy niezupełnej: wnioskowanie z przeciwieństwa wymaga, by norma
  wyczerpująco regulowała zakres — inaczej wniosek fałszywy.
```

> **Reguła hierarchii warstw:** najpierw zbuduj solidną subsumpcję klasyczną (≥3 kotwice),
> dopiero potem dołóż argumentację nieoczywistą jako **wzmocnienie** lub **wariant zapasowy**.
> Pismo oparte WYŁĄCZNIE na klauzulach generalnych sygnalizuje brak twardej podstawy.

---

## 5. Wzorzec rozumowania — od skutku do kotwicy (krok po kroku)

> 1. **Skutek docelowy:** co chcę osiągnąć (zasądzenie 47 800 zł odszkodowania).
> 2. **Norma:** art. 471 KC (LEX, sentinel-temporalny ✓ — obowiązywał w 2023).
> 3. **Próg:** rozkładam na 4 przesłanki (zobowiązanie / niewykonanie / szkoda / związek).
> 4. **Fakt per przesłanka:** każda przesłanka → fakt z W2 z pinpointem.
> 5. **Dowód per fakt:** każdy fakt → dowód (D-1, D-5, D-9, zeznania k.78); luka w (4)? → wniosek dowodowy.
> 6. **Skutek:** odpowiedzialność odszkodowawcza, utracone korzyści 47 800 zł.
> 7. **Warianty:** A (art. 471), B (art. 477 §1 — zwłoka), C (przewozowa jeśli dotyczy).
> 8. **Kontrola P2 (bramka 2):** czy per teza wiodąca zbudowano ≥ 3 kotwice 5-elementowe? Poniżej progu → dobierz kotwice przed kalkulacją S.
> 9. **Ocena ogniw:** najsłabszy = dowód związku przyczynowego (0.35) → wzmocnij.
> 10. **S:** licz; jeśli min(ogniwa) niski → dobierz dowód, zanim linia wejdzie do SAD.
> 11. **Argumentacja nieoczywista:** dołóż wykładnię celowościową adekwatności jako wzmocnienie.

---

## 5a. WORKED EXAMPLE — kotwica telegraficzna → pełen wywód prozą (PRZED / PO)

Sekcje 1–5 uczą **budować kotwicę** (atom subsumpcji). Ale kotwica to wciąż **forma robocza** — zapis
techniczny, nie pismo. Ten przykład domyka łańcuch: pokazuje, jak gotowa kotwica zostaje przez etap
redakcji **przebudowana w pełen akapit uzasadnienia** — z subsumpcją wyłożoną prozą, antycypacją
zarzutu i jawnością ryzyka. To jest punkt styku tej referencji z `danaco-redakcja` (sekcja E pisma).

**Stan faktyczny (surowy).** Strony zawarły umowę pożyczki 50 000 zł z terminem zwrotu do 30.06.2025;
pożyczkobiorca nie zwrócił kwoty; wierzyciel wysłał wezwanie odebrane 10.07.2025; pozwany twierdzi, że
roszczenie jest przedawnione.

**① PRZED — kotwica w vault (forma telegraficzna):**

```
KOTWICA K-1 (roszczenie o zwrot pożyczki):
  norma:  art. 720 §1 KC w zw. z art. 455 KC  [sentinel-temporalny ✓]
  próg:   (a) zawarcie umowy (b) wydanie przedmiotu (c) nadejście terminu zwrotu (d) brak zwrotu
  fakt:   (a)+(b) umowa 2.01.2023, przelew 50 000; (c) termin 30.06.2025; (d) brak zwrotu
  dowód:  umowa k.7; potwierdzenie przelewu k.9; wezwanie + ZPO k.12
  skutek: roszczenie wymagalne, zasadne co do zasady i wysokości
zarzut przeciwnika (vault.sad — przedawnienie, odparty):
  pozew wniesiony 5.08.2025 < upływ terminu przedawnienia → zarzut bezzasadny
ryzyko (vault, do oznaczenia): jeśli data doręczenia wezwania zakwestionowana → wpływ na datę odsetek
```

**② PO — trzy akapity uzasadnienia, poziom ELITARNY.** Kotwica rozwinięta w argument główny;
antycypacja zarzutu przedawnienia (zasada 7); jawność ryzyka (zasada 8) — każdy element vault
przekuty w prozę:

> **Argument główny (rozwinięcie kotwicy):**
>
> Powód dochodzi zwrotu kwoty pożyczki udzielonej pozwanemu na podstawie umowy z dnia 2 stycznia
> 2023 r. Zawarcie umowy oraz wydanie przedmiotu pożyczki wynikają z umowy pisemnej oraz z
> potwierdzenia przelewu kwoty 50 000 zł (dowód: umowa pożyczki, k. 7; potwierdzenie przelewu, k. 9).
> Strony oznaczyły termin zwrotu na dzień 30 czerwca 2025 r., co — w świetle art. 720 § 1 k.c. w związku
> z art. 455 k.c. — czyni roszczenie wymagalnym z upływem tej daty. Pozwany nie spełnił świadczenia
> mimo wezwania do zapłaty doręczonego w dniu 10 lipca 2025 r. (dowód: wezwanie wraz z potwierdzeniem
> odbioru, k. 12). Wszystkie przesłanki roszczenia o zwrot pożyczki — zawarcie umowy, wydanie jej
> przedmiotu, nadejście terminu zwrotu oraz brak spełnienia świadczenia — zostały zatem wykazane, wobec
> czego żądanie jest zasadne co do zasady i co do wysokości.
>
> **Antycypacja i neutralizacja zarzutu przedawnienia (zasada 7):**
>
> Na uwzględnienie nie zasługuje podniesiony przez pozwanego zarzut przedawnienia. Roszczenie stało się
> wymagalne z dniem 30 czerwca 2025 r., a pozew wniesiono w dniu 5 sierpnia 2025 r., a zatem przed
> upływem terminu przedawnienia. Twierdzenie pozwanego o wcześniejszej wymagalności nie znajduje oparcia
> w treści umowy, która jednoznacznie wiąże wymagalność z oznaczonym terminem zwrotu. Zarzut ten
> pozostaje bezzasadny i nie może niweczyć dochodzonego roszczenia.
>
> **Jawność ryzyka (zasada 8) — gdy materiał niepełny:**
>
> Z ostrożności należy wskazać, że w razie zakwestionowania daty doręczenia wezwania konieczne będzie
> jej wykazanie dowodem doręczenia; brak tego dowodu mógłby wpłynąć na ocenę daty początkowej naliczania
> odsetek. Ryzyko to ogranicza złożony do akt zwrotny dowód doręczenia (k. 12).

**③ Anatomia przebudowy — co subsumpcja telegraficzna zyskała w prozie:**

| Element kotwicy (PRZED) | Operacja redakcyjna | Kształt w prozie (PO) |
|---|---|---|
| `próg: (a)…(d)` (lista przesłanek) | rozłożenie na zdania, każda przesłanka z faktem i dowodem | cztery przesłanki wyłożone kolejno, zamknięte subsumpcją zbiorczą |
| `dowód: k.7, k.9, k.12` | wplecenie pinpointu w tok, nie w nawias techniczny | „(dowód: umowa pożyczki, k. 7; potwierdzenie przelewu, k. 9)" |
| `norma: 720 §1 w zw. 455` | wprowadzenie w funkcji wykładni („co czyni roszczenie wymagalnym") | zdanie wiążące fakt z normą, nie samo powołanie |
| `zarzut przedawnienia (odparty)` | osobny akapit antycypacyjny — zasada 7 | „Na uwzględnienie nie zasługuje… zarzut przedawnienia…" |
| `ryzyko (do oznaczenia)` | osobny akapit jawności — zasada 8, formuła „Z ostrożności" | nazwanie ryzyka + wskazanie środka jego ograniczenia |
| `skutek` | konkluzja stanowcza | „żądanie jest zasadne co do zasady i co do wysokości" |

**④ Wniosek metodyczny.** Subsumpcja w vault to **sylogizm w postaci tabeli**; subsumpcja w piśmie to
**sylogizm wyłożony tak, że sąd nie musi nic dobudowywać**. Redakcja nie dodaje prawa — przekłada
gotowy sylogizm na ciągły wywód, w którym przesłanka większa (norma), mniejsza (fakt z dowodem) i
konkluzja (skutek) są **jawnie połączone**, a najsłabsze ogniwo (tu: data doręczenia → ryzyko odsetek)
jest **uczciwie nazwane i zabezpieczone**, zanim uderzy w nie przeciwnik. To samo, co model siły linii
(sekcja 2) wskazuje jako `min(ogniwa)`, redakcja zabezpiecza prozą zasady 8.

---

## 6. Listy kontrolne i pułapki

**Checklista kotwicy (bramka 2/7/8):**
- [ ] NORMA z LEX + sentinel-temporalny sprawdzony.
- [ ] PRÓG rozłożony na wszystkie przesłanki normy.
- [ ] FAKT per przesłanka z pinpointem z W2.
- [ ] DOWÓD per fakt z pinpointem (luki → wnioski dowodowe).
- [ ] SKUTEK = dyspozycja normy przełożona na żądanie.
- [ ] ≥3 kotwice per teza wiodąca (P2); warianty A/B/C.
- [ ] Ocena ogniw → min(ogniwa) wyznaczony → S policzone.

**Pułapki:**
- Sylogizm urwany (norma bez faktu / fakt bez dowodu / wniosek bez mostu).
- Średnia arytmetyczna zamiast formuły S (ukrywa najsłabsze ogniwo).
- Jedna kotwica jako linia wiodąca (krucha — łatwy cel SAD).
- Klauzula generalna zamiast subsumpcji (sygnał słabości).
- Sentinel-temporalny pominięty (norma sprzed/po zdarzeniu).
- A contrario / analogia z normy niezupełnej.

---

## Powiązania

- Struktura mostu w piśmie (sekcja E): [`struktury-pism.md`](struktury-pism.md)
- Prowenancja normy i orzeczenia: [`praca-ze-zrodlami.md`](praca-ze-zrodlami.md)
- Liczby do EV (ryzyko kosztowe): [`rejestry-i-formuly.md`](rejestry-i-formuly.md)
- Konsumenci: `../stages/ratio/learning/kotwica-5-elementowa.md`, `../stages/strategia/learning/model-sily-linii.md`, `../stages/strategia/`, `../stages/sad/`, `../stages/redakcja/`
- Narzędzia: `danaco-tool-orchestrator-armata` (S), `danaco-tool-lex-szukaj`/`lex-wiernosc`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
