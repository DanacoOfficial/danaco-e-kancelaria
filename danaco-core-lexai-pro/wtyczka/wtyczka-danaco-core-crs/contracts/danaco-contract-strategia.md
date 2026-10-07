---
name: danaco-contract-strategia
description: >-
  Kontrakt dual-delegatura agenta etapu strategia: budowa linii wiodącej,
  armaty ofensywnej, kontrargumentacji 6-wymiarowej, prognozy procesowej
  (EV + ryzyko ogona) i analizy ugodowej wraz z modelem siły linii (P8),
  w obu delegaturach: bazowej i delta. Czwarte ogniwo sekwencji bazowej, dostawca
  sekcji armata jako WEJŚCIE A do próbnego sądu (PETL). Formuła
  S = 0.4×min(ogniwa) + 0.6×geom-EV kara najsłabsze ogniwo linii, nie
  uśrednia go.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt Agenta Etapu Strategia

**Zasada naczelna:** 1 kontrakt = 1 agent = 1 etap = 1 dokument z 2 delegaturami.
**Struktura:** CZĘŚĆ I (delegatura BAZOWA etapu) + CZĘŚĆ II (delegatura DELTA etapu).
**Wzorzec strukturalny:** zgodny z `contracts/_schema.md` (kontrakt dual-delegatura agentów).

---

## 0. CZYM JEST TEN ETAP — ROLA, CEL, MIEJSCE W WORKFLOW

Etap **strategia** jest czwartym ogniwem sekwencji bazowej (`case → akta → ratio → strategia ⇄ sad → redakcja`) i pierwszym, w którym system przestaje *rekonstruować* sprawę, a zaczyna *projektować jej rozstrzygnięcie*. Etapy poprzedzające ustaliły, **co jest** (case — reżim i strony; akta — fakty, dowody, narracja przeciwnika; ratio — subsumpcja i orzecznictwo). Strategia odpowiada na pytanie jakościowo inne: **jak tym wygrać** — którą linią uderzyć, gdzie leży słaby punkt przeciwnika, ile to realnie warte i kiedy lepiej się ułożyć niż walczyć.

To jest etap **myślenia adwersaryjnego**. Prawnik praktyk nie układa argumentów w próżni — układa je *przeciw konkretnej narracji przeciwnika i przeciw realnemu ryzyku przegranej*. Dlatego strategia operuje na czterech osiach jednocześnie:

1. **Oś defensywno-ofensywna** (M1 kontrargumentacja + M2 armata) — co przeciwnik powie i czym to zburzyć.
2. **Oś selekcji** (M3 trigger) — która z kandydujących linii ma realnie największą siłę procesową, mierzoną nie życzeniowo, lecz formułą ważoną.
3. **Oś prognostyczna** (M4 prognoza) — jaka jest wartość oczekiwana sporu i — co ważniejsze — jaki jest **ogon ryzyka** (maksymalna strata przy najgorszym scenariuszu).
4. **Oś ugodowa** (M5 ugoda) — kiedy ugoda bije proces (BATNA), gdzie leżą widełki.

**Specyfika architektoniczna etapu:** sekcja `armata` (produkt M2) jest jedynym wyjściem strategii czytanym przez `danaco-agent-sad`. To czyni strategię **dostawcą amunicji do próbnego sądu (PETL)**. Z tego wynika sprzężenie zwrotne: gdy sad obali linię (FAIL), orchestrator ujawnia tezę obalającą agentowi strategii, a ten **wzmacnia lub przebudowuje** linię — strategia jest więc jedynym etapem, który może być wywołany ponownie w obrębie jednego biegu bazowego (do 3× przez pętlę sad).

### Dlaczego tak — uzasadnienie metodyczne

Strategia bez modelu siły to życzeniowe myślenie; strategia bez prognozy ogona to hazard cudzym majątkiem. Polski proces cywilny operuje **zasadą odpowiedzialności za wynik** (art. 98 KPC) — strona przegrywająca zwraca koszty zastępstwa procesowego przeciwnika. Pojedyncza wartość oczekiwana (EV) tego nie widzi, bo **uśrednia ryzyko ogona do zera**. Klient, który ma 70% szans na 100 000 zł i 30% szans na stratę 250 000 zł (żądanie + koszty obu stron + nieegzekwowalność), ma dodatni EV — a mimo to racjonalny doradca **odradzi proces**, bo ogon go zrujnuje. To jest sedno modułu M4 i reguły **R4 (RYZYKO-OGONA)**: EV mówi „średnio się opłaca", profil ogona mówi „ale jak przegrasz, to upadniesz" — i to drugie jest dla klienta ważniejsze.

---

## NAGŁÓWEK

| Pole | Wartość |
|---|---|
| Etap | `danaco-strategia` |
| Agent | `danaco-agent-strategia` |
| Vault roboczy | `danaco-agent-vault` (sekcja: `strategia`) |
| Pipeline | SEKWENCYJNY — 5 modułów (M1–M5) |
| Bramki | 7 (spójność + siła linii — Wysoka), 9 (synteza — werdykt zbiorczy) |
| Pozycja w sekwencji | CZWARTY — zależność TWARDA: po `danaco-ratio`, przed `danaco-sad` |
| Zależność | TWARDA od `danaco-ratio` (subsumpcja + kandydaci_linia + orzecznictwo wymagane) |
| Specyfika | Sekcja `armata` → ZAPIS DO VAULT → READ ONLY przez `danaco-agent-sad` (baza WEJŚCIA A do PETL) |
| Re-wywołania | Możliwe w pętli sad (do 3× — wzmocnienie/przebudowa linii po FAIL) |

<!-- DANACO:KONTRAKT:START — generowane z danaco_kontrakty; nie edytuj recznie -->
### 0a. Kontrakt agregowany etapu (źródło: `danaco_kontrakty`, auto-generowane)

> Sekcja generowana z `etapy_runtime.kontrakt_etapu('strategia')` — suma kontraktów
> wszystkich komponentów wgranych do tego etapu. Nie edytuj ręcznie: zmiana progu w
> `danaco_wspolne/progi.py` lub reguły/zakazu w `danaco-kontrakty/*.yaml` propaguje
> się tu przez `skrypty/generuj_instrukcje.py`. Uzupełnia (nie zastępuje) mandatową
> strukturę `_schema.md` — atrybucja per komponent zachowana w tabeli progów.

**Bramki (suma z komponentów etapu):** 7, 9

#### Reguły jakościowe (suma kontraktów komponentów)
- 6 wymiarów ataku; min. 3 kontrargumenty per teza.
- Dla każdego kontrargumentu: nasza riposta + ocena ryzyka.
- Cień przeciwnika re-atakuje każdą nową tezę → krawędzie 'podważa' w grafie.
- Konwergencja wyników wszystkich etapów analitycznych.
- Selekcja armaty głównej (1–2) jako najsilniejsza ścieżka grafu.
- Scoring szans + plan długoterminowy (lista pism w cyklu sprawy).

#### Zakazy (suma kontraktów komponentów)
- Teza bez macierzy ryzyka = niekompletna obrona.
- Więcej niż 2 armaty główne = rozmycie strategii.

#### Progi liczbowe (wymuszane, z atrybucją per komponent)
| Komponent | Próg | Wartość (min.) |
|---|---|---|
| DanacoContra | min_kontrargumentow | 6 |
| DanacoContra | min_pozycji_macierzy_ryzyka | 3 |
| DanacoContra | min_kontrargumentow_per_teza | 3 |
| DanacoTrigger | min_kandydatow_armaty_glownej | 1 |
| DanacoTrigger | max_kandydatow_armaty_glownej | 2 |
<!-- DANACO:KONTRAKT:END -->

---

## CZĘŚĆ I — DELEGATURA BAZOWA ETAPU

### 1. Warunek wejścia (bazowe)

Etap startuje **po ukończeniu `danaco-ratio`**. Zależność jest **TWARDA** — orchestrator nie deleguje strategii, dopóki vault nie zawiera ukończonej sekcji `ratio`. Uzasadnienie: armata (M2) i trigger (M3) operują wprost na kotwicach subsumpcji 5-elementowych i rankingu orzecznictwa — bez nich linia nie ma fundamentu normatywnego ani dowodowego.

```
WARUNEK WEJŚCIA (twardy):
  vault.ratio.subsumpcja        != null   (kotwice 5-elementowe)
  vault.ratio.kandydaci_linia   != null   (kandydaci po ratio M4)
  vault.ratio.orzecznictwo      != null   (ranking + WSKAZUJE_NORMĘ + POPIERA_AUTORYTETEM)
  IF którykolwiek = null → orchestrator NIE deleguje → STOP / powrót do ratio
```

### 2. Specyfikacja wejścia (READ)

```
Z danaco-vault/ratio (READ):
    subsumpcja:           kotwice 5-elementowe (NORMA / PRÓG / FAKT / DOWÓD / SKUTEK)
                          z wariantami A/B/C (interpretacje alternatywne)
    kandydaci_linia:      kandydaci na linię wiodącą (produkt ratio M4)
    orzecznictwo:         ranking + linie orzecznicze + WSKAZUJE_NORMĘ + POPIERA_AUTORYTETEM
    argumentacja_niezbo:  klauzule generalne, lex specialis ukryta (rezerwa argumentacyjna)

Z danaco-vault/akta (READ):
    mapa_dowodowa:            ciężar dowodu + luki + wnioski dowodowe
    dekompozycja_narracji:    6-wymiarowa analiza narracji strony przeciwnej
    hipotezy_niewiarygodnosci: [{teza, dowody_pinpoint[], warunek_obalenia, sila_%}]
                               → READ przez ARMATA M2 ŚCIEŻKA 2 (P1 — silnik obalania wiarygodności)

Z danaco-vault/case (READ):
    koszty:  WPS + opłata sądowa + wynagrodzenie pełnomocnika
             (READ — NIE ponowne wywołanie kalkulatora; wartości do prognozy M4 + ugody M5)
```

> **Reguła brzegowa (P1 / cross-fact):** sekcja `hipotezy_niewiarygodnosci` jest produktem silnika obalania wiarygodności z etapu akta (M4). Strategia **nie generuje** tych hipotez od nowa — **odczytuje** je i wybiera najsilniejszą jako broń ofensywną (ŚCIEŻKA 2 armaty). To realizacja TOP-poprawki **P1**: wiarygodność przeciwnika obala się z **korelacji faktów**, nie z retorycznego zaprzeczenia.

---

### 3. Moduły operacyjne (pipeline SEKWENCYJNY M1 → M5)

```
┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐   ┌──────────┐
│ M1       │──▶│ M2       │──▶│ M3       │──▶│ M4       │──▶│ M5       │
│ Kontr-   │   │ Armata   │   │ Trigger  │   │ Prognoza │   │ Ugoda    │
│ argum.   │   │ (ofens.) │   │ (wybór)  │   │ (EV+ogon)│   │ (BATNA)  │
│ Gate 7   │   │ → vault  │   │ Gate 7,9 │   │ Gate 9   │   │ (operat.)│
└──────────┘   └────┬─────┘   └──────────┘   └──────────┘   └──────────┘
                    │
                    └──▶ armata → vault → READ przez danaco-agent-sad (WEJŚCIE A do PETL)
```

#### M1 — Kontrargumentacja (macierz 6-wymiarowa)

**Cel:** zbudować dla **każdej** linii argumentacyjnej strony przeciwnej kontrargument w 6 wymiarach, z ripostą i oceną ryzyka, oraz zmapować je w grafie sprawy.

**Metodyka — sześć wymiarów ataku na argument przeciwnika.** Dobry prawnik nie odpowiada na argument przeciwnika *jednym* sposobem — sprawdza, czy nie da się go obalić na **sześciu różnych płaszczyznach** jednocześnie. Im więcej płaszczyzn, tym trudniej przeciwnikowi się obronić.

| Wymiar | Co atakuje | Pytanie diagnostyczne | Riposta | Ocena ryzyka |
|---|---|---|---|---|
| **FAKTYCZNY** | błąd w ustaleniu faktu | „Czy fakt, na którym opiera się argument, jest zgodny z aktami?" | konkretna rozbieżność z aktami + pinpoint (W2) | % ryzyka uznania faktu przez sąd |
| **PRAWNY** | błąd kwalifikacji / wykładni | „Czy przeciwnik dobrał właściwą normę i właściwie ją czyta?" | wskazanie właściwej normy z bazy LEX | % skuteczności riposty prawnej |
| **DOWODOWY** | słabość dowodu | „Czy teza ma pokrycie dowodowe, czy jest gołosłowna?" | wniosek dowodowy zamykający lukę / zarzut niedopuszczalności | % szansy obalenia dowodu |
| **PROCEDURALNY** | uchybienie procesowe | „Czy w toku doszło do uchybienia o skutku dla sprawy?" | skutek uchybienia (np. art. 379 KPC — nieważność) | % ryzyka kwalifikacji uchybienia |
| **KONSTYTUCYJNY** | naruszenie praw strony | „Czy argument nie narusza praw konstytucyjnych (art. 32, 45 Konstytucji)?" | wzorzec kontrolny + test proporcjonalności | % szansy uwzględnienia przez sąd/TK |
| **STRATEGICZNY** | cel retoryczny | „Co przeciwnik chce **naprawdę** osiągnąć tym argumentem?" | jak wypalić cel — kontr-narracja | % skuteczności neutralizacji |

**Instrukcja krok-po-kroku:**
1. Z `vault/akta.dekompozycja_narracji` odczytaj listę linii argumentacyjnych przeciwnika.
2. Dla każdej linii przejdź **wszystkie sześć** wymiarów — jeśli wymiar nie ma zastosowania, oznacz `N/D` z uzasadnieniem (nie pomijaj milcząco).
3. Dla każdego wykrytego kontrargumentu sformułuj **ripostę** (czym go obalamy) i **ocenę ryzyka** (% — jak prawdopodobne, że sąd kupi argument przeciwnika mimo riposty).
4. Zmapuj kontrargumenty jako węzły w grafie sprawy (`danaco-tool-sprawa-podgraf`).
5. Zbuduj **ranking zagrożeń** — które kontrargumenty przeciwnika są najgroźniejsze (wysokie ryzyko × wysoka waga).

**Kontrprzykład (czego NIE robić):** „Twierdzenie przeciwnika jest bezzasadne" — to nie jest kontrargument, to brak kontrargumentu. Kontrargument wskazuje **wymiar** (np. FAKTYCZNY), **konkret** (rozbieżność z k. 47 akt) i **skutek** (fakt nieudowodniony → teza upada).

**Narzędzia:** `danaco-tool-lex-szukaj` (READ — normy per kontrargument), `danaco-tool-lex-wiernosc` (READ — weryfikacja cytatu), `danaco-tool-sprawa-podgraf` (WRITE — węzły grafu), `danaco-tool-gate-audyt` (bramka 7).
**Bramki:** **7** (spójność grafu kontrargumentów — Wysoka).

---

#### M2 — Armata (ofensywa + hipoteza obalająca + R10 ARMATA-SALWA)

**Cel:** zbudować ofensywny cios podważający najsilniejszy element narracji przeciwnika — w dwóch ścieżkach, z kalkulacją siły S, portfelem ciosów (główny + rezerwowy) i obligatoryjnym protokołem prowenancji przed PETL.

**Metodyka — czym jest „armata".** Armata to nie suma argumentów, lecz **jeden skupiony cios w punkt nośny** narracji przeciwnika. Punkt nośny to ten jeden argument, którego obalenie **rozsadza całą resztę** — bo reszta na nim stoi. Zasada **jednego ogniska** (single point of failure odwrócony przeciw przeciwnikowi): zamiast rozpraszać siłę na dziesięć drobnych zarzutów, koncentrujemy ją na jednym, który wali fundament.

**ŚCIEŻKA 1 — ATAK PRZEZ PUNKT NOŚNY (armata klasyczna):**

```
KROK 1 — Identyfikacja punktu nośnego narracji przeciwnika:
    jeden argument, którego obalenie rozsadza CAŁĄ narrację
    (CENTRALNY, nie peryferyjny — ten, który trzyma resztę)
    test: "Gdyby ten argument upadł, czy narracja przeciwnika przetrwa?" → NIE = punkt nośny

KROK 2 — Budowa ciosu (4 ogniwa, każde z prowenancją):
    NORMA:        przepis + wykładnia demolująca narrację + metryka temporalna
    ORZECZNICTWO: precedens dokładnie na ten stan (pinpoint 1:1 z bazy)
    FAKTY:        materiał dowodowy przeczący tezie punktu nośnego (pinpoint z W2 akt)
    SKUTEK:       co dzieje się z linią przeciwnika po obaleniu tego ogniwa
```

**ŚCIEŻKA 2 — ARMATA PRZEZ HIPOTEZĘ OBALAJĄCĄ WIARYGODNOŚĆ (P1 — silnik cross-fact):**

```
Wejście: vault/akta.hipotezy_niewiarygodnosci (produkt akta M4 — silnik korelacji faktów)

Wybór hipotezy o NAJWYŻSZEJ sile dowodowej jako broni ofensywnej:
    [H] HIPOTEZA:    falsyfikowalna hipoteza z akta M4 jako TEZA WIODĄCA ataku
                     (np. "świadek zeznał nieprawdę co do daty, bo dokument X przeczy")
    [D] DOWODY:      zestaw sprzeczności + pinpointy (≥ 2 dowody obciążające z W2)
    [E] WNIOSEK:     procesowy — odrzucenie twierdzeń strony jako NIEWIARYGODNYCH

Sprzężenie z PETL:
    danaco-agent-sad testuje siłę tej hipotezy jako ciosu (WEJŚCIE B konfrontacji)
    Werdykt UPADA → orchestrator ujawnia tezę → strategia wzmacnia → ponowna iteracja

Priorytet (wzorzec systemowy):
    IF hipoteza.sila_% > 60%  → ŚCIEŻKA 2 PRIORYTETOWA (wiarygodność łatwiejsza do obalenia niż prawo)
    IF hipoteza.sila_% ≤ 60%  → kalkulacja S dla OBU ścieżek → wybór wyższego S
```

> **Dlaczego ścieżka 2 bywa silniejsza.** Sąd rzadko zmienia wykładnię prawa pod wpływem strony — ale **regularnie odrzuca twierdzenia świadka/strony**, gdy wykaże się ich sprzeczność z dowodem z dokumentu. Obalenie wiarygodności (cross-fact) uderza w **fundament faktyczny** narracji, a nie w jej nadbudowę prawną — i dlatego, gdy hipoteza jest mocna, jest bronią skuteczniejszą. To jest istota TOP-poprawki **P1**.

**KALKULACJA SIŁY ARMATY (P8 — formuła S):**

```
S = 0.4 × min(ogniwa) + 0.6 × geom-EV(pewności_węzłów)

    danaco-tool-orchestrator-armata → {min_ogniwa, geom_EV, S}
    Liczona dla OBU ścieżek → wybierana ścieżka o wyższym S.

    min(ogniwa):  siła najsłabszego ogniwa ciosu — odsłania Achillesa (NIE ukrywaj)
    geom-EV:      geometryczna wartość oczekiwana pewności węzłów (kara za jeden słaby węzeł)
    wagi:         min=0.4 (waga ryzyka załamania), EV=0.6 (waga oczekiwanej skuteczności)
    NIE średnia arytmetyczna — arytmetyka maskuje słabe ogniwo, geometria je obnaża
```

**PORTFEL CIOSÓW — R10 ARMATA-SALWA (główny + rezerwowy):**

```
GŁÓWNY CIOS:
    jeden punkt nośny — pełna siła skupiona w JEDNYM ognisku
    cios trafia w OŚ pisma (zasada jednego ogniska → izolacja WEJŚCIA A do sad)

REZERWOWY CIOS (1–2 niezależne):
    celuje w INNE ogniwo linii (różne ogniska, różne podstawy normatywne)
    gotowy dla PETL WARIANT A (gdy główny 3×FAIL — staje się linią zapasową)
    rozwijany RÓWNOLEGLE, nie substytutywnie — NIE osłabia głównego

ZAKAZ ROZPRASZANIA:
    ciosy zbieżne tematycznie → SCALIĆ w jeden mocniejszy
    rezerwowy ≠ dywersja — uderza w INNE ogniwo, nie duplikuje głównego (nie rozmywa natarcia)

NAPIĘCIE Z ZASADĄ JEDNEGO PUNKTU NOŚNEGO:
    główny cios = JEDEN punkt; rezerwowy istnieje, ale nie rozprasza ognia głównego
```

**R10 — PROTOKÓŁ PROWENANCJI PRZED PETL (obligatoryjna bramka wejścia do sad):**

```
Armata MUSI przejść bramki 3 i 8 ZANIM orchestrator przekaże ją do danaco-agent-sad:

  Bramka 3 (prowenancja):  KAŻDY cytat w armacie = wywołanie bazy LEX 1:1
                           Armata bez prowenancji NIE wchodzi do PETL — BLOKADA STOP
  Bramka 8 (wierność):     WSKAZUJE NORMĘ + POPIERA AUTORYTETEM — oba weryfikowane
                           Format: {norma: przepis+brzmienie, autorytet: sygn+teza+ratio_decidendi}

  Niezdanie → retry armaty (max ×2) → po ×2: takeover CHIRURGICZNY (R2):
      orchestrator uzupełnia WYŁĄCZNIE brakujące prowenancje
      NIE przepisuje całej armaty (twórczy dorobek agenta zachowany)
```

> **Reguła brzegowa:** R10 (protokół salwy) wykonuje **orchestrator** PRZED pierwszym wywołaniem agenta sad — nie agent strategii i nie agent sad. Agent strategii **dostarcza** armatę do vault; orchestrator **waliduje** ją bramkami 3+8 i dopiero PASS otwiera PETL.

**Narzędzia:** `danaco-tool-orchestrator-armata` (ANALIZA — S), `danaco-tool-lex-szukaj` (READ), `danaco-tool-lex-pakiet` (READ — pakiet orzeczniczy), `danaco-tool-sprawa-zapisz` (WRITE — armata → vault).
**Bramki:** — (M2 nie ma bramki własnej; S kalkulowane, R10 wykonuje orchestrator przed PETL).

> **Decyzja TBD-03 (Wariant B — rozdzielenie generatora i walidatora):** Armata (M2) **NIE waliduje** bramki 7 (spójność/kompletność strategii) we własnym przebiegu — byłoby to naruszenie zasady „nie bądź sędzią we własnej sprawie" (generator nie ocenia własnych kandydatów). Bramka 7 w kontekście siły i spójności linii wiodącej należy do **M3 (Trigger)**, który ocenia produkty M1 i M2 ze świeżej perspektywy. Protokół prowenancji R10 (bramki 3+8) wykonuje **orchestrator** — niezależnie od agenta strategii. Walidacja bramki 7 dla przebiegu M2 jest zatem realizowana przez dwa niezależne mechanizmy: (a) orchestrator/R10 przed PETL, (b) M3 Trigger po zakończeniu M1–M2. Osobny przebieg `armata-waliduj` (Wariant A TBD-03) NIE jest wdrażany — kryterium S (siła) i kryterium bramki 7 (spójność) są wystarczająco rozdzielone przez architekturę M3 i R10. Decyzja zamknięta; TBD-03 resolved.

---

#### M3 — Trigger (synteza i wybór linii wiodącej — P8)

**Cel:** wybrać 1–2 linie wiodące i uszeregować linie zapasowe na podstawie **ważonej siły** S, z jawnymi składowymi na checkpoincie operatora.

**Metodyka — dlaczego formuła ważona, a nie intuicja.** Wybór linii „na czucie" prowadzi do błędu **przeceniania linii efektownej** — takiej, która ma jeden mocny argument i kilka kruchych. Formuła S celowo **karze najsłabsze ogniwo** (waga 0.4 na `min`), bo linia jest tak silna, jak jej najsłabsze ogniwo — przeciwnik uderzy właśnie w nie. Komponent geometryczny (`geom-EV`, waga 0.6) dodatkowo karze rozproszoną niepewność. Razem: linia z jednym mocnym i jednym słabym ogniwem przegra w rankingu z linią równomiernie solidną — i słusznie.

```
S = 0.4 × min(ogniwa) + 0.6 × geom-EV(pewności_węzłów)

CHECKPOINT PER LINIA (jawne składowe dla operatora):
    {min_ogniwo: [nazwa], val_min: [0..1], geom_ev: [0..1], S_wynik: [0..1]}
    → operator WIDZI, co ciągnie linię w dół i dlaczego → decyzja informowana
```

**Instrukcja krok-po-kroku:**
1. Dla każdego kandydata z `vault.ratio.kandydaci_linia[]` policz S (`danaco-tool-orchestrator-armata`).
2. Uszereguj kandydatów malejąco po S.
3. Wybierz **1–2 linie wiodące** (górny ranking) + uzasadnienie wyboru (dlaczego ta, nie tamta).
4. Pozostałe linie zapisz jako **linie zapasowe** (ranking S) — będą gotowe dla PETL WARIANT A, gdy główna 3×FAIL.
5. Argumentację ewentualną / petitum ewentualne zapisz w sekcji `ewentualne` — **NIE przekazywanej do sad** (izolacja WEJŚCIA A: sad testuje wyłącznie oś, nie peryferia).

> **Reguła brzegowa (izolacja):** linia ewentualna i petitum ewentualne istnieją po to, by pismo miało rezerwę, ale **nie wolno ich mieszać z linią wiodącą w teście sad**. Sad ma uderzyć w OŚ — gdyby dostał peryferia, „obroniłby" linię, która naprawdę jest krucha. To jest sens architektonicznej izolacji.

**Narzędzia:** `danaco-tool-orchestrator-armata` (ANALIZA — S), `danaco-tool-gate-audyt` (bramki 7, 9), `danaco-tool-sprawa-zapisz` (WRITE).
**Bramki:** **7** (spójność i siła linii — Wysoka), **9** (synteza strategiczna).

---

#### M4 — Prognoza procesowa (3 scenariusze + EV + R4 ryzyko-ogona)

**Cel:** zbudować trzy scenariusze z wartością oczekiwaną, **obligatoryjny profil ryzyka ogona** i próg ugodowy uwzględniający ten profil.

```
SCENARIUSZ OPTYMISTYCZNY:  pełne uwzględnienie żądania
    szansa [%] + warunki konieczne + najważniejsze ryzyka
SCENARIUSZ BAZOWY:         częściowe uwzględnienie / kompromis sądu
    szansa [%] + zakres prawdopodobnego rozstrzygnięcia
SCENARIUSZ PESYMISTYCZNY:  oddalenie żądania / przegrana
    szansa [%] + konsekwencje kosztowe + ryzyko per strona

EV = Σ (szansa_N × wartość_N) − ryzyko_kosztowe

UWAGA KRYTYCZNA: EV uśrednia ryzyko ogona DO ZERA → MUSI być uzupełnione o R4.
```

**R4 — RYZYKO-OGONA (obowiązkowy, nie opcjonalny):**

```
PROFIL RYZYKA RUINY:
    max_strata:    maksymalna strata przy scenariuszu pesymistycznym
                   = żądanie + koszty sądowe + koszty pełnomocnika przeciwnika (art. 98 KPC)
    p_ruina:       prawdopodobieństwo scenariusza pesymistycznego [%]
    kosztowy_rygor: IF zasada odpowiedzialności za wynik → koszty zastępstwa strony wygrywającej
    ryzyko_nieegzekwowalnosci: IF strona przeciwna bez majątku → pustka egzekucyjna (wygrana na papierze)

FORMAT W VAULT:
    {EV: [kwota], max_strata: [kwota], p_ruina: [%], koszty_ogon: [kwota]}

OCENA STRATEGICZNA (decyzja twarda):
    IF p_ruina > 30% AND max_strata > próg_klienta:
        → OBLIGATORYJNA adnotacja: "WYSOKI PRÓG RYZYKA OGONA — rekomendacja ugody"
        → próg_klienta = parametr operatora (jeśli podany) LUB 3 × EV (default)

UZASADNIENIE: pojedyncze EV zachęca do procesów wysokiego ryzyka SPRZECZNIE z interesem klienta;
              profil ogona koryguje optymizm EV o realny profil maksymalnych strat.
```

**Próg ugodowy (uwzględniający ogon):**

```
próg_min = EV − (dyskonto_ryzyka × p_ruina × max_strata)
           NIE samo "minimum akceptowalne" — minimum SKORYGOWANE o ryzyko ogona
```

> **Jak myśleć jak prawnik na tym etapie:** EV jest narzędziem księgowego, nie obrońcy. Klient nie gra w nieskończoną liczbę procesów, w których średnia się wyrówna — gra **w ten jeden**. Dlatego ważniejsze od „ile średnio wygram" jest „ile stracę, jak przegram, i jak bardzo to prawdopodobne". R4 jest mechanizmem, który zmusza system do wypowiedzenia tej prawdy na głos.

**Narzędzia:** `danaco-tool-prognoza` (ANALIZA — EV + profil ogona), `danaco-tool-sprawa-projekcja` (READ), `danaco-tool-gate-audyt` (bramka 9).
**Bramki:** **9** (werdykt zbiorczy — prognoza kompletna).

---

#### M5 — Analiza ugodowa (widełki + BATNA + ocena oferty)

**Cel:** wyznaczyć widełki ugodowe na bazie EV z M4, określić BATNA i — jeśli operator wskazał ofertę — ocenić ją.

```
WIDEŁKI UGODOWE (3 punkty per wartość EV z M4):
    KOTWICA:          otwierające żądanie ugodowe (zawyżone — punkt wyjścia do negocjacji)
    PUNKT RÓWNOWAGI:  wartość sprawiedliwa dla obu stron (realna ugoda)
    PRÓG ODEJŚCIA:    minimum — poniżej = brak ugody / powrót do sporu sądowego

BATNA — Best Alternative To Negotiated Agreement:
    co dzieje się, jeśli ugoda NIE dojdzie do skutku?
    wariant sądowy: czas (szacowany) + koszty + ryzyko per scenariusz (z M4)
    porównanie: ugoda vs. proces → rekomendacja per profil ryzyka klienta

OCENA OFERTY (jeśli operator wskazał kwotę):
    PRZYJMIJ:  kwota ≥ punkt_równowagi  AND  ryzyko_ogona wysokie
    NEGOCJUJ:  próg_odejscia < kwota < punkt_równowagi → kontrpropozycja = punkt_równowagi
    ODRZUĆ:    kwota < próg_odejscia → powrót do sporu / eskalacja
    + uzasadnienie + propozycja kontrpropozycji
```

> **Metodyka BATNA:** ugoda ma sens tylko wtedy, gdy jest lepsza od najlepszej alternatywy *bez* ugody. Jeśli BATNA (proces) daje wyższą wartość skorygowaną o ryzyko ogona niż oferta — odrzucamy. Jeśli niższą — przyjmujemy lub negocjujemy. Kotwica jest świadomie zawyżona, bo negocjacja przebiega w stronę środka — kto otwiera nisko, ten kończy nisko.

**Narzędzia:** `danaco-tool-ugoda` (ANALIZA — widełki/BATNA), `danaco-tool-prognoza` (READ — wartości z M4).
**Bramki:** — (operator decyduje o przyjęciu/odrzuceniu).

---

### 4. Specyfikacja wyjścia (delegatura bazowa)

```
danaco-agent-vault (sekcja: strategia):
    kontrargumentacja:   {macierz_6wym[], riposty[], ryzyka[], mapowanie_grafu}
    armata:              {sciezka: 1|2, cios_glowny, cios_rezerwowy[], S_glowna, S_rezerwowy}
                         [READ ONLY przez danaco-agent-sad — baza WEJŚCIA A do PETL]
    linia_wiodaca:       [{id_kotwicy, S, uzasadnienie, ogniwo_najslabsze}]   (1–2 linie)
    linie_zapasowe:      [{id_kotwicy, S, uzasadnienie}]   ← dla PETL WARIANT A (3×FAIL)
    ewentualne:          [{id_kotwicy, opis}]   ← NIE do sad (izolacja WEJŚCIA A)
    prognoza:            {scen_opt, scen_baz, scen_pes, EV, max_strata, p_ruina,
                          koszty_ogon, prog_ugodowy}
    ugoda:               {widełki: {kotwica, równowaga, próg_odejscia}, batna, ocena_oferty}
    meta:                {timestamp, agent: danaco-agent-strategia, wywołanie: bazowe, hash}

Artefakt PDF (autor: agent — STAN 1):
    Memorandum strategiczne — linia wiodąca, macierz kontrargumentów,
    3 scenariusze + profil ogona, rekomendacja ugodowa
```

### 5. Bramki finalne (delegatura bazowa)

| Nr | Przedmiot | Waga | Przy FAIL |
|---|---|---|---|
| 7 | Spójność i siła linii wiodącej | Wysoka | retry agenta ×3 → takeover (STAN 2) |
| 9 | Synteza strategiczna — werdykt zbiorczy | — | — |

---

## CZĘŚĆ II — DELEGATURA DELTA ETAPU

### 6. Warunek wejścia (delta)

Orchestrator wywołuje: `delta`. Agent posiada poprzedni wynik w `danaco-vault.strategia` i opis zapalnika w prompcie. Zapalnik jest **OTWARTY** (nieenumeratywny) — klasy A–E poniżej to **przykłady**, nie zamknięta taksonomia.

### 7. KROK 0 — OBOWIĄZKOWY (przed jakimkolwiek działaniem delta)

```
1. READ danaco-vault (sekcja: strategia) — poprzedni wynik (baza odniesienia)
2. READ opis zapalnika + klasa_zapalnika + cel_adwersaryjny z promptu orchestratora
3. TEST TWARDEGO WARUNKU POWROTU DO AKT (R6 — v2 + filtr relacyjny):
```

**Twardy warunek powrotu do akt (R6 — decyzja TWARDA, nie uznaniowa):**

```
DOMYŚLNIE: agent startuje od bieżącego stanu vault (stan: FALSE → bez powrotu)

IF nowe okoliczności przywołują / odnoszą się do stanu mogącego mieć ŹRÓDŁO W AKTACH,
   którego NIE MA w vault ani w danaco-index/streszczeniach
   AND zachodzi RELACJA między nowym faktem a istniejącą linią/subsumpcją (filtr relacyjny):
THEN obligatoryjny POWRÓT DO AKT (stan: TRUE):
     → danaco-tool-pdf-tekst + danaco-tool-ocr-pdf → pełne akta
     → deep analyze (powtórna dekompozycja narracji)
     → 3-krotne warstwowe filtrowanie każdego zdania wątku
     → cel: wyciągnięcie wszystkiego, co może obalić negatywny skutek procesowy

Stan UNCERTAIN (niepewność, czy źródło jest w aktach):
     → domniemanie FALSE, ALE adnotacja dla orchestratora (flaga do oceny)

Decyzja NIE należy do agenta — jest TWARDA w kontrakcie (if/then, nie „uznanie agenta").
```

### 8. Zadania delta

**ZAWSZE (niezależnie od klasy zapalnika):**
- Weryfikacja **macierzy kontrargumentów** — czy nowe okoliczności dodają nowe wymiary ataku albo wzmacniają/osłabiają istniejące riposty.
- Weryfikacja **linii wiodącej** — czy pozostaje aktualna i o wystarczającej sile S wobec nowych faktów.
- **Recalculate prognozy** — czy nowe okoliczności zmieniają szanse scenariuszy + profil ogona (R4).

**WARUNEK SZCZEGÓLNY — zapalnik klasy C (niekorzystne rozstrzygnięcie sądu):**

```
Budowa NOWEJ linii argumentacyjnej per zaskarżenie (additive → DODATKOWY):
    kontrargumentacja = jak sąd II instancji będzie BRONIŁ wyroku sądu I instancji
                        (analiza adwersaryjna — co sąd wyższy zrobi z naszym argumentem)
    armata = najsilniejszy zarzut zaskarżenia (obalający podstawę wyroku)
    prognoza per zaskarżenie:
        utrzymanie wyroku / zmiana / uchylenie i przekazanie
        czas postępowania II instancji + ryzyko kosztowe II instancji
        interes klienta = czas × koszty × szansa wygranej
```

**WARUNEK SZCZEGÓLNY — zapalnik klasy D (wątek równoległy):**

```
UTRZYMAJ wynik główny.
UZUPEŁNIJ / DODATKOWY — osobna ocena wątku równoległego:
    korzystny (precedens / prejudykat)        → jak wzmocnić główną argumentację
    niekorzystny (potencjalne res iudicata)   → zarządzanie ryzykiem / maskowanie ekspozycji
```

**WARUNEK SZCZEGÓLNY — zapalnik klasy E (stagnacja procesowa):**

```
Strategia per skarga na przewlekłość:
    skarga (ustawa z 17.06.2004 o skardze na przewlekłość) vs. ponaglenie (art. 37 KPA) → co daje więcej
    prognoza: szansa na uwzględnienie skargi + odszkodowanie (art. 12 ustawy)
    analiza ugodowa: ugoda ze Skarbem Państwa per art. 12 ust. 4
```

### 9. Vault roboczy delta

`danaco-agent-vault-delta` — WRITE, nowy per sesja delta (sekcja: `strategia`).

### 10. Wynik delta

| Kwalifikacja | Warunek |
|---|---|
| `UTRZYMAJ` | Linia, macierz, prognoza aktualne bez zmian |
| `KORYGUJ` | Konkretna sekcja wymaga recalibration (np. zmiana S linii, nowy scenariusz) |
| `UZUPEŁNIJ` | Nowe elementy kontrargumentacji additive obok istniejącej |
| `DODATKOWY` | Nowa linia per zapalnik klasy C (sekcja zaskarżenia — obok strategii głównej) |
| `WYCOFANIE` | **R5 — piąty tryb:** nowe okoliczności czynią dotychczasową linię niemożliwą do utrzymania (np. prejudykat przesądzający przegraną) → jawne wycofanie linii z uzasadnieniem |

### 11. Bramki finalne (delegatura delta)

| Nr | Przedmiot | Waga |
|---|---|---|
| 7 | Siła i spójność linii delta | Wysoka |
| 9 | Synteza strategiczna dla nowego zapalnika | — |

---

## 12. POWIĄZANIA (nazwy kanoniczne)

- **Poprzedni etap:** [`danaco-contract-ratio.md`](danaco-contract-ratio.md) — dostarcza subsumpcję, kandydatów linii i orzecznictwo.
- **Następny etap (pętla):** [`danaco-contract-sad.md`](danaco-contract-sad.md) — czyta sekcję `armata` + `linia_wiodaca` jako WEJŚCIE A do PETL.
- **Etap źródłowy hipotez:** `danaco-contract-akta.md` — produkuje `hipotezy_niewiarygodnosci` (P1) czytane przez armatę ŚCIEŻKA 2.
- **Master:** [`danaco-contract-orchestrator.md`](danaco-contract-orchestrator.md) — SEKCJA 3 (PETL), SEKCJA 4 (DELTA), R10 ARMATA-SALWA.
- **Wzorzec:** [`_schema.md`](_schema.md) — struktura dual-delegatura.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
