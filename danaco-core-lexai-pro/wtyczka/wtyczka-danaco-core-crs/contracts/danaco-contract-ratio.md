---
name: danaco-contract-ratio
description: >-
  Kontrakt agenta etapu subsumpcji (danaco-subsumpcja): budowa kotwicy
  5-elementowej (norma/próg/fakt/dowód/skutek) z sentinelem temporalnym (R1,
  tempus regit actum), mostu argumentacyjnego łączącego normę z autorytetem
  orzeczniczym (P5) oraz rankingu siły orzecznictwa w zależności od reżimu (R7). Definiuje
  delegaturę bazową (subsumpcja po danaco-akta) oraz delegaturę delta (rewalidacja
  temporalna i weryfikacja kotwic wobec zapalnika) dla agenta danaco-agent-ratio.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt Agenta Etapu Ratio

> **Zasada:** 1 kontrakt = 1 agent = 1 etap = 1 dokument z 2 delegaturami.
> Struktura wg [`_schema.md`](_schema.md): CZĘŚĆ I (delegatura bazowa) + CZĘŚĆ II (delta).
> **Etap subsumpcyjny:** tu powstaje **kotwica 5-elementowa**, **most argumentacyjny**
> (P5) i **sentinel temporalny** (R1 — tempus regit actum).

---

## 0. Rola etapu i metodyka (learning)

`danaco-ratio` (kanon komponentu: `danaco-subsumpcja`) to **serce rozumowania
prawniczego**: podciągnięcie ustalonego stanu faktycznego pod normę prawną i wyciągnięcie
skutku. Akta dostarczyły *fakt* (W2 — mapa dowodowa) i *narrację przeciwnika* (hipotezy
niewiarygodności); ratio dokłada *prawo* — i łączy je w **kotwicę 5-elementową**, która
jest atomem każdej linii argumentacyjnej.

**Dlaczego kotwica ma 5 elementów (learning):** klasyczny sylogizm prawniczy ma trzy
ogniwa (norma → fakt → skutek). To jednak za mało, by pismo obroniło się na rozprawie.
Danaco rozwija go do pięciu, bo dwa dodatkowe ogniwa decydują o *wytrzymałości*:

```
            KOTWICA 5-ELEMENTOWA
   ┌─────────┬──────────────────────────────────────────────┐
   │ NORMA   │ przepis: artykuł / paragraf / punkt (pełna podstawa) │
   │         │ + R-SENTINEL-TEMPORALNY: brzmienie z chwili zdarzenia │
   │ PRÓG    │ elementy hipotezy normy (warunki zastosowania)  │
   │ FAKT    │ konkretne fakty sprawy wypełniające próg (pinpoint W2) │
   │ DOWÓD   │ środek dowodowy potwierdzający fakt (pinpoint mapy dow.) │
   │ SKUTEK  │ dyspozycja normy → żądanie / zarzut / skutek prawny  │
   └─────────┴──────────────────────────────────────────────┘
```

Ogniwo PRÓG zmusza do rozpisania *przesłanek* normy (bez tego subsumpcja jest życzeniowa).
Ogniwo DOWÓD wiąże fakt z konkretnym środkiem dowodowym (bez tego teza jest gołosłowna —
art. 6 KC). **Siła kotwicy = siła najsłabszego ogniwa** (model min — wchodzi do formuły
S w strategii, P8). Kotwica z mocną normą, ale bez dowodu faktu, jest słaba — i tak ją
trzeba ocenić.

**Most argumentacyjny (P5):** powołanie normy to dopiero połowa. Drugą jest **poparcie
autorytetem** — konkretne orzeczenie SN/NSA/TK potwierdzające wykładnię (powołane *ratio
decidendi*, nie sam numer wyroku). Most = WSKAZUJE NORMĘ + POPIERA AUTORYTETEM. Brak
jednego z dwóch kroków = cytat niepełny = bramka 8 FAIL.

| Pole NAGŁÓWKA | Wartość |
|---|---|
| Etap | `danaco-ratio` (komponent: `danaco-subsumpcja`) |
| Agent | `danaco-agent-ratio` |
| Vault roboczy | `danaco-agent-vault` (sekcja: `ratio`) |
| Pipeline | SEKWENCYJNY — M0 (sentinel) + 5 modułów (M1–M5) |
| Bramki | 0 (temporalna), 3 (prowenancja — BLOKUJĄCA), 7, 8 |
| Pozycja w sekwencji | TRZECI — po `danaco-akta` |
| Zależność | **TWARDA** — czyta `vault.akta` + `vault.case` |

<!-- DANACO:KONTRAKT:START — generowane z danaco_kontrakty; nie edytuj recznie -->
### 0a. Kontrakt agregowany etapu (źródło: `danaco_kontrakty`, auto-generowane)

> Sekcja generowana z `etapy_runtime.kontrakt_etapu('ratio')` — suma kontraktów
> wszystkich komponentów wgranych do tego etapu. Nie edytuj ręcznie: zmiana progu w
> `danaco_wspolne/progi.py` lub reguły/zakazu w `danaco-kontrakty/*.yaml` propaguje
> się tu przez `skrypty/generuj_instrukcje.py`. Uzupełnia (nie zastępuje) mandatową
> strukturę `_schema.md` — atrybucja per komponent zachowana w tabeli progów.

**Bramki (suma z komponentów etapu):** 2, 3, 7, 8

#### Reguły jakościowe (suma kontraktów komponentów)
- Krok NIEZALEŻNY — sonda realnej dostępności prawa z bazy LEX PRZED pracą prawną.
- Kontrola śladu LEX_TRACE: baza odpowiada (ślad obecny) czy cicho pusta (brak śladu).
- Rekomendacja KONTYNUUJ / DEGRADED / STOP zasila bramkę 3 (prowenancja).
- Każdy cytat (artykuł, sygnatura, doktryna) poprzedzony realnym wywołaniem lex_*.
- Pakiet wiedzy o przepisie: lex_pakiet → przepis + orzecznictwo + komentarze + linie.
- Linie orzecznicze i rozbieżności judykatury — ustal i odnotuj.
- Brak komentarza w bazie → odnotuj wprost, nie uzupełniaj z pamięci.
- Kotwica 5-elementowa: norma + próg uznania + fakt + dowód + skutek.
- Warianty PVP: A (ostrożny), B (zbalansowany), C (agresywny) — min. 3 (PODŁOGA).
- Min. 5 norm bazowych i 3 normy dodatkowe per teza.
- Kandydaci armaty: liczba ścieżek to podłoga; BRAMKĄ jest selekcja — z dostępnych ścieżek grafu wskaż ≥2 realnie decydujące o wyniku (z uzasadnieniem każdej) i uzasadnij, czemu reszta to rezerwa (kandydaci_armaty.decydujace + rezerwa_uzasadnienie).
- 6 wymiarów: lex specialis ukryta, klauzule generalne in concreto, synteza międzygałęziowa, wykładnia konstytucyjna, wykładnia konwencyjna, argument z zasad.
- Min. 2 propozycje per wymiar; min. 12 łącznie (20 dla sciezka_sn) — to PODŁOGA przeciw lenistwu.
- BRAMKA PRZEJŚCIA to selekcja, nie wolumen — wskaż ≥2 propozycje realnie zmieniające wynik (z uzasadnieniem każdej) i uzasadnij, czemu reszta to rezerwa (sekcja.decydujace + rezerwa_uzasadnienie).
- Każda propozycja zakotwiczona w LEX — bez cytatów z pamięci.

#### Zakazy (suma kontraktów komponentów)
- Wejście w subsumpcję/redakcję przy rekomendacji STOP (cytaty bez śladu LEX_TRACE).
- Cytat bez wpisu w LEX_TRACE = blokada Gate 3 (BLOK w rygor/sciezka_sn).
- Sygnatura bez wcześniejszego wywołania nawigatora.
- Teza orzeczenia niezgodna z tezą pisma (wierność < próg) = Gate 8.
- Teza bez kotwicy 5-elementowej = niekompletna subsumpcja.
- Kontrola zgodności z aktami nadrzędnymi (konstytucja/konwencja).

#### Progi liczbowe (wymuszane, z atrybucją per komponent)
| Komponent | Próg | Wartość (min.) |
|---|---|---|
| DanacoLex | pokaz_artykul (liberalny) | 3 |
| DanacoLex | wzmocnij (liberalny) | 5 |
| DanacoLex | znajdz_linie (liberalny) | 1 |
| DanacoLex | pokaz_komentarz (liberalny) | 0 |
| DanacoLex | pokaz_artykul (rygor) | 5 |
| DanacoLex | wzmocnij (rygor) | 10 |
| DanacoLex | znajdz_linie (rygor) | 3 |
| DanacoLex | pokaz_komentarz (rygor) | 2 |
| DanacoLex | pokaz_artykul (sciezka_sn) | 10 |
| DanacoLex | wzmocnij (sciezka_sn) | 20 |
| DanacoLex | znajdz_linie (sciezka_sn) | 5 |
| DanacoLex | pokaz_komentarz (sciezka_sn) | 4 |
| DanacoSubsumpcja | min_elementow_kotwicy | 5 |
| DanacoSubsumpcja | min_wariantow_pvp | 3 |
| DanacoSubsumpcja | min_kandydatow_armaty | 1 |
| DanacoSubsumpcja | min_norm_oczywistych_per_teza | 5 |
| DanacoSubsumpcja | min_norm_nieoczywistych_per_teza | 3 |
| DanacoSubsumpcja | min_kontrargumentow_per_teza | 3 |
| DanacoSubsumpcja | max_kandydatow_armaty_glownej | 2 |
| DanacoFlow | min_propozycji_per_wymiar | 2 |
| DanacoFlow | liczba_wymiarow | 6 |
| DanacoFlow | min_propozycji_lacznie (liberalny) | 12 |
| DanacoFlow | min_propozycji_lacznie (rygor) | 12 |
| DanacoFlow | min_propozycji_lacznie (sciezka_sn) | 20 |
<!-- DANACO:KONTRAKT:END -->

---

## CZĘŚĆ I — DELEGATURA BAZOWA ETAPU

### ① Warunek wejścia (bazowe)

Po ukończeniu `danaco-akta`. Zależność TWARDA. Ratio wymaga mapy faktów/dowodów z akta.

### ② Specyfikacja wejścia

```
Z danaco-vault/akta (READ): rekonstrukcja_warstwy (W1/W2/W3), mapa_dowodowa,
                            dekompozycja_narracji, hipotezy_niewiarygodnosci
Z danaco-vault/case (READ): reżim_procesowy, terminy (READ — nie ponowne wywołanie)
```

---

### ③ Moduły operacyjne

#### M0 — Sentinel [go/no-go — przed właściwą pracą] (R9)

**Cel:** Sonda dostępności bazy LEX + gate aktualności — warunek wstępny.

**Skille agenta:**

- `danaco-tool-sentinel` → weryfikacja spójności i dostępności bazy LEX (`danaco-tool-lex-trace`).
- Wynik **GO** → kontynuacja pipeline. Wynik **NO-GO** → eskalacja
  `danaco-tool-orchestrator-checkpoint`.

> M0 NIE jest bramką 0–9 — to osobny mechanizm go/no-go.

**R-WALIDACJA-PROCESOWA (R9 — gate aktualności, sprzężony z DEADLINE-GATE):**

```
STAN NA DZIEŃ — per każda norma i orzeczenie:
    aktualnosc.data_weryfikacji = data ostatniej weryfikacji w bazie
    IF aktualnosc.data_weryfikacji < zapalnik.data:
        → RECOVERY: ponowne wyszukanie aktualnej wersji normy / orzeczenia
        → IF baza potwierdza aktualność: OK → kontynuacja
        → IF norma nowelizowana po dacie weryfikacji: AKTUALIZACJA obligatoryjna
        → IF norma uchylona: TEMPORALNY FAIL → przekazanie do R1 (SENTINEL-TEMPORALNY)

DEADLINE-GATE (sprzężony z bramką 1):
    IF termin_procesowy.aktualny istnieje w sprawie:
        → per każda norma: czy termin z niej wynikający jest jeszcze do dotrzymania?
        → IF norma dotyczy terminu prekluzyjnego: bramka 1 KRYTYCZNA FAIL
    CEL: nie generować pisma z normą, której termin już minął.
```

**Narzędzia:** `danaco-tool-sentinel`

---

#### M1 — Podstawy prawne i doktryna

**Cel:** Kompletacja norm z metrykami temporalnymi + komentarze.

**PROGI ILOŚCIOWE (P2 — minima jako bramka 2):**

```
≥ 5 podstaw normatywnych (bezpośrednio dotykających stanu faktycznego)
≥ 3 wyróżnione: {decydujące: [lista]} — normy przesądzające wynik
Reszta:          {rezerwa_uzasadnienie: [lista]} — normy wspierające uzasadnienie
Poniżej progów → bramka 2 FAIL (pokrycie normatywne niewystarczające)
```

**R-SENTINEL-TEMPORALNY (R1 — twarda bramka FAIL; tempus regit actum):**

```
ZASADA: subsumpcja pod brzmienie normy z CHWILI ZDARZENIA (nie chwili orzekania).
PODSTAWA: art. XXVI–XXVII Przepisów wprowadzających KC — intertemporalność ustawowa.

PER KAŻDA NORMA — obowiązkowe pola:
    norma.data_wejscia_w_zycie / norma.data_uchylenia / norma.nowelizacje[]
    prawo_intertemporalne: co obowiązywało w chwili zdarzenia faktycznego?

SPRAWDZENIE TEMPORALNE (bramka — TWARDA FAIL):
    IF norma.data_wejscia_w_zycie > zdarzenie.data → TEMPORALNY FAIL
    IF norma.data_uchylenia       < zdarzenie.data → TEMPORALNY FAIL
    TEMPORALNY FAIL → bramka 0 FAIL (reżim i dopuszczalność): STOP etapu
    Orchestrator: eskalacja danaco-tool-orchestrator-checkpoint

PROPAGACJA DO KEYSTONE (analiza prawna):
    Błąd temporalny w normie = błąd w kotwicy 5-elementowej M4 = KEYSTONE FAIL.
    Dlatego SENTINEL-TEMPORALNY musi być wykonany PRZED M4 (nie po).
```

**Skille agenta:** wyszukiwanie norm per twierdzenie z mapy faktów · weryfikacja metryki
temporalnej (R1) per norma · pobranie komentarzy doktrynalnych per kluczowe normy ·
weryfikacja lex specialis wobec lex generalis · normy ukryte (pomijane przez przeciwnika)
· klasyfikacja: decydujące vs. rezerwa_uzasadnienie.

**Narzędzia:** `danaco-tool-lex-szukaj` · `danaco-tool-lex-pakiet` · `danaco-tool-lex-komentarz` · `danaco-tool-lex-wiernosc` · `danaco-tool-gate-audyt` (bramki 0 temporalna, 3 prowenancja)

**Bramki:** **0 (TEMPORALNY FAIL → STOP), 3 (prowenancja — każdy cytat = wywołanie bazy LEX).**

---

#### M2 — Orzecznictwo i linie orzecznicze [most argumentacyjny — P5 · R7]

**Cel:** Ranking orzecznictwa per linię z weryfikacją aktualności i z mostem argumentacyjnym.

**PROGI ILOŚCIOWE (P2 — minima jako bramka 2):**

```
≥ 3 orzeczenia per kotwica subsumpcji (co najmniej 1 SN/NSA/TK)
Pole {decydujące: [sygn. orzeczeń kluczowych]} w vault — wymagane
Niespełnienie → bramka 2 FAIL (pokrycie orzecznicze niewystarczające)
```

**MOST ARGUMENTACYJNY (P5 — dwa kroki, oba weryfikowane niezależnie):**

```
WSKAZUJE NORMĘ:      przepis + art./§/pkt + tekst normy + wersja temporalna (z M1)
POPIERA AUTORYTETEM: konkretne orzeczenie SN/SA/NSA/TK/ETPC potwierdzające wykładnię
                     — nie tylko sygnatura wyroku, lecz powołane RATIO DECIDENDI
Sprzężenie z bramką 8: oba kroki weryfikowane niezależnie (brak jednego = FAIL).
```

**R-RANKING-SIŁY-KONTEKSTOWY (R7 — przełącznik reżimu; hierarchia z vault/case.reżim):**

```
REŻIM CYWILNY (KPC):
    uchwały SN → wyroki SN → wyroki SA → wyroki SO
    SN > SA > SO (certyfikacja SN z art. 390 KPC nadaje moc formalną)

REŻIM ADMINISTRACYJNY / SĄDOWOADM. (KPA / PPSA):
    uchwały NSA → wyroki NSA → wyroki WSA
    NSA > WSA (SN = pomocniczy, NIE główny autorytet)
    ⚠ BŁĄD: powołanie SN jako głównego autorytetu w sprawie PPSA = błąd autorytetu
            → natychmiastowa utrata wiarygodności na rozprawie

REŻIM KARNY (KPK):
    uchwały SN → wyroki SN → wyroki SA → wyroki SO
    Izba Karna/Wojskowa SN > Izba Cywilna SN (kwestie karne)

REŻIM KONSTYTUCYJNY:   TK → SN / NSA → SA
REŻIM KONWENCYJNY (EKPC): ETPC → TK → SN / NSA

Implementacja: vault/ratio.orzecznictwo.decydujące[] musi mieć pole:
    {orzeczenie, sygn., data, reżim, hierarchia_pozycja, czy_priorytetowe}
Bramka 7 (spójność grafu): sprawdza poprawność hierarchia_pozycja per reżim.
```

**Skille agenta:** dobór orzeczeń per kotwica · identyfikacja rozbieżności orzeczniczych
(dwie linie kontra) · ranking: siła + aktualność + trafność per stan faktyczny · cytaty
1:1 z weryfikacją wierności (pinpoint: sygn./data/ustęp/teza) · per orzeczenie
`{WSKAZUJE_NORMĘ, POPIERA_AUTORYTETEM}` · badanie aktualności (czy nie zmienione uchwałą).

**Narzędzia:** `danaco-tool-lex-szukaj` · `danaco-tool-lex-wzmocnij` · `danaco-tool-lex-wiernosc` · `danaco-tool-gate-audyt` (bramki 3, 8)

**Bramki:** 2 (progi P2 — pokrycie orzecznicze), 3 (prowenancja orzeczenia), 7 (spójność hierarchii R7), 8 (wierność cytatu).

---

#### M3 — Kontrola konstytucyjna i konwencyjna [WARUNKOWY]

**Cel:** Test zgodności z Konstytucją RP i EKPC — gdy reżim/fakty wskazują.

**Warunek aktywacji:** kwestia konstytucyjna (ograniczenie praw / nierówność /
dyskryminacja). Jeśli moduł nieaktywny → bramka 7 POMINIĘTA (jawna adnotacja).

**Skille agenta:** wzorzec kontroli (art. 32, 45, 64, 77 Konstytucji) · test
proporcjonalności (cel / konieczność / proporcjonalność sensu stricto) · art. 6 EKPC
(rzetelny proces — orzecznictwo ETPC) · ścieżka proceduralna (sąd / TK / Komitet ONZ).

**Narzędzia:** `danaco-tool-lex-szukaj` · `danaco-tool-lex-pakiet` · `danaco-tool-gate-audyt` (bramka 7)

**Bramki:** 7 (spójność grafu — POMINIĘTA jeśli moduł nieaktywowany).

---

#### M4 — Subsumpcja klasyczna (kotwice 5-elementowe) [KEYSTONE]

**Cel:** Podciągnięcie stanu faktycznego pod normę per każdą tezę.

**PROGI ILOŚCIOWE (P2 — bramka 2 KRYTYCZNA):**

```
≥ 3 kotwice 5-elementowe per teza wiodąca (poniżej = pokrycie subsumpcyjne niewystarczające)
Per kotwica: ≥ 1 pinpoint dowodowy z W2 mapy dowodowej (brak = FAIL dowodowy)
Per kotwica wiodąca: ≥ 3 kontrargumenty przeciwnika + riposty (brak = KOTWICA_WIODACA_BEZ_KONTRARGUMENTOW → bramka 2 FAIL)
```

**Skille agenta — per każda teza prawna: kotwica 5-elementowa:**

```
NORMA:  przepis (artykuł/paragraf/punkt — pełna podstawa)
        R-SENTINEL-TEMPORALNY PER KOTWICĘ (R1):
          IF norma.data_wejscia > zdarzenie.data → TEMPORALNY FAIL tej kotwicy
          → kotwica NIE wchodzi do linii wiodącej
PRÓG:   elementy hipotezy normy (warunki zastosowania)
FAKT:   konkretne fakty sprawy wypełniające próg (pinpoint z W2)
DOWÓD:  środek dowodowy potwierdzający fakt (pinpoint z mapy dowodowej)
SKUTEK: dyspozycja normy → żądanie / zarzut / skutek prawny
```

- Per kotwica: warianty A / B / C (różne ścieżki prawne dla tej samej tezy).
- Ocena wagi każdego ogniwa (**najsłabsze ogniwo = siła kotwicy** → formuła S, P8).

**Narzędzia:** `danaco-tool-lex-szukaj` · `danaco-tool-lex-wiernosc` · `danaco-tool-sprawa-podgraf` (węzły kotwic) · `danaco-tool-gate-audyt` (bramki 0, 2, 7, 8)

**Bramki:** **0 (TEMPORALNY FAIL per kotwicę — STOP), 2 (≥3 kotwice — KRYTYCZNA), 7, 8.**

---

#### M5 — Argumentacja nieoczywista

**Cel:** Warstwa twórcza ponad subsumpcją klasyczną.

**Skille agenta:** klauzule generalne (art. 5 KC — zasady współżycia; dobra wiara;
uzasadnione oczekiwania — art. 2 Konstytucji RP) · lex specialis ukryta (normy szczególne
pomijane przez stronę) · synteza międzygałęziowa (prawo pracy + cywilne / cywilne + adm.)
· wykładnia prokonstytucyjna i proeuropejska (art. 91 Konstytucji) · wykładnia
celowościowa (ratio legis) · argumenty a contrario, a maiori ad minus, a fortiori.

**Narzędzia:** `danaco-tool-lex-szukaj` · `danaco-tool-lex-wzmocnij` · `danaco-tool-gate-audyt` (bramki 7, 8)

**Bramki:** 7 (spójność argumentacji), 8 (wierność cytatu).

---

### ④ Specyfikacja wyjścia (delegatura bazowa)

```
danaco-agent-vault (ratio):
    podstawy_prawne:     normy + metryki temporalne (R1) + komentarze
    orzecznictwo:        ranking per kotwica + linie orzecznicze + rozbieżności
                         (pole hierarchia_pozycja per reżim — R7)
    zgodnosc_konst:      analiza TK/EKPC (jeśli aktywowany M3)
    subsumpcja:          kotwice 5-elementowe per teza (warianty A/B/C)
    argumentacja_niezbo: klauzule generalne + lex specialis ukryta + synteza
    kandydaci_linia:     lista kotwic jako kandydaci na linię wiodącą (do strategii)
    meta:                {timestamp, agent: danaco-agent-ratio, wywołanie: bazowe, hash}

Artefakt PDF (autor: orchestrator):
    Analiza prawna — podstawy / orzecznictwo / subsumpcja / argumentacja
```

### ⑤ Bramki finalne (delegatura bazowa)

| Nr | Przedmiot | Waga | Przy FAIL |
|---|---|---|---|
| 3 | Prowenancja cytatu (każdy cytat = wywołanie bazy LEX) | **BLOKUJĄCA** | STOP eksportu |
| 7 | Spójność grafu (w tym hierarchia orzecznictwa R7) | Wysoka | Retry |
| 8 | Wierność cytatu (most argumentacyjny P5) | Wysoka | Retry |

Bramka 0 temporalna (R1) jest sprawdzana w M0/M1/M4 — TEMPORALNY FAIL = STOP etapu.
Po 3× FAIL na bramce **KRYTYCZNEJ lub Wysokiej** → **takeover chirurgiczny (R2)** → STAN 2.
Bramka **BLOKUJĄCA** (bramka 3 — prowenancja) NIE ma mechanizmu retry ani 3-strike: FAIL terminalny → brak eksportu PDF → STAN 3 (chyba że orchestrator posiada rzeczywiste wywołanie bazy LEX — wtedy STAN 2 jednego cytatu; szczegóły: `learning/regula-3-strike.md §2.3`).

---

## CZĘŚĆ II — DELEGATURA DELTA ETAPU

### ① Warunek wejścia (delta)

Orchestrator nadaje wywołanie `delta`. Agent `danaco-agent-ratio` posiada poprzedni wynik
w `danaco-vault` (sekcja: ratio).

### ② KROK 0 — OBOWIĄZKOWY

```
1. READ danaco-vault (sekcja: ratio) — poprzedni wynik
2. READ opis_zapalnika z promptu orchestratora
3. M0 — Sentinel: GO/NO-GO — OBOWIĄZKOWE przed działaniem w KAŻDYM wariancie
   (w tym gate aktualności R9 — sprawdzenie czy normy/orzeczenia nie zdezaktualizowały się
    między wersją bazową a datą zapalnika)
4. TEST twardego warunku powrotu do akt (v2 — trójstanowy, §3 _schema)
   Szczegóły: ../stages/delta/twardy-warunek-akt.md
```

### ③ Twardy warunek powrotu do akt (R6 — if/then)

Dla ratio kluczowy jest **sentinel temporalny przy wznowieniu**: jeśli między wersją bazową
a zapalnikiem norma została znowelizowana lub uchylona, kotwica oparta na starym brzmieniu
musi zostać przeliczona (R9 → R1). Zapalnik dotykający faktu spoza vault → powrót do akt.

### ④ Zadania delta (weryfikacja, nie budowa od zera)

**ZAWSZE:**

- Weryfikacja podstaw normatywnych: czy nowe okoliczności wskazują nowe normy lub
  podważają dotychczasowe (z ponownym sprawdzeniem temporalnym R1).
- Weryfikacja orzecznictwa: czy nowe dokumenty powołują orzeczenia wymagające odpowiedzi
  lub nowej linii (R7 — hierarchia per reżim).
- Weryfikacja subsumpcji: czy kotwice 5-elementowe są aktualne wobec nowego materiału
  (fakty i dowody z akta-delta).

**WARUNEK SZCZEGÓLNY — zapalnik = niekorzystne rozstrzygnięcie sądu (klasa C):**

```
Cel ratio zmienia się z „argumentacja vs. przeciwnik" na „identyfikacja uchybień sądu":
    → naruszenie prawa materialnego: błędna wykładnia / pominięcie normy
    → naruszenie prawa procesowego: uchybienia art. 379 KPC (nieważność)
      / wadliwe przeprowadzenie dowodów / naruszenie zasad koncentracji materiału
    → błąd w ustaleniach faktycznych: sprzeczność z materiałem dowodowym

KOTWICA 5-ELEMENTOWA PER KAŻDY ZARZUT zaskarżenia:
    NORMA: przepis o danym rodzaju uchybienia sądu
    PRÓG:  elementy danego uchybienia (np. przesłanki nieważności)
    FAKT:  konkretne zachowanie / zaniechanie sądu w tej sprawie
    DOWÓD: protokół / uzasadnienie / akta (pinpoint)
    SKUTEK: uchylenie / zmiana / stwierdzenie nieważności postępowania
→ ranking uchybień wg wagi i szansy skuteczności zarzutu
```

**WARUNEK SZCZEGÓLNY — zapalnik = stagnacja procesowa (klasa E):**

```
Ratio szuka podstaw prawnych reagowania:
    ustawa z 17.06.2004 o skardze na naruszenie prawa strony do rozpoznania sprawy
      bez nieuzasadnionej zwłoki (art. 2 § 1, art. 4 — przesłanki skargi)
    KPA art. 37 (ponaglenie) / PPSA art. 52 i art. 149 (skarga na bezczynność/przewlekłość)
→ kotwica 5-elementowa dla skargi na przewlekłość
```

### ⑤ Wynik delta

| Kwalifikacja | Warunek | Zakres zmiany |
|---|---|---|
| `UTRZYMAJ` | Subsumpcja + orzecznictwo aktualne, zapalnik bez wpływu | Brak (log) |
| `KORYGUJ` | Konkretna kotwica / linia orzecznicza nieaktualna | Sekcja + wyjaśnienie |
| `UZUPEŁNIJ` | Nowe podstawy / nowe zarzuty zaskarżeniowe (additive) | Append |
| `DODATKOWY` | Nowy byt (np. odrębna kotwica skargi na przewlekłość) | `vault.ratio_dodatkowy` |
| `WYCOFANIE` (R5) | Brak utrzymywalnej kotwicy; warunki kumulatywne | Oryginał UTRZYMAJ + wycofanie; STOP + eskalacja |

### ⑥ Vault roboczy delta

`danaco-agent-vault-delta` — WRITE, nowy per sesja. NIE nadpisuje wyniku bazowego.

### ⑦ Bramki finalne (delegatura delta — na sekcjach zmienionych)

| Nr | Przedmiot | Waga | Przy FAIL |
|---|---|---|---|
| 3 | Prowenancja cytatu (niezmienna niezależnie od klasy) | **BLOKUJĄCA** | STOP |
| 7 | Spójność grafu | Wysoka | Retry |
| 8 | Wierność cytatu | Wysoka | Retry |

---

## Powiązania

- Wzorzec: [`_schema.md`](_schema.md)
- Poprzedni etap: [`danaco-contract-akta.md`](danaco-contract-akta.md) (czytane: `vault.akta` — mapa dowodowa, hipotezy)
- Źródło reżimu/terminów: [`danaco-contract-case.md`](danaco-contract-case.md) (`vault.case`)
- Następny etap: `danaco-contract-strategia.md` (czyta `kandydaci_linia` — formuła S, P8)
- Master: [`danaco-contract-orchestrator.md`](danaco-contract-orchestrator.md)
- Delta: `../stages/delta/twardy-warunek-akt.md` · `../stages/delta/sad-jako-adwersarz.md`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
