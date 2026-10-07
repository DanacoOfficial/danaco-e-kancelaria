---
name: most-argumentacyjny
description: >-
  Dokument edukacyjny (learning 4) etapu redakcja: most argumentacyjny P5 — pięć funkcji zdania (ustala, wskazuje normę, popiera autorytetem, kwalifikuje, wnioskuje) oraz rozbicie monolitu norma-autorytet na dwa osobno weryfikowalne człony sprzężone z bramką 8. Opisuje łańcuch siedmiu ogniw teza-fakt-dowód-norma-wykładnia-subsumpcja-skutek, hierarchię argumentu głównego, ewentualnego i pomocniczego oraz worked example przekładu kotwicy subsumpcyjnej z vault w pełny most prozą. Wspiera moduł M2.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ④ — Most argumentacyjny (5 funkcji zdania, dwa człony P5)

> Dokument edukacyjny — M2. Moduł: [`../modules/danaco-mod-jezyk.md`](../modules/danaco-mod-jezyk.md)

## 1. Zasada gęstości uzasadnienia

Każde zdanie uzasadnienia pełni **jedną z pięciu funkcji**. Zdanie, które nie pełni żadnej, jest
zbędną objętością i osłabia pismo (rozcieńcza argument).

```
USTALA              → fakt jako przesłanka          (z pinpointem dowodowym)
WSKAZUJE NORMĘ      → co stanowi prawo              (przepis + brzmienie + wersja)        [bramka 8]
POPIERA AUTORYTETEM → jak prawo jest rozumiane      (orzeczenie + ratio + pinpoint)      [bramka 8]
KWALIFIKUJE         → subsumpcja faktu pod normę    (podciągnięcie pod przesłankę)
WNIOSKUJE           → skutek prawny                  (stanowczo, bez warunkowania)
```

## 2. Dlaczego DWA człony — P5 (sedno etapu)

Stary format „NORMA→FAKT→SUBSUMPCJA→WNIOSEK" traktował normę i jej autorytet jako **jedno**. P5
rozdziela je, bo to dwie **różne słabości** pisma:

```
NORMA bez AUTORYTETU  → słaba: sąd może czytać przepis inaczej niż autor pisma
AUTORYTET bez NORMY   → pusty: orzeczenie bez przepisu nie wiąże, jest ozdobą
```

Rozdzielenie na **WSKAZUJE NORMĘ** (co stanowi prawo) i **POPIERA AUTORYTETEM** (jak SN/sądy je
rozumieją) czyni **każdy człon osobno weryfikowalnym bramką 8** — i obala obie słabości naraz.

> **ROZJAZD KONTRAKT↔STYL — FIX.** Narzędzie `danaco-tool-styl-*` traktuje
> `{WSKAZUJE_NORMĘ, POPIERA_AUTORYTETEM}` jako **obowiązkowe** jednostki wywołania, nie opcjonalne.
> Brak jednego z członów = **FAIL** warstwy językowej (nie ostrzeżenie). To korekta wcześniejszego
> rozjazdu, gdzie styl traktował autorytet jako fakultatywny.

## 3. Formaty pięciu funkcji (wzorce)

```
USTALA:              "[podmiot] [czynność_dokonana]"  — bez hedgingu
                     "Pozwany nie wydał rzeczy w terminie do 1.03.2025 (protokół, k. 14)."

WSKAZUJE NORMĘ:      "Zgodnie z art. [X] § [Y] [ustawa]: «[brzmienie]»"
                     "Zgodnie z art. 471 KC: «Dłużnik obowiązany jest do naprawienia szkody…»."

POPIERA AUTORYTETEM: "Jak wskazał [SN/SA/NSA] w wyroku z [data], sygn. [X]: «[ratio]»"
                     "Jak wskazał SN w wyroku z 9.01.2019, sygn. I CSK 33/18: «…» (uzas. pkt 12)."
                     VERBATIM — ratio NIE parafrazować

KWALIFIKUJE:         "Skoro [fakt] i skoro [norma], uznać należy, że [skutek]"

WNIOSKUJE:           "[Żądanie] jest zatem uzasadnione / zasługuje na uwzględnienie"
                     ZAKAZ: "może zasługiwać", "wydaje się, że powinno"
```

## 4. Śródtytuły argumentacyjne, nie opisowe

| Opisowy | Argumentacyjny |
|---|---|
| „Fakty" | „Pozwany naruszył umowę: udowodnione okoliczności" |
| „Prawo" | „Odpowiedzialność na podstawie art. 471 KC" |
| „Podsumowanie" | „Żądanie zasadne co do zasady i wysokości" |

## 5. Wzorzec vs kontrprzykład

**WZORZEC (most kompletny):**
> „Pozwany nie wydał rzeczy w terminie (k. 14). Zgodnie z art. 471 KC «dłużnik obowiązany jest do
> naprawienia szkody…». Jak wskazał SN (I CSK 33/18): «zwłoka rodzi odpowiedzialność…» (pkt 12).
> Skoro pozwany pozostawał w zwłoce, odpowiada za szkodę. Żądanie jest zatem uzasadnione." ✓ 5/5

**KONTRPRZYKŁAD (most niepełny):**
> „Wydaje się, że pozwany naruszył umowę, co rodzi odpowiedzialność odszkodowawczą." ✗ — hedging
> (brak USTALA stanowczego), brak WSKAZUJE (jaki przepis?), brak POPIERA (które orzeczenie?). →
> **MOST_NIEPELNY = bramka 6 FAIL.**

## 6. Pełny łańcuch siedmiu ogniw — teza → fakt → dowód → norma → wykładnia → subsumpcja → skutek

Pięć funkcji zdania (sekcja 1) to **mikrostruktura** akapitu — to, co robi pojedyncze zdanie.
Pod nimi leży **makrostruktura argumentu**: pełny łańcuch siedmiu ogniw, który każdy istotny argument
pisma musi domknąć. Funkcje zdania są narzędziem; łańcuch jest konstrukcją. Sąd nie przyjmuje
twierdzeń — przyjmuje **wnioskowania**, a wnioskowanie jest dopiero wtedy kompletne, gdy żadne ogniwo
nie zostało przeskoczone. Najczęstsza i najkosztowniejsza wada pism to **przeskok przez subsumpcję**:
przepis przytoczony wprost przy żądaniu, bez wykazania, że ten konkretny stan faktyczny mieści się
w hipotezie normy. Przepis sam niczego nie rozstrzyga — jest regułą warunkową „jeżeli H, to D";
rozstrzyga dopiero pokazanie, że w tej sprawie warunek H jest spełniony.

```
① TEZA       → zdanie, które chcesz, by sąd przyjął (prawnicze, sprawdzalne, jedno)
② FAKT       → okoliczność, na której teza się opiera (konkretna, datowana, bez oceny)
③ DOWÓD      → środek, z którego fakt wynika (dokument, data, karta akt, zeznanie)
④ NORMA      → przepis rekonstruujący regułę, rozłożony na przesłanki (z pełną metryką)   [bramka 8]
⑤ WYKŁADNIA  → ustalenie znaczenia przesłanki spornej (językowa/systemowa/funkcjonalna)   [bramka 8]
⑥ SUBSUMPCJA → przyłożenie faktu do przesłanki: „skoro [fakt], to przesłanka [X] spełniona"
⑦ SKUTEK     → wniosek, który z subsumpcji wynika dla żądania / zarzutu / wniosku
```

**Reguła praktyczna:** *norma to przesłanki; argument to wykazanie każdej z nich na materiale sprawy.*
Najpierw rozłóż normę na przesłanki, potem do każdej dobierz fakt i dowód, na końcu zbierz skutek.
Nie każde zdanie musi przejść wszystkie siedem ogniw — ale **każdy istotny argument musi domknąć
łańcuch**, od tezy do skutku, bez luki na subsumpcji. Każde brakujące ogniwo to przestrzeń, którą
wypełni wątpliwość sądu albo kontrargument przeciwnika.

### WORKED EXAMPLE — kotwica subsumpcyjna z vault → pełny most prozą (7 ogniw)

**PRZED (kotwica subsumpcyjna, postać robocza z `danaco-agent-vault-ratio`):**

```
kotwica K5 (roszczenie o zwrot pożyczki):
  norma  = art. 720 § 1 KC w zw. z art. 455 KC
  przeslanki = [a] zawarcie umowy [b] wydanie przedmiotu [c] nadejście terminu zwrotu [d] brak zwrotu
  prog   = wymagalność z upływem oznaczonego terminu zwrotu
  fakt   = termin zwrotu 30.06.2025 upłynął; pozwany nie zwrócił 50 000 zł
  dowod  = umowa pożyczki k. 7; potwierdzenie przelewu k. 9; wezwanie + ZPO k. 12
  skutek = roszczenie wymagalne i zasadne co do zasady i wysokości
  zarzut_przeciwnika Z1 = przedawnienie (do antycypacji — sad iter.1)
```

**PO (fragment uzasadnienia, poziom ELITARNY — pełny most siedmioogniwowy):**

> Powód dochodzi zwrotu kwoty pożyczki udzielonej pozwanemu na podstawie umowy z dnia 2 stycznia
> 2023 r. **[teza]** Zawarcie umowy oraz wydanie przedmiotu pożyczki w kwocie 50 000 zł wynikają z umowy
> pisemnej oraz z potwierdzenia przelewu **[fakt + dowód: umowa, k. 7; potwierdzenie przelewu, k. 9]**.
> Strony oznaczyły termin zwrotu na dzień 30 czerwca 2025 r. Zgodnie z art. 720 § 1 k.c. przez umowę
> pożyczki dający pożyczkę zobowiązuje się przenieść na własność biorącego określoną ilość pieniędzy,
> a biorący zobowiązuje się zwrócić tę samą ilość; stosownie zaś do art. 455 k.c., jeżeli termin
> spełnienia świadczenia jest oznaczony, świadczenie staje się wymagalne z jego nadejściem **[norma,
> rozłożona na przesłanki]**. Przy zobowiązaniu o terminie oznaczonym wymagalność powstaje samoistnie
> z upływem terminu, bez potrzeby odrębnego wezwania **[wykładnia przesłanki wymagalności]**. Skoro
> oznaczony termin zwrotu upłynął bezskutecznie z dniem 30 czerwca 2025 r., a pozwany nie spełnił
> świadczenia mimo skierowanego doń wezwania do zapłaty doręczonego w dniu 10 lipca 2025 r. (k. 12),
> wszystkie przesłanki roszczenia o zwrot pożyczki zostały spełnione **[subsumpcja]**. W konsekwencji
> roszczenie powoda jest wymagalne oraz zasadne co do zasady i co do wysokości **[skutek procesowy]**.

**Adnotacja dydaktyczna — gdzie który próg vault wszedł w prozę:**

- Przesłanki `[a]–[d]` z kotwicy nie zostały wyliczone jak w notatce — zostały **wplecione w narrację**
  tak, by czytelnik widział je jako spełnione, a nie odhaczone. To różnica między *opisem normy*
  a *jej zastosowaniem*.
- `prog` (wymagalność z upływem terminu) stał się **odrębnym ogniwem wykładni** — bo to przesłanka
  sporna, którą przeciwnik zaatakuje (zob. zarzut przedawnienia). Wykładnia pozorna (powtórzenie
  treści przepisu) byłaby tu błędem; wykładnia właściwa ustala *znaczenie* przesłanki.
- Każdy `dowod` zachował **pinpoint** (k. 7, k. 9, k. 12) — utrata karty akt = regresja względem
  kotwicy i FAIL bramki 2.
- `zarzut_przeciwnika Z1` nie wszedł do tego akapitu — został **wydzielony do osobnego akapitu
  antycypacji** (zasada 7), zgodnie z regułą: najmocniejszy argument główny domknięty w całości,
  dopiero potem neutralizacja zarzutów.

### Argument główny, ewentualny, pomocniczy — hierarchia w prozie

Most domyka pojedynczy argument; pismo zwykle prowadzi ich kilka. Układaj je w twardej kolejności:

- **Główny** — najsilniejsza linia, na której opiera się żądanie. Buduj go najpełniej, na początku.
- **Ewentualny** — na wypadek nieuwzględnienia głównego. Wprowadzaj formułą: *„Niezależnie od
  powyższego, nawet przy przyjęciu odmiennej oceny…"*, *„Z ostrożności procesowej…"*, *„Na wypadek
  nieuwzględnienia powyższej argumentacji…"*. Nigdy przed głównym.
- **Pomocniczy** — wzmacnia główny, nie zastępuje. Wprowadzaj: *„Dodatkowo za stanowiskiem powoda
  przemawia…"*.

> **Reguła kolejności (sprzężona z modelem siły linii S = 0,4·min(ogniwa) + 0,6·EV, P8):** linia
> o najwyższym S idzie pierwsza; argumenty ewentualne dopiero po wyczerpaniu głównej linii. Hierarchię
> ustala `strategia` (`danaco-armata` — najsilniejsza linia, R10 salwa); redakcja **odwzorowuje** ją
> w prozie, nie przestawia. Przestawienie kolejności wbrew rankingowi S = regresja strategiczna.

## 7. Sprzężenie z bramkami

```
co M2 WSKAZUJE jako normę     → bramka 8 weryfikuje brzmienie 1:1 z bazą LEX
co M2 POPIERA autorytetem     → bramka 8 weryfikuje istnienie i ratio 1:1
brak członu                    → bramka 6 FAIL (warstwa językowa)
hedging > 2× próg              → bramka 6 eskaluje do BLOKUJĄCEJ
```

## 8. Powiązania

[`mikroredakcja-5poziomow.md`](mikroredakcja-5poziomow.md) (poziomy jakości) · [`architektura-pisma-AG.md`](architektura-pisma-AG.md) (most w sekcji E) · [`../modules/danaco-mod-jezyk.md`](../modules/danaco-mod-jezyk.md) (M2)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
