---
name: danaco-sedzia
user-invocable: false
description: >-
  Silnik próbnego sądu — jedyny komponent etapu sad w pipeline Danaco Core CRS. Bierze linię wiodącą zbudowaną przez strategię i próbuje ją obalić jednym celnym ciosem 4-elementowym (KONTRTEZA / OGNISKO / PODSTAWA / SKUTEK) wymierzonym w punkt nośny osi pisma, dostarczając orchestratorowi materiał do binarnego werdyktu (BRONI SIĘ / UPADA / DO PRZEBUDOWY) w pętli PETL×3. Nie ma progu ilościowego — bramką jest celność poparta prowenancją. Bramki 7 i 9; ocenę ≥80% wystawia orchestrator.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-sedzia

> Kontrakt wywołania: [`contract.md`](contract.md)
> Etap macierzysty: [`../../../stages/sad/SKILL.md`](../../../stages/sad/SKILL.md)
> Kontrakt etapu: [`../../../contracts/danaco-contract-sad.md`](../../../contracts/danaco-contract-sad.md) · Master pętli: [`../../../contracts/danaco-contract-orchestrator.md`](../../../contracts/danaco-contract-orchestrator.md) (SEKCJA 3)

---

## Identyfikator kanonalny

`danaco-sedzia`

| Pole | Wartość |
|---|---|
| Slug kanonalny | `danaco-sedzia` |
| Grupa | `sad-group` (jedyny komponent etapu) |
| Etap | `danaco-sad` |
| Moduły operacyjne | `danaco-mod-atak-analiza` (M1) · `danaco-mod-atak-teza` (M2) |
| Agent wykonawczy | `danaco-agent-sad` |
| Bramki | 7 (cios w punkt nośny) · 9 (werdykt per iteracja) · [wejście armaty: 3 + 8 — egzekwuje orchestrator] |
| Narzędzia rdzeniowe | `danaco-tool-sedzia-szkielet` · `danaco-tool-sedzia-werdykt` |
| Status (registry) | ✓ istniejący |

---

## Rola

`danaco-sedzia` to **silnik próbnego sądu** etapu `danaco-sad`: bierze linię wiodącą zbudowaną przez strategię i **próbuje ją obalić jednym celnym ciosem 4-elementowym** (KONTRTEZA / OGNISKO / PODSTAWA / SKUTEK) wymierzonym w punkt nośny osi pisma, dostarczając orchestratorowi materiał do **binarnego werdyktu** (BRONI SIĘ / UPADA / DO PRZEBUDOWY) w pętli PETL×3.

### Pełny opis roli i celu (warstwa metodyczna)

Linia wiodąca, którą strategia wskazała jako najsilniejszą ścieżkę grafu sprawy, jest na tym etapie **wciąż tylko hipotezą** — nie decyzją. Zanim oprzemy na niej pismo procesowe, poddajemy ją **próbie ogniowej**: niezależny czynnik przyjmuje rolę najgroźniejszego przeciwnika — sędziego-sceptyka i strony przeciwnej w jednym — i stara się tę linię **przewrócić**. Filozofia jest brutalnie pragmatyczna i głęboko procesowa: **sprawę przegrywa się na argumencie, którego nie przewidziano.** Lepiej, by linia upadła **tu** — w bezpiecznym środowisku, gdzie da się ją wzmocnić — niż **tam**, na sali rozpraw, gdzie przegrana jest ostateczna i często niewzruszalna (powaga rzeczy osądzonej, art. 366 KPC; prekluzja zarzutów, art. 207 § 6, art. 217 § 2 KPC).

`danaco-sedzia` jest **komponentem-silnikiem** tej próby. Nie jest sędzią w sensie wydającego rozstrzygnięcie — **ocenę binarną ≥80% i werdykt wystawia wyłącznie orchestrator** (trzecia, niezależna pozycja arbitra). Komponent dostarcza dwóch rzeczy: (1) **szkielet ciosu** (`danaco-tool-sedzia-szkielet`) — surowiec analityczny wskazujący punkt nośny i wstępny zarys tezy obalającej; (2) **utrwalony werdykt** (`danaco-tool-sedzia-werdykt`) — kanał, którym orchestrator zapisuje rozstrzygnięcie iteracji do nienadpisywalnego `danaco-agent-vault-sad`. Pomiędzy nimi pracuje agent `danaco-agent-sad`, dopracowując cios do pełnej, czteroelementowej, procesowo bezbronnej-lub-zabójczej postaci.

Celem komponentu **nie jest** policzenie słabości linii ani zbudowanie macierzy ryzyk (to robi `danaco-contra` na etapie strategii). Celem jest **jeden, najlepszy cios**, który albo przewraca oś, albo dowodzi jej wytrzymałości. Miarą nie jest objętość — **sto słabych zarzutów nie przewraca linii, którą przewraca jeden trafny.** Stąd: `danaco-sedzia` **nie ma progu ilościowego**; bramką przejścia jest **celność poparta prowenancją**, nie liczba pozycji.

### Czym `danaco-sedzia` różni się od `danaco-contra` (granica nierozmywalna)

| Wymiar | `danaco-contra` (etap strategia) | `danaco-sedzia` (etap sad) |
|---|---|---|
| Zadanie | Buduje **macierz** kontrargumentów (≥6 wymiarów ataku, pełne pokrycie frontów) | Szuka **jednego ciosu** przewracającego konkretnie wybraną oś |
| Miara jakości | Kompletność — czy zmapowano wszystkie fronty | Celność — czy ten cios obala tezę |
| Próg | Ilościowy (pokrycie wymiarów) | **Brak progu ilościowego** — bramką jest celność + prowenancja |
| Cel pracy | Uodpornić linię na całe spektrum ataków | Stwierdzić, czy oś wytrzymuje **najmocniejszy** atak |
| Wynik | Macierz kontrargumentów (wejście do `danaco-armata`) | Werdykt BRONI SIĘ / UPADA / DO PRZEBUDOWY |

> **Paradoks jakości.** Im skuteczniej `danaco-sedzia` atakuje, tym lepsze pismo wyjdzie z redakcji — bo linia, która przetrwała brutalny test, jest *naprawdę* mocna. Sukcesem komponentu jest **znalezienie słabości**, nie jej zatuszowanie. Uczciwy werdykt UPADA jest wynikiem prawidłowym, nie porażką.

---

## Etap i moduł

**Etap:** `danaco-sad` | **Moduły:** `danaco-mod-atak-analiza` (M1) → `danaco-mod-atak-teza` (M2)

```
              danaco-sedzia (komponent-silnik etapu sad)
                              │
        ┌─────────────────────┴─────────────────────┐
        ▼                                            ▼
  M1 atak-analiza                              M2 atak-teza
  (punkt nośny + szkielet 4-elem.)            (cios 4-elem. kompletny)
  → danaco-tool-sedzia-szkielet               → KONTRTEZA/OGNISKO/PODSTAWA/SKUTEK
                                              → bramki 7 (+3,8 podstawy)
        └─────────────────────┬─────────────────────┘
                              ▼
              ORCHESTRATOR (poza komponentem):
              ocena binarna ≥80% (koniunkcja a–d, P7)
              → danaco-tool-sedzia-werdykt → vault-sad (bramka 9)
```

Komponent jest **rozłożony na dwa moduły** etapu, spięte przez dwa narzędzia rdzeniowe (`sedzia-szkielet` w M1+M2, `sedzia-werdykt` przy zamknięciu iteracji). Mapowanie komponent→moduł:

| Faza | Moduł | Co robi `danaco-sedzia` | Narzędzie rdzeniowe |
|---|---|---|---|
| Analiza | [`danaco-mod-atak-analiza`](../../../stages/sad/modules/danaco-mod-atak-analiza.md) | Identyfikuje **punkt nośny** (ogniwo, którego upadek rozsadza całą oś) i buduje szkielet 4-elem. | `danaco-tool-sedzia-szkielet` |
| Teza | [`danaco-mod-atak-teza`](../../../stages/sad/modules/danaco-mod-atak-teza.md) | Dopracowuje **cios 4-elementowy** z prowenancją; self-test (a)–(d) | `danaco-tool-sedzia-szkielet` (dopracowanie) |
| Werdykt | (po M2, kompetencja orchestratora) | Utrwala **werdykt** iteracji w `danaco-agent-vault-sad` | `danaco-tool-sedzia-werdykt` |

---

## Warunek aktywacji

**WARUNKOWY** — komponent uruchamiany w pętli PETL, gdy istnieje linia wiodąca do przetestowania. Per wywołanie:

### BIEG BAZOWY

```
AKTYWACJA gdy:
  ✓ danaco-strategia ukończona (linia_wiodaca + armata istnieją w vault/strategia)
  ✓ R10 ARMATA-SALWA zakończony przez orchestratora:
      armata przeszła bramkę 3 (prowenancja) I bramkę 8 (wierność)
      → armata bez prowenancji NIE wchodzi do PETL = BLOKADA STOP przed komponentem
  ✓ orchestrator inicjuje iterację sad (orchestrator_router → orchestrator_deleguj)

NIE-aktywacja:
  ✗ brak ukończonej strategii → komponent nie ma WEJŚCIA A
  ✗ armata nie zdała bramek 3/8 → retry armaty (×2) → takeover chirurgiczny (R2)
  ✗ poza kontekstem sprawy → odpowiedź w czacie, bez rejestru/audytu
```

### DELTA

```
AKTYWACJA gdy:
  ✓ orchestrator wywołuje delta (rozpoznana ŚCIEŻKA 2 — sprawa w toku)
  ✓ KROK 0 DELTA wykonany: READ vault-sad (sesja bazowa) + vault-delta/strategia-delta
                          + opis zapalnika + klasa_zapalnika

ROZSTRZYGNIĘCIE delta (zasada delta — 5 trybów):
  IF strategia-delta: linia_wiodaca = UTRZYMAJ AND zapalnik nie dotyka FUNDAMENTU
     → UTRZYMAJ (konfrontacja poprzednia AKTUALNA — próbny sąd NIE powtarzany)
  IF linia ZMIENIONA (KORYGUJ/UZUPEŁNIJ/DODATKOWY)
     → NOWA konfrontacja → seria iteracja_delta_N (APPEND)
  IF klasa C (niekorzystne rozstrzygnięcie sądu)
     → cios = REPLIKA SĄDU II INSTANCJI (patrz: Zasady specyficzne)
  IF WYCOFANIE (R5)
     → konfrontacja bezprzedmiotowa — adnotacja w vault-delta, brak nowej iteracji
```

> **Twardy warunek powrotu do akt (R6).** `danaco-sedzia` zwykle NIE wymaga powrotu do akt — operuje na **linii**, nie na surowych dowodach. Jeśli jednak nowy zapalnik wnosi fakt **o źródle w aktach**, dotykający fundamentu testowanej linii (filtr relacyjny = TRUE), decyzja o powrocie należy do **warunku twardego w kontrakcie strategii** (if/then, nie uznaniowo) — nie do komponentu sad.

---

## Wywołanie

Komponent jest wywoływany **wyłącznie przez orchestratora** (nigdy bezpośrednio przez operatora ani inny agent). Sekwencja per iteracja:

```
ORCHESTRATOR
  │ 1. orchestrator_router → rozpoznaje etap = sad, ścieżka = bazowa|delta
  │ 2. R10 ARMATA-SALWA: weryfikuje bramki 3+8 armaty (READ vault/strategia.armata)
  │      FAIL → STOP, retry armaty; PASS → przekaż dalej
  │ 3. orchestrator_deleguj(danaco-agent-sad, brief: {linia_wiodaca, armata})
  ▼
danaco-agent-sad  (komponent danaco-sedzia w działaniu)
  │ M1: danaco-tool-sprawa-odczytaj(vault, [strategia/linia_wiodaca, strategia/armata])
  │     danaco-tool-sedzia-szkielet(linia, armata) → {kontrteza, ognisko, podstawa_wstepna, skutek}
  │ M2: danaco-tool-lex-szukaj / danaco-tool-lex-wiernosc → podstawa 1:1 (bramka 3)
  │     dopracowanie ciosu 4-elem. → self-test (a)–(d) AND
  │     APPEND treść tezy → danaco-agent-vault-sad (iteracja_N)
  │ PRZEKAZANIE orchestratorowi (WEJŚCIE B kompletne)
  ▼
ORCHESTRATOR  (ocena — kompetencja WYŁĄCZNA)
  │ ocena binarna ≥80% = koniunkcja (a)∧(b)∧(c)∧(d)  [P7]
  │ danaco-tool-sedzia-werdykt(teza) → werdykt + przekonanie_%
  │ APPEND {werdykt, przekonanie_%, timestamp} → vault-sad (bramka 9)
  │ danaco-tool-gate-audyt(ktore=[7,9])
  │ danaco-tool-orchestrator-log(SAD [PASS|FAIL], iteracja N, przekonanie %)
  ▼
  PASS (BRONI SIĘ)  → inicjuj danaco-agent-redakcja
  FAIL (UPADA / DO PRZEBUDOWY) → ujawnij tezę strategii → iteracja N+1 (max ×3)
```

**Granica kompetencji (nierozmywalna):** komponent (przez agenta) **buduje cios i deklaruje** wartości `kryteria{a,b,c,d}`; **nie ocenia werdyktu**. Self-test (a)–(d) służy wyłącznie decyzji „przekazać / dopracować". Werdykt = orchestrator.

---

## Wejście / Wyjście

### Wejście

| Źródło | Sekcja / dane | Tryb | Uwaga |
|---|---|---|---|
| `danaco-vault/strategia` | `linia_wiodaca` (główna — NIE ewentualna) | READ | Izolacja WEJŚCIA A — cios trafia w OŚ |
| `danaco-vault/strategia` | `armata` (po R10 ARMATA-SALWA) | READ | Tylko po przejściu bramek 3+8 |
| Baza LEX | normy / orzecznictwo / komentarze | READ (przez narzędzia) | Podstawa ciosu — NIGDY z pamięci modelu |
| [delta] `danaco-agent-vault-sad` | poprzednia teza (sesja bazowa) | READ | KROK 0 DELTA |
| [delta] `danaco-vault-delta` | sekcja `strategia-delta` + zapalnik | READ | KROK 0 DELTA |

**WYKLUCZONE z wejścia (izolacja — orchestrator egzekwuje technicznie):** `linie_zapasowe`, `petitum_ewentualne`, `argumentacja_warunkowa`, `kontrargumentacja`, `prognoza`, `ugoda`, `danaco-agent-vault` innych etapów. Cel izolacji: cios ma trafić w oś pisma, nie w peryferia; agent, który „obalił" argument poboczny, niczego nie udowodnił o linii głównej.

### Wyjście

```
danaco-agent-vault-sad  (OSOBNY PLIK — nie część vault głównego; APPEND-ONLY)
  iteracja_N:                                          ← bieg bazowy
    {kontrteza, ognisko, podstawa, skutek,             ← treść: agent (danaco-sedzia)
     kryteria{a,b,c,d}}                                ← deklaracja agenta
    {werdykt, przekonanie_%, timestamp}                ← orchestrator (sedzia-werdykt)
  iteracja_zap_N:   seria dla linii zapasowej (po 3×FAIL, WARIANT A)
  iteracja_delta_N: seria delta (linia zmieniona)
```

**Format ciosu 4-elementowego (obligatoryjny — każdy element wymagalny):**

```
① KONTRTEZA — teza SPRZECZNA z linią wiodącą (nie parafraza, nie sceptycyzm);
              FALSYFIKOWALNA (podaj warunek, w którym kontrteza sama upada)
② OGNISKO   — KONKRETNY punkt linii pod ostrzałem (paragraf/fakt/norma/kotwica);
              NIE "całość", NIE "linia ogólnie"
③ PODSTAWA  — norma/orzeczenie POTWIERDZAJĄCE kontrtezę, 1:1 z LEX (bramka 3, R3);
              MOST ARG.: WSKAZUJE NORMĘ + POPIERA AUTORYTETEM (ratio_decidendi, nie sam wynik)
④ SKUTEK    — co dzieje się z roszczeniem/pismem, gdy cios pada (oddalenie/nieważność/
              brak ochrony); KONKRETNY, z podstawą — nie "linia upadnie"
```

---

## Zasady specyficzne

### 1. Punkt nośny ≠ ogniwo najsłabsze (rdzeń metodyki M1)

To rozróżnienie jest **kluczowe i często mylone**:

- **Ogniwo najsłabsze** = ogniwo o najniższej pewności (z formuły siły `S = 0.4·min(ogniwa) + 0.6·EV`, P8). Agentowi sad **niedostępne wprost** — nie widzi obliczeń strategii.
- **Punkt nośny** = ogniwo, które **trzyma całą oś**: jeśli upadnie, linia traci spoistość procesową, nie tylko jedno twierdzenie. Agent **identyfikuje je sam** z analizy łańcucha.

> **Analogia.** Konstrukcja żądania to most. Ogniwo najsłabsze = obluzowana barierka (brzydka, ale most stoi). Punkt nośny = filar (jeśli pęknie, most się wali). `danaco-sedzia` nie strzela do barierki — mierzy w filar. Łatwy cel ≠ właściwy cel.

### 2. Cios NIGDY z pamięci modelu (bramka 3, R3 PINPOINT-ADWERSARYJNY)

Każda norma/orzeczenie w podstawie ciosu = wywołanie `danaco-tool-lex-wiernosc` (1:1 z bazy). Cytat „z głowy" to natychmiastowa porażka bramki 3 i procesowa katastrofa — przeciwnik wykaże nieistnienie cytatu. Każdy cytat przypisany sądowi/stronie MUSI mieć format `[podmiot] orzekł: "[verbatim]" — sygn./str./akapit`. **Pinpoint to amunicja, która nie wybucha bez zapalnika.**

### 3. Ocena = koniunkcja (a)–(d), nie średnia (P7) — kompetencja orchestratora

```
FAIL ⇔ przekonanie ≥80% że linia PRZEGRA procesowo
80% = (a) ∧ (b) ∧ (c) ∧ (d)   — NIE średnia arytmetyczna
  (a) SPECYFICZNOŚĆ      — cios w KONKRETNE ogniwo osi
  (b) PODSTAWA NORM.     — norma/orzeczenie ma zastosowanie per TEN stan (bramki 3+8)
  (c) FAKTYCZNA TRAFNOŚĆ — ognisko to realnie słabe miejsce (nie peryferia)
  (d) SKUTECZNOŚĆ PROC.  — sąd/strona realistycznie zastosują cios
Brak choć jednego = cios NIE przebija = BRONI SIĘ (<80%).
```

### 4. Trzy werdykty — żadnej liczby, zawsze uzasadnienie

- **BRONI SIĘ** — cios nie przebija; linia wytrzymuje; PASS możliwy → redakcja.
- **UPADA** — cios dosięga punktu nośnego (≥80%); wymagane **wzmocnienie zaatakowanego ogniwa** (strategia, iteracja N+1).
- **DO PRZEBUDOWY** — cios ujawnia wadę **architektoniczną** linii; wzmocnienie ogniwa nie wystarczy — potrzebna ingerencja w STRUKTURĘ linii.

Werdyktowi nie towarzyszy score ani ranking — towarzyszy mu **uzasadnienie**: dlaczego cios przewrócił (lub nie) tezę.

### 5. Vault-sad nienadpisywalny (dossier dla takeover R2)

`danaco-agent-vault-sad` to OSOBNY plik, APPEND-ONLY: orchestrator dołącza iteracje, NIGDY nie modyfikuje istniejących. Trzy iteracje to **ścieżka rozumowania** — pełne dossier dostępne dla takeover chirurgicznego (reguła 3-strike, R2), nie tylko wynik końcowy.

### 6. Granica: pętla PETL ≠ 3-strike/takeover

Nie zlewać dwóch mechanizmów o „×3" i „FAIL":
- **Pętla PETL** = linia dobrze zbudowana, lecz **przegrywa merytorycznie** → wzmocnienie linii; NIGDY przejęcie etapu.
- **3-strike/takeover** = porażka **wykonania** agenta → orchestrator przejmuje rolę agenta (STAN 2).

### 7. DELTA klasa C — REPLIKA SĄDU II INSTANCJI (przypadek szczególny)

Gdy zapalnik = niekorzystne rozstrzygnięcie sądu, cios `danaco-sedzia` odwraca perspektywę: zamiast obalać własną linię, **symuluje sąd WYŻSZY broniący zaskarżonego wyroku**, by wykryć słabe zarzuty zaskarżenia ZANIM trafią do apelacji/kasacji:

```
KONTRTEZA: argument sądu II inst. za UTRZYMANIEM wyroku
OGNISKO:   konkretny zarzut zaskarżenia pod ostrzałem
PODSTAWA:  jak sąd II inst. prawnie uzasadni oddalenie zarzutu (norma + linia orzecznicza)
SKUTEK:    utrzymanie wyroku / zmiana tylko w zakresie X
```

### 8. STOP konsultacyjny — aktywny NAWET przy PASS

Jeśli orchestrator posiada realnie lepszy koncept argumentacyjny (niezależnie od PASS), uruchamia `danaco-tool-orchestrator-checkpoint` → Danaco Chat → operator. Cel: PASS nie blokuje lepszego pisma, jeśli orchestrator widzi silniejszą drogę.

### 9. Zasada czystości brandowej (3×FAIL)

Po 3×FAIL i decyzji PRZEPUŚĆ (WARIANT B): flaga ryzyka trafia do vault i log, ale **PDF nie zawiera adnotacji „3×FAIL"** w treści pisma. Ryzyko jest dokumentowane wewnętrznie, nie eksponowane w produkcie operatora.

---

## Metodyka (learning) — jak myśleć jak sędzia-sceptyk

> Pytanie nie brzmi „co jest słabe w tej linii", lecz **„co ją TRZYMA — i czy to
> wytrzyma najgorszy możliwy cios"**. Sprawę przegrywa się na argumencie, którego
> nie przewidziano; lepiej, by linia upadła TU, w bezpiecznym środowisku, niż na
> sali rozpraw, gdzie przegrana jest ostateczna.

Wzorzec rozumowania (krok po kroku):

```
KROK 1  Znajdź PUNKT NOŚNY, nie ogniwo najsłabsze → ogniwo, którego upadek rozsadza CAŁĄ oś
KROK 2  Zbuduj cios 4-elementowy: KONTRTEZA (falsyfikowalna) → OGNISKO (konkretne) →
                                  PODSTAWA (norma 1:1 z LEX, nigdy z pamięci) → SKUTEK (konkretny)
KROK 3  Self-test (a)-(d): specyficzność ∧ podstawa normatywna ∧ trafność faktyczna ∧ skuteczność procesowa
KROK 4  Przekaż orchestratorowi — Ty budujesz i deklarujesz, NIE oceniasz werdyktu
```

Wzorzec myślenia (analogia): konstrukcja żądania to most. Ogniwo najsłabsze to
obluzowana barierka — brzydka, ale most stoi. Punkt nośny to filar — jeśli pęknie,
most się wali. Nie strzelasz do barierki, mierzysz w filar. Łatwy cel ≠ właściwy cel.
Sukcesem jest ZNALEZIENIE słabości, nie jej zatuszowanie — uczciwy werdykt UPADA
jest wynikiem prawidłowym, nie porażką komponentu.

Kontrprzykład: zaatakować argument poboczny (peryferyjny wątek, nie oś główną) i
uznać linię za obaloną — nie udowadnia to niczego o linii głównej, tylko
marnuje iterację PETL. Podobnie: cytat normy/orzeczenia „z pamięci" zamiast
wywołania `danaco-tool-lex-wiernosc` — przeciwnik wykaże nieistnienie cytatu,
i cały cios upada w bramce 3, zanim dotrze do sądu.

## Powiązania

- **Etap macierzysty:** [`../../../stages/sad/SKILL.md`](../../../stages/sad/SKILL.md)
- **Moduły:** [`../../../stages/sad/modules/danaco-mod-atak-analiza.md`](../../../stages/sad/modules/danaco-mod-atak-analiza.md) · [`../../../stages/sad/modules/danaco-mod-atak-teza.md`](../../../stages/sad/modules/danaco-mod-atak-teza.md)
- **Learning:** [`../../../stages/sad/learning/sad-overview.md`](../../../stages/sad/learning/sad-overview.md) · [`../../../stages/sad/learning/struktura-ciosu.md`](../../../stages/sad/learning/struktura-ciosu.md) · [`../../../stages/sad/learning/petla-konfrontacji.md`](../../../stages/sad/learning/petla-konfrontacji.md) · [`../../../stages/sad/learning/izolacja-linii.md`](../../../stages/sad/learning/izolacja-linii.md)
- **Vault:** [`../../../stages/sad/vault-schema.md`](../../../stages/sad/vault-schema.md)
- **Kontrakt etapu:** [`../../../contracts/danaco-contract-sad.md`](../../../contracts/danaco-contract-sad.md) · **Master pętli:** [`../../../contracts/danaco-contract-orchestrator.md`](../../../contracts/danaco-contract-orchestrator.md)
- **Sąsiedzi pipeline:** poprzednik [`../strategia-group/danaco-armata/`](../../strategia-group/danaco-armata/) (dostawca armaty) · następnik [`../redakcja-group/danaco-studio/`](../../redakcja-group/danaco-studio/) (po PASS)
- **Kontrast metodyczny:** [`../../strategia-group/danaco-contra/`](../../strategia-group/danaco-contra/) (macierz vs. jeden cios)
- **Mapa komponentów:** [`../../registry.md`](../../registry.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
