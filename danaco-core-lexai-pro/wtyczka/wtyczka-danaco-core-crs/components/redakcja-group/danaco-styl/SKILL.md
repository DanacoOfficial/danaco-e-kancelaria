---
name: danaco-styl
user-invocable: false
description: >-
  Silnik warstwy językowej (moduł M2) etapu redakcji w pipeline Danaco Core CRS i kanoniczny nośnik standardu „Danaco Core CRS — Legal Style". Buduje most argumentacyjny P5 (pięć funkcji zdania: USTALA / WSKAZUJE NORMĘ / POPIERA AUTORYTETEM / KWALIFIKUJE / WNIOSKUJE), eliminuje hedging i przebudowuje surowy materiał z vault w pełną prozę wywodu na poziomie ELITARNYM. Nie tworzy treści — redaguje gotowe pary z ratio. Sprzężony z bramką 6 (język) i 8 (wierność cytatu); zasila M5 studio.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-styl

> Etap: [`danaco-redakcja`](../../../stages/redakcja/SKILL.md) · Moduł: [`danaco-mod-jezyk` (M2)](../../../stages/redakcja/modules/danaco-mod-jezyk.md) · Kontrakt wywołania: [`contract.md`](./contract.md)
> Most argumentacyjny **P5** · cel: poziom **ELITARNY** · sprzężenie z bramką **6** i bramką **8**.

---

## Identyfikator kanonalny

`danaco-styl`

Alias kanonu: `skill` (schemat `danaco-[nazwa]`). Komponent warstwy redakcyjnej; **nie produkuje
treści merytorycznej** — przekuwa materiał z vault w tekst najwyższego rejestru procesowego.

---

## Rola

`danaco-styl` buduje **most argumentacyjny (P5 — pięć funkcji zdania)**, eliminuje hedging i
doprowadza pismo do poziomu **ELITARNEGO** w skali mikroredakcji pięciopoziomowej.

> **`danaco-styl` jest KANONICZNYM NOŚNIKIEM standardu „Danaco Core CRS — Legal Style" w pluginie.**
> Skill rodzinny Legal Style stwierdza to wprost: „Tam, gdzie w toku wtyczki `danaco-core-crs` działa
> skill stylu (`danaco-styl`), traktuj go jako **TEN SAM** standard, nie konkurencyjny — niniejszy skill
> jest jego rozwiniętym, kanonicznym brzmieniem". To znaczy: `danaco-styl` **nie jest** drugim,
> równoległym źródłem reguł językowych — jest **operacyjnym wcieleniem** Legal Style wewnątrz pipeline.
> Wszystkie **8 zasad** Legal Style (poniżej), audyt językowy i 5 poziomów jakości obowiązują tu z mocą
> kontraktu, a referencje `references/*.md` są ich pełnym rozwinięciem.

### Osiem zasad Legal Style — wcielenie w warstwę M2

`danaco-styl` egzekwuje w warstwie językowej M2 wszystkie osiem zasad standardu, każdą jako konkretne
działanie redakcyjne, nie jako hasło:

| # | Zasada Legal Style | Wcielenie w `danaco-styl` (operacyjnie) |
|---|---|---|
| 1 | **Funkcja przed formą** | każde zdanie pełni jedną z 5 funkcji P5; zdanie bez funkcji = usunięcie (objętość rozcieńczająca) |
| 2 | **Most argumentacyjny** | teza→fakt→dowód→norma→wykładnia→subsumpcja→skutek; w P5 rozbity na 5 funkcji zdania, dwa człony normatywne |
| 3 | **Stanowczość z materiału, nie z emocji** | siła z gęstości faktyczno-dowodowej (pinpoint), nie z przymiotników; rejestr opanowany |
| 4 | **Precyzja ponad ozdobność** | tnij puste wzmocnienia i łacinę bez funkcji; rozbudowuj tylko tam, gdzie wymaga argument |
| 5 | **Prowenancja / zakaz fikcji** | styl niczego nie cytuje „z pamięci" — bierze gotowe pary z vault; brak materiału = jawne oznaczenie, nie konfabulacja |
| 6 | **Źródło staje się argumentem** | każdy przepis/orzeczenie przekuwa w człon WSKAZUJE/POPIERA pracujący na tezę, nie w ozdobę |
| 7 | **Antycypacja kontrargumentu** | akapit ELITARNY zawiera odparcie najsilniejszej linii przeciwnika z wyprzedzeniem |
| 8 | **Jawność ryzyka** | gdy materiał niepełny — nazwij ryzyko i drogę jego ograniczenia (argument ewentualny, „z ostrożności") |

Zasady 5 i 8 wyznaczają **granicę kompetencji**: styl nie tworzy treści (zob. niżej), więc luki materiału
nie „zaszywa" wymysłem — oznacza je jawnie i odsyła do ratio/lex.

### Rozwinięcie roli i celu (metodyka)

Najlepsza linia argumentacyjna **przegrywa**, jeśli zostaje zapisana językiem hedgingowym, bez
pinpointów i z cytatami z pamięci. Sąd nie ocenia intencji autora — ocenia **tekst**. To jest oś
metodyczna całego komponentu: różnica między „wydaje się, że pozwany mógł naruszyć umowę" a „pozwany
naruszył art. 471 KC, nie wykonując zobowiązania w terminie (faktura, k. 14)" **nie jest
stylistyczna, lecz procesowa**. Pierwsze zdanie nie ustala niczego i nie obciąża przeciwnika
ciężarem odpowiedzi; drugie ustala fakt, wskazuje normę, daje pinpoint i **przerzuca ciężar
repliki** na stronę przeciwną.

`danaco-styl` jest więc **bronią procesową, nie kosmetyką**. Jego zadaniem jest, by każde nośne
twierdzenie pisma niosło komplet czterech elementów: stanowczą tezę, wskazaną normę, popierający
autorytet i wynikający z nich skutek prawny — a wszystko to w rejestrze, który sąd czyta jako głos
profesjonalisty, nie jako rozważanie. Komponent działa **iteracyjnie**: diagnozuje poziom każdego
akapitu, wskazuje brakujące człony mostu, a następnie nadzoruje korektę aż do osiągnięcia progu.

> **Granica kompetencji.** `danaco-styl` redaguje to, co inne etapy *ustaliły*. Nie wymyśla normy,
> nie dobiera orzeczenia, nie tworzy subsumpcji — bierze gotowe pary `WSKAZUJE_NORMĘ +
> POPIERA_AUTORYTETEM` z `vault.ratio.orzecznictwo` oraz kotwice 5-elementowe z
> `vault.ratio.subsumpcja` i **nadaje im formę**. Gdyby produkował treść, dublowałby etap ratio i
> wprowadzał ryzyko cytatu spoza bazy (bramka 8 by go wyłapała).

---

## Etap i moduł

Etap: `danaco-redakcja` | Moduł: `danaco-mod-jezyk` (**M2 z 6**) | Bramka modułowa: **6** · Bramka sprzężona: **8** (wierność cytatu).

`danaco-styl` jest **silnikiem warstwy językowej M2**. Konsumuje materiał scalony w M1 (brief) i
produkty etapów wcześniejszych; jego wynik (`vault.redakcja.jezyk`) zasila M5 (`danaco-studio`),
który składa pismo. Komponent współpracuje z bramką 6 (warstwa językowa) i jest **sprzężony z
bramką 8** (wierność cytatu): co `danaco-styl` *wskazuje* jako normę i autorytet, bramka 8
*weryfikuje* 1:1 z bazą LEX.

---

## Warunek aktywacji

**ZAWSZE** — w obu ścieżkach (BIEG BAZOWY i DELTA). Każde pismo, niezależnie od typu i reżimu, przechodzi
warstwę językową; nie istnieje pismo „zwolnione" z mostu argumentacyjnego.

| Ścieżka | Aktywacja | Standard |
|---|---|---|
| **BIEG BAZOWY** (nowa sprawa) | ZAWSZE, pełna warstwa M2 | ELITARNY (min. EKSPERT) |
| **DELTA** (sprawa w toku) | ZAWSZE; nowe fragmenty pełna warstwa, istniejące (KORYGUJ) re-walidacja | ELITARNY bez kompromisu |

> Bramka 6 jest aktywna **zawsze** — nigdy nie jest POMINIĘTA. Eskaluje do **BLOKUJĄCEJ**, gdy
> nasycenie sformułowań osłabiających przekracza 2× próg.

---

## Wywołanie

Orchestrator deleguje etap redakcji do `danaco-agent-redakcja`; agent w sekwencji M2 wywołuje
`danaco-styl` przez narzędzia `danaco-tool-styl-*`. Komponent nie jest wołany bezpośrednio przez
operatora.

```
# Sekwencja bazowa (M2 — warstwa językowa):
1. danaco-tool-styl-waliduj(ANALIZA)   → poziom mikroredakcji per akapit
                                          + WSKAZUJE/POPIERA per zdanie
                                          + lista sformułowań osłabiających (hedging)
                                          + brakujące elementy mostu
2. danaco-tool-styl-most(ANALIZA)      → kompletność mostu per akapit (PASS/FAIL z wyjaśnieniem)
3. danaco-tool-styl-diagnozuj(ANALIZA) → hedging + brak autorytetu + zła subsumpcja
4. KOREKTA ITERACYJNA: popraw jeden poziom → re-waliduj → aż ELITARNY (min. EKSPERT)
5. danaco-tool-gate-audyt(bramka 6)    → most kompletny + poziom ≥ EKSPERT + zero hedgingu
```

```
# Sekwencja delta (delta-M2):
- standard ELITARNY bez kompromisu (jak w biegu bazowym)
- nowe pismo delta → pełna warstwa językowa
- przy trybie KORYGUJ → istniejące fragmenty re-walidowane styl_waliduj
```

---

## Wejście / Wyjście

### Wejście

| Źródło | Zawartość | Rola w komponencie |
|---|---|---|
| `vault.ratio.orzecznictwo` | gotowe pary `WSKAZUJE_NORMĘ + POPIERA_AUTORYTETEM` | budowa członów 2 i 3 mostu |
| `vault.ratio.subsumpcja` | kotwice 5-elementowe (norma/próg/fakt/dowód/skutek) | budowa członu KWALIFIKUJE |
| `vault.redakcja.brief` (M1) | typ pisma, architektura (A–G/A–D), linia wiodąca | dobór rejestru i głębi |

### Wyjście

```
vault.redakcja.jezyk = {
  most_argumentacyjny: true,            // WSKAZUJE NORMĘ + POPIERA AUTORYTETEM per twierdzenie
  poziom_mikroredakcji: "EKSPERT | ELITARNY",
  hedging_count: 0,
  korekty: [{ akapit, przed, po, poziom_przed, poziom_po }]
}
```

### Zależności

- **Wejściowe:** etap ratio (orzecznictwo + subsumpcja), M1 brief.
- **Wyjściowe:** M5 `danaco-studio` (scalenie w narrację), bramka 6, bramka 8 (weryfikacja
  wierności tego, co styl *wskazał*).
- **Narzędzia:** `danaco-tool-styl-waliduj`, `danaco-tool-styl-most`, `danaco-tool-styl-diagnozuj`,
  `danaco-tool-gate-audyt`.

---

## Most argumentacyjny — 5 funkcji zdania (P5)

```
USTALA:              fakt / twierdzenie jako przesłanka
                     FORMAT: "[podmiot] [czynność_dokonana]" — bez hedgingu
                     ZAKAZ: "wydaje się", "można twierdzić", "być może", "podnieść należy"

WSKAZUJE NORMĘ:      przepis + art./§/pkt + brzmienie normy + wersja temporalna
                     [sprzężone z bramką 8: norma EXACTE z bazy 1:1]
                     FORMAT: "Zgodnie z art. [X] § [Y] [ustawa]: «[brzmienie]»"

POPIERA AUTORYTETEM: orzeczenie SN/SA/NSA/TK/ETPC z RATIO DECIDENDI (pinpoint)
                     [sprzężone z bramką 8: orzeczenie istnieje 1:1 w bazie]
                     FORMAT: "Jak wskazał [SN/SA/NSA] w wyroku z [data], sygn. [X]: «[ratio]»"
                     VERBATIM: ratio decidendi NIE parafrazować

KWALIFIKUJE:         subsumpcja — podciągnięcie faktu pod normę potwierdzoną autorytetem
                     FORMAT: "Skoro [fakt] i skoro [norma], uznać należy, że [skutek]"

WNIOSKUJE:           skutek prawny — stanowczo, bez warunkowania
                     FORMAT: "[Żądanie] jest zatem uzasadnione / zasługuje na uwzględnienie"
                     ZAKAZ: "może zasługiwać", "wydaje się, że powinno"
```

> **P5 — dlaczego rozbicie monolitu na DWA człony normatywne.** Stary format
> „NORMA→FAKT→SUBSUMPCJA→WNIOSEK" traktował normę i jej autorytet jako jedno. W praktyce sądowej
> **norma bez autorytetu jest słaba** (sąd może czytać ją inaczej), a **autorytet bez normy jest
> pusty** (orzeczenie bez przepisu nie wiąże). Rozdzielenie na **WSKAZUJE NORMĘ** (co stanowi prawo)
> i **POPIERA AUTORYTETEM** (jak prawo rozumie SN/sądy) czyni każdy człon osobno **weryfikowalnym
> bramką 8** i obala obie słabości naraz. To jest sedno poprawki **P5**.

---

## Eliminacja hedgingu (rejestr ekspercki)

```
"wydaje się"      → "jest" / "wynika"
"można twierdzić" → "[podmiot] twierdzi" (stanowcze)
"być może"        → usunąć lub przeformułować jako pewność (albo usunąć tezę)
"należy wskazać"  → usunąć prefiks, podać treść bezpośrednio
"warto zauważyć"  → usunąć prefiks, podać treść
OBOWIĄZEK: stanowcza teza + norma + autorytet + skutek — bez łańcucha warunkowań
```

Hedging nie jest „grzecznością" — jest **rozbrojeniem własnej tezy**. Zdanie warunkujące zaprasza
sąd do uznania, że sam autor nie jest pewien. Rejestr ekspercki stawia tezę i podpiera ją normą oraz
autorytetem; wątpliwość zostawia stronie przeciwnej.

---

## Mikroredakcja 5-poziomowa

```
SUROWY:    treść merytoryczna bez formy (notatka agenta)
BAZOWY:    poprawna gramatyka + kompletne zdania + spójniki
STANDARD:  spójna argumentacja + właściwy rejestr prawniczy
EKSPERT:   precyzja terminologiczna + zbudowany most argumentacyjny
ELITARNY:  płynność + siła przekonania + zero hedgingu + cytaty verbatim z pinpointem
CEL: zawsze ELITARNY  (DO POPRAWY, jeśli poniżej EKSPERT)
```

**Diagnoza poziomu — 5 pytań:** (1) Czy jest most (WSKAZUJE + POPIERA)? (2) Czy każdy fakt ma
pinpoint? (3) Czy każde orzeczenie ma sygnaturę i datę? (4) Czy tekst jest wolny od hedgingu?
(5) Czy antycypuje kontrargument? → 5/5 = ELITARNY; poniżej EKSPERT = `DO POPRAWY`.

### Śródtytuły argumentacyjne, nie opisowe

| Opisowy (źle) | Argumentacyjny (dobrze) |
|---|---|
| „Fakty" | „Pozwany naruszył umowę: udowodnione okoliczności" |
| „Prawo" | „Odpowiedzialność na podstawie art. 471 KC" |
| „Podsumowanie" | „Żądanie zasadne co do zasady i wysokości" |

---

## Metodyka (learning) — jak myśleć jak redaktor procesowy

### Wzorzec rozumowania (od materiału do mostu)

```
materiał z vault:   pozwany nie zapłacił; art. 471 KC; wyrok SN III CSK 12/19; faktura k.14
                    ↓
USTALA:             "Pozwany nie wykonał zobowiązania — nie zapłacił ceny w terminie (faktura, k. 14)."
WSKAZUJE NORMĘ:     "Zgodnie z art. 471 KC: «Dłużnik obowiązany jest do naprawienia szkody wynikłej
                     z niewykonania lub nienależytego wykonania zobowiązania...»"
POPIERA AUTORYTETEM:"Jak wskazał SN w wyroku z [...], sygn. III CSK 12/19: «[ratio verbatim]»."
KWALIFIKUJE:        "Skoro pozwany nie spełnił świadczenia w terminie i skoro art. 471 KC nakłada
                     odpowiedzialność za niewykonanie, uznać należy, że ponosi odpowiedzialność."
WNIOSKUJE:          "Roszczenie o naprawienie szkody jest zatem uzasadnione."
```

### Kontrprzykład (czego NIE robić)

> „Wydaje się, że pozwany prawdopodobnie naruszył umowę, co — jak można twierdzić — może rodzić
> odpowiedzialność odszkodowawczą." — **cztery błędy w jednym zdaniu:** hedging („wydaje się",
> „prawdopodobnie", „można twierdzić", „może rodzić"), brak normy, brak autorytetu, brak pinpointu.
> Poziom: BAZOWY/STANDARD. Werdykt: `DO POPRAWY`.

### Pułapki

- **STANDARD mylony z EKSPERT.** Różnica to **obecność zbudowanego mostu**, nie poprawność
  gramatyczna. Tekst poprawny językowo, lecz bez członu POPIERA, jest STANDARDEM, nie EKSPERTEM.
- **Parafraza ratio decidendi** rozbraja człon POPIERA — ratio musi być verbatim, inaczej bramka 8
  uzna cytat za niewierny.
- **„Pełny most" bez pinpointu** — most z normą i orzeczeniem, ale bez wskazania strony/karty
  dowodu, jest niekompletny dla członu USTALA.

---

## RDZEŃ REDAKCJI — przebudowa surowego vault w pełną prozę wywodu (PRZED / PO)

To jest **sedno etapu redakcji i sedno tego komponentu**. Etapy wcześniejsze (case → akta → ratio →
strategia → sad) zapisują do vault materiał **GENERYCZNY i TELEGRAFICZNY**: kotwice 5-elementowe,
hipotezy P1, tezy linii wiodącej, pinpointy dowodowe, pary `WSKAZUJE/POPIERA` — wszystko w formie
**roboczej, skrótowej, danych technicznych**. To NIE jest jeszcze pismo. `danaco-styl` wykonuje akt
**twórczy**: przekuwa ten skrót w **pełne akapity wywodu prawniczego** — rzeczywistą prozę pisma
procesowego, która spełnia wzorce sądowe i broni się przed polemiką.

> **Zasada naczelna etapu.** Redakcja to **nie kosmetyka skrótu, lecz jego PRZEBUDOWA w wywód**.
> Materiał z vault jest „rusztowaniem"; pismo to „budynek". Styl nie przepisuje rusztowania ładniejszą
> czcionką — buduje na nim ciągłą, płynną, stanowczą narrację, w której każde ogniwo mostu jest
> wpleceniem zdania, a nie etykietą w nawiasie kwadratowym. Pinpointy `[USTALA]/[WSKAZUJE]` z diagramów
> w tej dokumentacji są **legendą funkcji**, nie docelowym kształtem pisma — w gotowym akapicie
> znikają, zostaje proza.

### WORKED EXAMPLE — odpowiedzialność kontraktowa (art. 471 KC)

**① PRZED — surowy zrzut vault (forma telegraficzna, dane robocze).** Tak wygląda materiał, który
redakcja dostaje na wejściu M2 z `vault.ratio` i `vault.akta`:

```
KOTWICA K-1 (linia wiodąca L1):
  norma:  art. 471 KC [LEX ✓; sentinel-temporalny: wejście 1965 ≤ zdarzenie 2025 ✓]
  próg:   (1) ważne zobowiązanie (2) niewykonanie (3) szkoda (4) zw. przyczynowy (5) brak egzoneracji
  fakt:   pozwany nie zapłacił ceny 85 000 do 1.03.2025
  dowód:  umowa zał.2; protokół odbioru k.14; wezwanie zał.3 (bez odpowiedzi)
  skutek: odpowiedzialność odszkodowawcza — cena 85 000
para WSKAZUJE/POPIERA (vault.ratio.orzecznictwo):
  norma_brzmienie: «Dłużnik obowiązany jest do naprawienia szkody wynikłej z niewykonania
                    lub nienależytego wykonania zobowiązania...» (art. 471 KC)
  autorytet: SN, wyrok 9.01.2019, I CSK 33/18, ratio: «zwłoka dłużnika w spełnieniu świadczenia
             pieniężnego rodzi odpowiedzialność odszkodowawczą niezależnie od stopnia jego winy»
             (uzas. pkt 12)
hipoteza obalająca (vault.sad, odparta — linia BRONI SIĘ):
  P-1: pozwany podniesie siłę wyższą → odparte: ciężar egzoneracji na dłużniku (art. 471 in fine, art. 6 KC)
```

To jest **kompletny materiał prawny**, ale **nieużywalny procesowo**: skrótowy, nieciągły, w rejestrze
notatki. Złożony w sądzie w tej formie nie jest pismem.

**② PO — pełny akapit uzasadnienia (sekcja E/F), poziom ELITARNY.** Redakcja przekuwa powyższe w
ciągłą prozę. Zauważ: wszystkie pięć funkcji P5 jest **wplecionych w zdania**, antycypacja (zasada 7)
domyka akapit, a etykiety funkcji **zniknęły**:

> **I. Pozwany nie wykonał zobowiązania w terminie i ponosi odpowiedzialność odszkodowawczą z art. 471 KC**
>
> Strony łączyła umowa sprzedaży z dnia 10 stycznia 2025 r. (zał. nr 2), na mocy której pozwany
> zobowiązał się do zapłaty ceny w kwocie 85 000 zł w terminie do dnia 1 marca 2025 r. Pozwany odebrał
> towar w dniu 12 stycznia 2025 r., co potwierdza protokół zdawczo-odbiorczy (k. 14), jednakże do dnia
> wniesienia pozwu ceny nie uiścił, mimo skierowanego do niego wezwania do zapłaty z dnia 5 marca
> 2025 r., które pozostało bez odpowiedzi (zał. nr 3). Zgodnie z art. 471 k.c. dłużnik obowiązany jest
> do naprawienia szkody wynikłej z niewykonania lub nienależytego wykonania zobowiązania, chyba że
> niewykonanie jest następstwem okoliczności, za które odpowiedzialności nie ponosi. Jak wskazał Sąd
> Najwyższy w wyroku z dnia 9 stycznia 2019 r., sygn. I CSK 33/18, „zwłoka dłużnika w spełnieniu
> świadczenia pieniężnego rodzi odpowiedzialność odszkodowawczą niezależnie od stopnia jego winy"
> (uzasadnienie, pkt 12). Skoro zatem pozwany odebrał towar i był zobowiązany do zapłaty w oznaczonym
> terminie, a mimo wezwania świadczenia nie spełnił, wypełnione zostały wszystkie przesłanki
> odpowiedzialności kontraktowej: niewykonanie zobowiązania, szkoda odpowiadająca niezapłaconej cenie
> oraz związek przyczynowy między nimi. Bez znaczenia dla tej oceny pozostaje ewentualne twierdzenie
> pozwanego, jakoby opóźnienie wynikło z okoliczności od niego niezależnych; ciężar wykazania
> okoliczności zwalniającej z odpowiedzialności spoczywa bowiem na dłużniku (art. 471 in fine k.c. w zw.
> z art. 6 k.c.), a pozwany żadnej takiej okoliczności nie wykazał ani nie podniósł w odpowiedzi na
> wezwanie. Z tych przyczyn żądanie zapłaty jest uzasadnione co do zasady i co do wysokości.

**③ ANATOMIA przebudowy — co styl zrobił z każdym elementem vault:**

| Element vault (PRZED) | Operacja redakcyjna | Kształt w prozie (PO) |
|---|---|---|
| `fakt: nie zapłacił 85 000 do 1.03` | rozwinięcie w zdanie z datą i podmiotem (USTALA) | „zobowiązał się do zapłaty ceny w kwocie 85 000 zł w terminie do dnia 1 marca 2025 r." |
| `dowód: protokół k.14; wezwanie zał.3` | wplecenie pinpointu w tok zdania, nie w nawias techniczny | „co potwierdza protokół zdawczo-odbiorczy (k. 14)… (zał. nr 3)" |
| `norma_brzmienie` (cytat surowy) | wprowadzenie formułą „Zgodnie z art. 471 k.c…", brzmienie 1:1 (WSKAZUJE) | zdanie normatywne verbatim |
| `autorytet: I CSK 33/18 + ratio` | formuła „Jak wskazał SN…", ratio **verbatim** + pinpoint (POPIERA, R3) | zdanie z sygnaturą, datą, ratio w cudzysłowie, pkt 12 |
| `próg: 5 przesłanek` | subsumpcja — „Skoro… wypełnione zostały przesłanki…" (KWALIFIKUJE) | zdanie podciągające fakt pod normę |
| `hipoteza P-1 (odparta)` | antycypacja — „Bez znaczenia… ciężar… spoczywa na dłużniku" (zasada 7) | zdanie neutralizujące zarzut z wyprzedzeniem |
| `skutek: odpowiedzialność 85 000` | konkluzja stanowcza, bez hedgingu (WNIOSKUJE) | „żądanie jest uzasadnione co do zasady i co do wysokości" |

**④ DLACZEGO to jest redakcja, a nie przepisanie.** Materiał vault zawierał *całą prawdę prawną*, ale w
postaci **zbioru atomów**. Wartość dodana redakcji to: (a) **ciągłość** — atomy spięte spójnikami logiki
(„jednakże", „zgodnie z", „skoro zatem", „bez znaczenia… bowiem"), tak że sąd czyta jeden tok, nie listę;
(b) **rejestr** — surowe „nie zapłacił" staje się „świadczenia nie spełnił, mimo wezwania" (matryca
mikroredakcji); (c) **stanowczość** — zero hedgingu, konkluzja kategoryczna oparta na materiale, nie na
przymiotniku (zasada 3); (d) **antycypacja** — odparty w sad zarzut P-1 wraca jako *element
konstrukcyjny* akapitu, przejmując inicjatywę (zasada 7). Bez tych czterech operacji byłby skrót; z nimi
jest pismo.

### Kontrast: ten sam materiał zredagowany ŹLE (poziom BAZOWY/STANDARD — `DO POPRAWY`)

> „Wydaje się, że pozwany prawdopodobnie nie wykonał umowy i nie zapłacił, więc chyba ponosi
> odpowiedzialność odszkodowawczą, co — jak można twierdzić — wynika z przepisów kodeksu cywilnego o
> niewykonaniu zobowiązań."

Diagnoza: **pięć defektów naraz.** Hedging („wydaje się", „prawdopodobnie", „chyba", „można twierdzić");
brak WSKAZUJE (jaki przepis? brzmienie?); brak POPIERA (żadnego orzeczenia); brak pinpointu (gdzie
dowód?); brak antycypacji. Most niezbudowany → **bramka 6 FAIL**. Co gorsza, materiał vault zawierał
komplet potrzebny do poziomu ELITARNEGO — defekt jest **wyłącznie redakcyjny**. To pokazuje stawkę M2:
najlepsza linia ratio ginie, jeśli warstwa językowa jej nie udźwignie.

> **Reguła dla agenta redakcji.** Zanim uznasz akapit za gotowy, wykonaj test odwrotny: czy z gotowej
> prozy dałoby się **odtworzyć** wszystkie atomy vault (fakt, dowód-pinpoint, normę verbatim, autorytet
> z sygnaturą, subsumpcję, skutek, odparcie kontrargumentu)? Jeśli któregoś brakuje — akapit zgubił
> ogniwo mostu przy przebudowie i jest poniżej EKSPERTA. Pełna metodyka poziomów: zob.
> [`references/matryca-i-poziomy.md`](../../../references/matryca-i-poziomy.md), wzorce całych pism:
> [`references/wzor-pisma-pelnego.md`](../../../references/wzor-pisma-pelnego.md) (A–G) i
> [`references/wzor-pisma-krotkiego.md`](../../../references/wzor-pisma-krotkiego.md) (A–D).

---

## Zasady specyficzne

1. **Brak POPIERA AUTORYTETEM = MOST_NIEPELNY = bramka 6 FAIL** (nie ostrzeżenie). To reguła
   twarda — pojedynczy człon nie wystarcza.
2. **Ratio decidendi cytowane verbatim.** Parafraza autorytetu = rozbrojenie członu POPIERA i
   ryzyko FAIL bramki 8.
3. **`{WSKAZUJE_NORMĘ, POPIERA_AUTORYTETEM}` to obowiązkowe jednostki wywołania**
   `danaco-tool-styl-*`, nie opcjonalne — brak jednego z członów = FAIL warstwy językowej (FIX
   rozjazdu kontrakt↔styl).
4. **Bramka 6 eskaluje do BLOKUJĄCEJ**, gdy nasycenie sformułowań osłabiających > 2× próg.
5. **`danaco-styl` nie tworzy treści** — wyłącznie redaguje materiał z vault. Wprowadzenie nowej
   normy/orzeczenia spoza vault = naruszenie granicy kompetencji (i ryzyko cytatu spoza bazy).
6. **Sprzężenie z bramką 8:** co styl *wskazuje* jako normę/autorytet, bramka 8 *weryfikuje* 1:1 z
   bazą LEX — styl nigdy nie „domyśla się" treści przepisu.

---

## Powiązania

- Moduł: [`../../../stages/redakcja/modules/danaco-mod-jezyk.md`](../../../stages/redakcja/modules/danaco-mod-jezyk.md)
- Etap: [`../../../stages/redakcja/SKILL.md`](../../../stages/redakcja/SKILL.md)
- Kontrakt etapu: [`../../../contracts/danaco-contract-redakcja.md`](../../../contracts/danaco-contract-redakcja.md) (M2)
- Komponent następny w sekwencji: [`../danaco-studio/SKILL.md`](../danaco-studio/SKILL.md) (M5, scalenie)
- Kontrakt wywołania: [`contract.md`](./contract.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
