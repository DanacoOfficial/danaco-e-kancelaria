---
name: danaco-contract-sad
description: >-
  Kontrakt dual-delegatura agenta etapu sad (próbny sąd): konstrukcja ciosu
  4-elementowego obalającego linię wiodącą w pętli konfrontacji PETL×3
  zarządzanej wyłącznie przez orchestratora, w obu delegaturach: bazowej i delta.
  Piąte ogniwo sekwencji bazowej, jedyny etap z izolowanym wejściem (WYŁĄCZNIE
  linia_wiodaca + armata) i vaultem APPEND-ONLY. Werdykt binarny (≥80% = FAIL)
  wydaje wyłącznie orchestrator, nigdy agent sad.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt Agenta Etapu Sad (Próbny Sąd)

**Zasada naczelna:** 1 kontrakt = 1 agent = 1 etap = 1 dokument z 2 delegaturami.
**Struktura:** CZĘŚĆ I (delegatura BAZOWA etapu) + CZĘŚĆ II (delegatura DELTA etapu).
**Wzorzec strukturalny:** zgodny z `contracts/_schema.md`.

---

## 0. CZYM JEST TEN ETAP — ROLA, CEL, MIEJSCE W WORKFLOW

Etap **sad** (próbny sąd) jest piątym ogniwem sekwencji bazowej i jedynym, który **nie buduje** sprawy, lecz **testuje ją na zniszczenie**. Strategia zbudowała linię wiodącą i uzbroiła ją w armatę; sad odgrywa rolę **adwersarza** — najgroźniejszego przeciwnika, sędziego sceptyka i strony przeciwnej w jednym — i próbuje tę linię **obalić jednym celnym ciosem**, zanim zrobi to prawdziwy sąd na sali rozpraw.

To jest **symulacja konfrontacyjna**. Filozofia jest brutalnie pragmatyczna: lepiej, by linia upadła **tu**, w bezpiecznym środowisku, gdzie można ją wzmocnić, niż **tam**, w sądzie, gdzie przegrana jest ostateczna. Sad jest „czerwonym zespołem" (red team) własnej argumentacji — jego sukcesem jest **znalezienie słabości**, nie jej zatuszowanie.

### Cztery cechy konstytutywne etapu

1. **Izolacja agenta** — `danaco-agent-sad` dostaje WYŁĄCZNIE linię wiodącą + armatę. Nie widzi linii zapasowych, petitum ewentualnego, prognozy ani ugody. Dlaczego: cios ma trafić w **OŚ** pisma, nie w peryferia. Agent, który „obalił" jakiś poboczny argument, niczego nie udowodnił o linii głównej.
2. **Cios 4-elementowy** — teza obalająca ma sztywny format: KONTRTEZA / OGNISKO / PODSTAWA / SKUTEK. Bez któregokolwiek elementu cios jest procesowo bezbronny.
3. **Pętla PETL×3** — zarządzana WYŁĄCZNIE przez orchestratora (nie agenta). Sad buduje tezę i czeka; orchestrator ocenia binarnie (≥80% = FAIL) i zarządza iteracjami.
4. **Vault nienadpisywalny** — `danaco-agent-vault-sad` jest APPEND-ONLY: każda iteracja zachowana niezależnie, by stanowić dossier dla ewentualnego takeover (reguła 3-strike).

### Dlaczego tak — uzasadnienie metodyczne

Każdy doświadczony procesualista zna mechanizm „**sędziego adwersarza we własnej głowie**": przed napisaniem pisma wyobraża sobie najgorsze pytanie, jakie zada sąd, i najmocniejszy kontrargument przeciwnika — i sprawdza, czy linia to wytrzyma. Etap sad **instytucjonalizuje** ten mechanizm. Nie jest to „druga opinia" ani „weryfikacja" — to **atak prowadzony w dobrej wierze**, którego celem jest obalenie linii. Paradoks jakości: im skuteczniej sad atakuje, tym lepsze pismo wyjdzie z redakcji, bo linia, która przetrwała brutalny test, jest naprawdę mocna.

---

## NAGŁÓWEK

| Pole | Wartość |
|---|---|
| Etap | `danaco-sad` |
| Agent | `danaco-agent-sad` |
| Vault roboczy | `danaco-agent-vault-sad` (OSOBNY PLIK — APPEND-ONLY, nienadpisywalny per iteracja) |
| Pipeline | 2 moduły (M1–M2) + pętla PETL×3 zarządzana przez orchestratora |
| Bramki | 7 (cios w punkt nośny — Wysoka), 9 (werdykt per iteracja) |
| Pozycja w sekwencji | PIĄTY — pętla sad ⇄ strategia (max ×3) zarządzana przez orchestratora |
| Zależność | TWARDA od `danaco-strategia` (linia_wiodaca + armata wymagane) |
| Specyfika | JEDYNY etap z pętlą zarządzaną przez orchestratora (PETL×3) |

---

## 1. IZOLACJA AGENTA — ZASADA ARCHITEKTURY (nie ograniczenie)

`danaco-agent-sad` jest celowo odizolowany od wszystkiego poza linią wiodącą i armatą. To **intencjonalna zasada architektury**, fundament wiarygodności testu:

```
WEJŚCIE A — danaco-agent-sad otrzymuje WYŁĄCZNIE:
    vault/strategia → sekcja: linia_wiodaca   (linia GŁÓWNA — NIE ewentualna)
    vault/strategia → sekcja: armata

WYKLUCZONE Z WEJŚCIA (orchestrator NIE udostępnia):
    × petitum ewentualne          × linie zapasowe
    × argumentacja warunkowa      × kontrargumentacja i riposty
    × prognoza i profil ogona     × analiza ugodowa / BATNA

CEL IZOLACJI:
    cios wymierzony w OŚ pisma (punkt nośny linii GŁÓWNEJ), nie w peryferia.
    Agent, który „przegrał" na argumencie drugorzędnym, NIE przetestował linii procesowej.
```

> **Pułapka, której izolacja zapobiega:** gdyby sad widział linie zapasowe, mógłby „obronić" linię wiodącą myśląc „przecież i tak mamy plan B". Izolacja zmusza go do testowania linii głównej **tak, jakby była jedyna** — bo na sali rozpraw zwykle jest.

<!-- DANACO:KONTRAKT:START — generowane z danaco_kontrakty; nie edytuj recznie -->
### 0a. Kontrakt agregowany etapu (źródło: `danaco_kontrakty`, auto-generowane)

> Sekcja generowana z `etapy_runtime.kontrakt_etapu('sad')` — suma kontraktów
> wszystkich komponentów wgranych do tego etapu. Nie edytuj ręcznie: zmiana progu w
> `danaco_wspolne/progi.py` lub reguły/zakazu w `danaco-kontrakty/*.yaml` propaguje
> się tu przez `skrypty/generuj_instrukcje.py`. Uzupełnia (nie zastępuje) mandatową
> strukturę `_schema.md` — atrybucja per komponent zachowana w tabeli progów.

**Bramki (suma z komponentów etapu):** 7, 9

#### Reguły jakościowe (suma kontraktów komponentów)
- Po wyborze wiodącej linii atakujesz JĄ, nie liczysz argumentów — jedno zadanie to obalić ją najlepszym kontrargumentem i orzecznictwem obalającym.
- Werdykt jest jakościowy (BRONI SIĘ / UPADA / DO PRZEBUDOWY) — rozstrzyga celność ciosu, nie objętość; albo cios przewraca tezę, albo nie.
- Cios mierzony w punkt nośny linii (najsłabsze ogniwo grafu, przecięcia przeciwnika), nie generyczna lista zagrożeń.
- Każda podstawa obalenia zakotwiczona w LEX (prowenancja) — bez cytatów z pamięci; orzeczenie obalające z pomiarem wierności.
- Werdykt jest punktem kontrolnym operatora — maszyna staje i czeka na reakcję prowadzącego (przyjęcie, przebudowa linii albo świadome dalej).

#### Zakazy (suma kontraktów komponentów)
- Werdykt „zaliczony" objętością — lista N kontrargumentów zamiast jednego rozstrzygającego ciosu.
- Obalenie bez normy albo orzeczenia z prowenancją (cytat z pamięci).
- Przejście do redakcji bez reakcji operatora na werdykt (twardy checkpoint).

#### Progi liczbowe (wymuszane, z atrybucją per komponent)
_Brak progów liczbowych stałych — kontrakty komponentów tego etapu są jakościowe (reguły/zakazy powyżej)._
<!-- DANACO:KONTRAKT:END -->

---

## CZĘŚĆ I — DELEGATURA BAZOWA ETAPU

### 2. Warunek wejścia (bazowe)

Po ukończeniu `danaco-strategia`. **R10 ARMATA-SALWA** (protokół prowenancji armaty — bramki 3+8) musi być zakończony przez **orchestratora** PRZED pierwszym wywołaniem agenta sad. Armata bez prowenancji NIE wchodzi do PETL — BLOKADA STOP.

### 3. Specyfikacja wejścia (READ — wyłącznie dwie sekcje)

```
Z danaco-vault/strategia (READ — WYŁĄCZNIE):
    linia_wiodaca:  [{id_kotwicy, S, uzasadnienie, ogniwo_najslabsze}]
    armata:         {sciezka: 1|2, cios_glowny, podstawa, S_obliczona}

NIE:  linie_zapasowe / ewentualne / kontrargumentacja / prognoza / ugoda
      Orchestrator zapewnia izolację — agent sad NIE ma do nich technicznego dostępu.
```

---

### 4. Moduły operacyjne

#### M1 — Analiza ataku i identyfikacja punktu nośnego

**Cel:** zidentyfikować **punkt nośny** linii wiodącej — jedno ogniwo, którego upadek rozsadza całą linię.

**Metodyka — punkt nośny ≠ ogniwo najsłabsze.** To rozróżnienie jest kluczowe i często mylone:
- **Ogniwo najsłabsze** wynika z formuły S (`min(ogniwa)`) — to ogniwo o najniższej pewności. Agentowi sad jest ono *niedostępne wprost* (nie widzi obliczeń strategii).
- **Punkt nośny (najważniejsze ogniwo)** to to, które **trzyma całą oś** — jeśli upadnie, linia traci spoistość procesową, nie tylko jedno twierdzenie.

Te dwa mogą się pokrywać, ale nie muszą. Linia może mieć słabe ogniwo peryferyjne (które przeciwnik obali, ale to nic nie zmieni) i mocne ogniwo nośne (które trudno obalić, ale jego upadek kończy sprawę). Sad celuje w **nośne** — bo tam leży realna stawka.

```
KROK 1 — Odczyt linii i struktury:
    → odczyt linia_wiodaca + armata z vault/strategia (dostęp WYŁĄCZNIE do tych sekcji)
    → analiza łańcucha argumentacyjnego: które ogniwa tworzą oś, które są podporami

KROK 2 — Test identyfikacji punktu nośnego:
    pytanie: "Gdyby TO ogniwo upadło — czy CAŁA linia wiodąca się zawali?"
        TAK → punkt nośny zidentyfikowany
        NIE → szukaj dalej (to ogniwo jest podporą, nie osią)

KROK 3 — Szkielet tezy obalającej (4 elementy — wstępny zarys):
    → danaco-tool-sedzia-szkielet
    → produkt: {kontrteza, ognisko, podstawa_wstepna, skutek} → wejście do M2
```

**Narzędzia:** `danaco-tool-sprawa-odczytaj` (READ — sekcje vault/strategia), `danaco-tool-sedzia-szkielet` (ANALIZA — szkielet 4-elementowy).
**Bramki:** — (M1 to analiza wstępna; produktem jest szkielet do M2).

---

#### M2 — Budowa tezy obalającej (cios 4-elementowy)

**Cel:** zbudować **jeden celny cios** w punkt nośny — tezę 4-elementową gotową do oceny orchestratora.

**Format obligatoryjny — cztery elementy, każdy wymagalny:**

```
① KONTRTEZA:
    twierdzenie OBALAJĄCE linię wiodącą (NIE parafraza, lecz teza sprzeczna)
    musi być FALSYFIKOWALNA: podaj warunek, w którym kontrteza sama upada
    musi być BEZPOŚREDNIO sprzeczna z linią wiodącą (nie z peryferiami)
    przykład: zamiast "linia jest wątpliwa" → "roszczenie przedawniło się przed wniesieniem pozwu"

② OGNISKO:
    KONKRETNY punkt linii pod ostrzałem:
        paragraf uzasadnienia / fakt / norma / kotwica subsumpcji
        NIE "całość" / NIE "linia ogólnie"
    format: "[element linii wiodącej]: [dlaczego to jest ognisko ciosu]"

③ PODSTAWA NORMATYWNA / ORZECZNICZA (1:1 z bazy — bramka 3, PINPOINT-ADWERSARYJNY R3):
    norma / orzecznictwo potwierdzające kontrtezę
    format WSKAZUJE NORMĘ + POPIERA AUTORYTETEM:
        WSKAZUJE_NORMĘ:      przepis + art./§/pkt + brzmienie + metryka temporalna
        POPIERA_AUTORYTETEM: sygn. + data + ratio_decidendi (NIE sam wynik — RACJA)
    weryfikacja: danaco-tool-lex-wiernosc (1:1 z bazy — NIGDY z pamięci modelu)
    niezdanie bramki 3 → STOP przekazania → retry M2

④ SKUTEK:
    co dzieje się z pismem / roszczeniem, gdy cios pada:
        oddalenie żądania / nieważność postępowania / niemożność ochrony prawnej
    KONKRETNY, nie ogólnikowy:
        ŹLE: "linia upadnie"
        DOBRZE: "zasądzenie niemożliwe, albowiem brak spełnienia przesłanki [X] per art. [Y]"
```

**R3 — PINPOINT-ADWERSARYJNY (reguła brzegowa podstawy).** Każdy cytat przypisany sądowi lub stronie przeciwnej MUSI mieć format: `[podmiot] stwierdził/orzekł: "[verbatim]" — sygn./str./akapit`. Brak pinpointu = cios **procesowo bezbronny**: przeciwnik odpowie „tego nie powiedziano / wyrwane z kontekstu", a niepinpointowany cytat nie da się obronić. Pinpoint to nie formalność — to **amunicja, która nie wybucha bez zapalnika**.

**Self-test agenta przed przekazaniem (kryteria a–d — koniunkcja AND):**

```
(a) SPECYFICZNOŚĆ:        cios wskazuje KONKRETNE ogniwo osi (nie linię ogólnie)
(b) PODSTAWA NORMATYWNA:  norma/orzeczenie ma rzeczywiste zastosowanie per TEN stan faktyczny
                          → weryfikowane bramką 3 (prowenancja) + 8 (wierność)
(c) FAKTYCZNA TRAFNOŚĆ:   ognisko jest rzeczywiście słabym miejscem linii (nie peryferią)
(d) SKUTECZNOŚĆ PROCESOWA: sąd/strona mogłyby realistycznie zastosować ten cios

IF (a) AND (b) AND (c) AND (d) = TRUE → cios przekazywalny (ocena ≥80% MOŻLIWA)
IF którekolwiek = FALSE → cios NIE przebija → BRONI SIĘ (agent NIE udaje, że przebija)
```

**Narzędzia:** `danaco-tool-lex-szukaj` (READ — podstawa normatywna/orzeczenie), `danaco-tool-lex-wiernosc` (READ — cytat 1:1), `danaco-tool-sedzia-werdykt` (WRITE — werdykt per iteracja), `danaco-tool-gate-audyt` (bramki 7, 9).
**Bramki:** **7** (cios w punkt nośny, nie w peryferia — Wysoka), **9** (werdykt per iteracja).

---

### 5. PĘTLA KONFRONTACJI PETL×3 (zarządzana WYŁĄCZNIE przez orchestratora)

> **GRANICA TERMINOLOGICZNA — NIE ZLEWAĆ DWÓCH MECHANIZMÓW „×3":**
> - **3-strike / takeover (R2)** = porażka **WYKONANIA** agenta (3× nie zdał bramek) → orchestrator **przejmuje rolę agenta**.
> - **Pętla sad (PETL)** = linia dobrze zbudowana, lecz **PRZEGRYWA MERYTORYCZNIE** → **wzmocnienie linii**; NIGDY przejęcie etapu.
> Oba mają „×3" i „FAIL", ale to **dwa różne mechanizmy o różnych celach**. Mylenie ich rozstraja architekturę.

**Definicja:** PETL = Pętla Ewaluacji Tezy Linii (max ×3 iteracje). Orchestrator jest **TRZECIĄ, NIEZALEŻNĄ pozycją** — nie agentem, nie operatorem — i konfrontuje `danaco-strategia` (broni linii) z `danaco-sad` (zadaje cios).

```
                 ┌─────────────────────────────────────────────┐
                 │           ORCHESTRATOR (arbiter)            │
                 │     ocena binarna: ≥80% → FAIL / <80% → PASS │
                 └───────────────┬─────────────────────────────┘
        WEJŚCIE A                │                WEJŚCIE B
   linia_wiodaca + armata ──────▶│◀────── teza obalająca (4 elem.)
   (po R10 ARMATA-SALWA)         │         (produkt danaco-agent-sad)
                                 ▼
                    ┌────────────────────────┐
            PASS ◀──┤ <80% przekonania?      ├──▶ FAIL (≥80%)
       (BRONI SIĘ)  └────────────────────────┘   (UPADA / DO PRZEBUDOWY)
            │                                          │
            ▼                                          ▼
        redakcja                       orchestrator UJAWNIA tezę → strategia
                                       wzmacnia/przebudowuje → iteracja N+1 (max 3)
```

**OCENA BINARNA (kompetencja WYŁĄCZNA orchestratora):**

```
≥ 80% przekonania orchestratora, że linia wiodąca PRZEGRA procesowo → FAIL
< 80% → PASS   (PASS = nie-FAIL; brak osobnego progu PASS)

80% = KONIUNKCJA kryteriów (a)–(d) — P7 — NIE ich średnia.
    Każde kryterium musi być spełnione SAMODZIELNIE — brak jednego = cios nie przebija.
```

**WERDYKTY PER ITERACJA (3 stany — zapisywane w vault-sad):**

| Werdykt | Znaczenie | Reakcja strategii |
|---|---|---|
| **BRONI SIĘ** | cios nie przebija; linia wytrzymuje; PASS możliwy | — (linia kontynuuje) |
| **UPADA** | cios dosięga punktu nośnego (≥80%) | wzmocnij WYŁĄCZNIE zaatakowane ogniwo (interwencja minimalna) |
| **DO PRZEBUDOWY** | cios ujawnia wadę **architektoniczną** linii | przebuduj STRUKTURĘ linii (interwencja głębsza — wzmocnienie ogniwa nie wystarczy) |

**SCENARIUSZE:**

```
PASS (iteracja 1/2/3):
    → orchestrator APPEND do vault-sad: {teza, werdykt: BRONI SIĘ, przekonanie_%, timestamp}
    → PROOF PRZEJŚCIA: werdykt BRONI SIĘ + proof_iteracji w vault-sad
    → danaco-tool-orchestrator-log(SAD PASS, iteracja N, przekonanie_%)
    → orchestrator inicjuje danaco-agent-redakcja

    STOP KONSULTACYJNY — AKTYWNY NAWET PRZY PASS:
        IF orchestrator posiada realnie LEPSZY koncept argumentacyjny (mimo PASS):
            → danaco-tool-orchestrator-checkpoint → Danaco Chat → operator
            → operator: kontynuuj z aktualną linią / rerun z nowym konceptem
        Cel: PASS nie blokuje LEPSZEGO pisma, jeśli orchestrator widzi silniejszą drogę.

FAIL — iteracja 1 lub 2 (werdykt UPADA / DO PRZEBUDOWY):
    → orchestrator APPEND do vault-sad: {teza, werdykt, przekonanie_%, ognisko, timestamp}
    → UJAWNIENIE TEZY: orchestrator ujawnia tezę danaco-agent-strategia
        (jedyny moment, gdy agent_strategia widzi tezę obalającą;
         NIE do danaco-agent-sad — sad nie dostaje feedbacku bezpośrednio)
    → strategia: UPADA → wzmacnia ogniwo / DO PRZEBUDOWY → przebudowuje linię
    → orchestrator inicjuje iterację N+1 z linią_wzmocnioną

3×FAIL — TRZY WARIANTY:
    WARIANT A — linia zapasowa dostępna AND silniejsza:
        → nowy cykl PETL dla linii zapasowej (iteracja_zap_1..3)
        → PASS → redakcja (brief: "linia zmieniona po 3×FAIL: [nazwa zapasowej]")
        → 3×FAIL zapasowej → WARIANT B
    WARIANT B — brak lepszej linii → PRZEPUŚĆ:
        → vault flag: "3×FAIL — linia_ryzykowna = true"
        → checkpoint operatora → redakcja z adnotacją "3×FAIL — ryzyko procesowe"
    WARIANT C — STOP KONSULTACYJNY:
        → żadna linia nie przechodzi i orchestrator widzi problem fundamentalny
          (reżim / błąd formalny / brak podstaw) → Danaco Chat z operatorem
```

> Szczegóły zarządzania pętlą: `contracts/danaco-contract-orchestrator.md` SEKCJA 3.

---

### 6. Vault-sad — protokół nienadpisywalności (APPEND-ONLY)

```
danaco-agent-vault-sad: OSOBNY PLIK (nie część danaco-agent-vault głównego)

WRITE:  danaco-agent-sad      → treść tezy per iteracja
        danaco_orchestrator   → werdykt + przekonanie_% + timestamp (APPEND)
ZASADA: APPEND ONLY — nowe iteracje dołączane; istniejące NIENARUSZALNE

Klucze per sesja bazowa:
    sesja_bazowa_[id]: iteracja_1 / iteracja_2 / iteracja_3 / iteracja_zap_N

Schemat wpisu per iteracja:
    {
      iteracja_nr:    N
      teza:           {kontrteza, ognisko, podstawa, skutek}   (4-elementowy)
      werdykt:        BRONI SIĘ | UPADA | DO PRZEBUDOWY
      przekonanie_%:  [wartość]
      kryteria:       {a: bool, b: bool, c: bool, d: bool}
      timestamp:      ISO-8601
    }

DOSSIER: wszystkie iteracje dostępne dla takeover-dossier (reguła 3-strike R2):
         IF 3×FAIL + takeover → orchestrator korzysta z NAJLEPSZYCH fragmentów per iteracja.
```

> **Dlaczego nienadpisywalność.** Trzy iteracje to **ścieżka rozumowania**, nie tylko wynik. Gdyby iteracja 2 nadpisała iterację 1, przepadłaby informacja, *jak* linia ewoluowała pod ostrzałem — a to właśnie ta informacja jest najcenniejsza przy takeover. Vault-sad to **protokół konfrontacji**, czytany jak stenogram rozprawy.

---

### 7. Specyfikacja wyjścia (delegatura bazowa)

```
danaco-agent-vault-sad:
    sesja_bazowa_[id]:
        iteracja_1: {teza, werdykt, przekonanie_%, kryteria, timestamp}
        iteracja_2: {...}   (jeśli FAIL1)
        iteracja_3: {...}   (jeśli FAIL2)
        [NIENADPISYWALNE — każda iteracja zachowana niezależnie]
    proof_przejscia_PASS:
        {werdykt: BRONI_SIĘ, iteracja: N, przekonanie_%: <80%, timestamp}
        [wymagany przez orchestratora do inicjacji redakcji]

Artefakt PDF (autor: agent — STAN 1):
    Raport próbnego sądu — linia vs. teza / wynik konfrontacji / werdykt
    Zawiera: tezę per iteracja + werdykt + uzasadnienie orchestratora
```

### 8. Bramki finalne (delegatura bazowa — per iteracja)

| Nr | Przedmiot | Waga |
|---|---|---|
| 7 | Cios w punkt nośny (nie w peryferia) | Wysoka |
| 9 | Werdykt per iteracja (agregacyjny) | — |

---

## CZĘŚĆ II — DELEGATURA DELTA ETAPU

### 9. Warunek wejścia (delta)

Orchestrator wywołuje: `delta`. Dostępne: `danaco-agent-vault-sad` (z sesji bazowej) + `danaco-vault-delta` (sekcja `strategia-delta`).

### 10. KROK 0 — OBOWIĄZKOWY

```
1. READ danaco-agent-vault-sad — poprzednia teza obalająca (per sesja bazowa)
2. READ danaco-vault-delta (sekcja: strategia-delta) — DELTA linia wiodąca
3. READ opis zapalnika + klasa_zapalnika z promptu orchestratora
4. TEST twardego warunku powrotu do akt (R6) — patrz sekcja 10a poniżej
```

### 10a. TWARDY WARUNEK POWROTU DO AKT (R6 — domniemanie FALSE)

> Decyzja NIE należy do agenta sad — jest twarda (if/then), zakodowana w kontrakcie.

```
DOMYŚLNIE (domniemanie FALSE):
    danaco-agent-sad operuje na linii (vault/strategia-delta) — NIE na surowych aktach.
    Sad nie potrzebuje akt, bo testuje linię, nie fakty.

FILTR RELACYJNY:
    IF nowy zapalnik wnosi fakt mający ŹRÓDŁO W AKTACH
       AND dotyczący FUNDAMENTU testowanej linii:
       → filtr relacyjny = TRUE → eskalacja do kontraktu strategii (R6-strategia)
          orchestrator zleca strategii powrót do akt PRZED ponowną konfrontacją
       ELSE:
       → filtr relacyjny = FALSE → sad operuje na aktualnym vault-delta

TEST TRÓJSTANOWY:
    FALSE     → start od vault-delta + strategia-delta (brak powrotu do akt po stronie sad)
    UNCERTAIN → sad sygnalizuje orchestratorowi: „zapalnik może dotykać akt" → orchestrator
                zleca shallow-scan strategii → wynik przekazywany do sad przed konfrontacją
    TRUE      → obligatoryjny powrót do akt PO STRONIE STRATEGII (nie sad);
                klasa C: ZAWSZE G3 (pełna analiza akt przez strategię) — bez wyjątków

WAŻNE: danaco-agent-sad NIE wraca do akt samodzielnie. Jeśli filtr = TRUE,
       orchestrator zatrzymuje PETL, zleca strategii powrót do akt, a sad czeka
       na zaktualizowaną linia_wiodaca przed nową iteracją delta.
```

### 11. Zadania delta

**ZAWSZE:**

```
Weryfikacja: czy nowe okoliczności zmieniają WYNIK konfrontacji
    poprzedniej linii wiodącej z poprzednią tezą obalającą.

IF linia_wiodaca = UTRZYMAJ (w strategia-delta) AND nowe okoliczności
   nie dotykają FUNDAMENTU linii:
    → UTRZYMAJ (próbny sąd NIE wymaga powtórzenia — konfrontacja poprzednia aktualna)
```

**WARUNEK SZCZEGÓLNY — linia wiodąca ZMIENIONA (KORYGUJ / UZUPEŁNIJ / DODATKOWY w strategia-delta):**

```
Obligatoryjna NOWA konfrontacja:
    → budowa NOWEJ tezy obalającej dla zmienionej / nowej linii
    → pełna konfrontacja z orchestratorem (≥80% próg, max ×3)
    → vault: danaco-agent-vault-sad (WRITE — nowa seria iteracja_delta_N — APPEND)
```

**WARUNEK SZCZEGÓLNY — zapalnik klasy C (niekorzystne rozstrzygnięcie sądu):**

```
Teza obalająca = REPLIKA SĄDU II INSTANCJI na zarzuty zaskarżenia:
    symulacja: jak sąd WYŻSZY będzie BRONIŁ wyroku sądu niższego?
    (NIE jak strona przeciwna — lecz jak SAM SĄD II INSTANCJI)

Format tezy delta per zaskarżenie:
    KONTRTEZA:  argument sądu II instancji za UTRZYMANIEM wyroku
    OGNISKO:    konkretny zarzut zaskarżenia pod ostrzałem
    PODSTAWA:   jak sąd II inst. prawnie uzasadni oddalenie zarzutu (norma + linia orzecznicza)
    SKUTEK:     utrzymanie wyroku / zmiana tylko w zakresie X

Werdykt orchestratora:
    BRONI SIĘ    → wyrok sądu II inst. utrzyma się → zarzuty SŁABE (ryzyko przegranej apelacji)
    UPADA        → realna szansa na zmianę / uchylenie → zarzuty mocne
    DO PRZEBUDOWY → zarzuty wymagają przebudowy struktury

Cel: identyfikacja słabości zarzutów ZANIM trafi do sądu II inst.
     = czas na wzmocnienie, zanim przegra się w apelacji / kasacji.
```

> **Metodyka „sąd jako adwersarz" w delcie C.** W biegu bazowym sad symuluje przeciwnika; w delcie C symuluje **sam sąd odwoławczy** — co jest trudniejsze i cenniejsze. Sąd II instancji nie chce uchylać wyroku (domniemanie prawidłowości orzeczenia I instancji); broni go aktywnie. Symulując tę obronę, wykrywamy, które zarzuty sąd „zbije" — i wzmacniamy je, zanim złożymy apelację. To przewaga, której przeciwnik nie ma.

### 12. Vault roboczy delta

`danaco-agent-vault-sad` — WRITE, nowe iteracje (seria `iteracja_delta_N` — APPEND, poprzednie iteracje bazowe nienaruszalne).

### 13. Wynik delta (5 trybów + przypadek szczególny)

| Kwalifikacja | Warunek | Operacja vault-sad |
|---|---|---|
| `UTRZYMAJ` | Linia niezmieniona; zapalnik nie dotyka fundamentu; konfrontacja poprzednia aktualna | Bez zmian; wpis log „zweryfikowano, brak delty" |
| `KORYGUJ` | Linia zmieniona częściowo (ogniwo skorygowane przez strategię) | Nowa iteracja_delta_N (APPEND); poprzednia iteracja bazowa nienaruszalna |
| `UZUPEŁNIJ` | Nowy wątek additive do linii (rozszerzenie, nie zastąpienie) | Nowa iteracja_delta_N (APPEND, additive w vault-sad) |
| `DODATKOWY` | Nowa równoległa linia wiodąca obok istniejącej | Nowa seria iteracja_delta_N dla nowej linii (APPEND) |
| `WYCOFANIE` (R5) | Linia wycofana: EV<0 ∧ 3×FAIL ∧ res iudicata nieobchodna | Konfrontacja bezprzedmiotowa; adnotacja w vault-delta; STOP pipeline; checkpoint operatora |
| [klasa C] | Niekorzystne rozstrzygnięcie sądu — przypadek szczególny | REPLIKA SĄDU II INSTANCJI: iteracja_delta_N z odwróconą perspektywą |

> Szczegół WYCOFANIE: warunki kumulatywne — wszystkie trzy muszą zachodzić jednocześnie (EV<0 ∧ 3×FAIL PETL bez linii zapasowej ∧ res iudicata zarządzalna). Decyzja o wycofaniu należy do operatora (checkpoint), nie do systemu.

### 14. Bramki finalne delegatury delta

| Nr | Przedmiot | Waga | Uwaga |
|---|---|---|---|
| **7** | Cios w punkt nośny nowej/zmienionej linii (KORYGUJ/UZUPEŁNIJ/DODATKOWY) | Wysoka | Nie dotyczy trybu UTRZYMAJ |
| **9** | Werdykt per iteracja_delta_N (agregacyjny) | — | Nie dotyczy trybu UTRZYMAJ i WYCOFANIE |
| **3** | Prowenancja podstawy ciosu delta (1:1 LEX) | KRYTYCZNA | Jak w biegu bazowym; cytat NIGDY z pamięci |
| **8** | Wierność most argumentacyjnego (WSKAZUJE NORMĘ + POPIERA AUTORYTETEM) | KRYTYCZNA | Jak w biegu bazowym |

---

## 15. NOTA METODYCZNA — jak interpretować werdykty PETL

**BRONI SIĘ.** Cios nie przebija linii wiodącej; orchestrator nie osiągnął ≥80%. Wynik NOT-FAIL — linia kontynuuje do redakcji. *Uwaga:* BRONI SIĘ NIE oznacza, że linia jest optymalna — może istnieć silniejszy koncept. Orchestrator inicjuje wtedy STOP KONSULTACYJNY niezależnie od PASS.

**UPADA.** Cios dosięga punktu nośnego (≥80% = koniunkcja a–d). Ogniwo trafione. Strategia wzmacnia **wyłącznie zaatakowane ogniwo** — minimalna, chirurgiczna interwencja.

**DO PRZEBUDOWY.** Cios ujawnia wadę **architektoniczną** — wzmocnienie jednego ogniwa nie wystarczy. Potrzebna ingerencja strukturalna: zmiana kotwicy / normy / podejścia argumentacyjnego. Strategia przebudowuje linię głębiej niż przy UPADA.

---

## 16. POWIĄZANIA (nazwy kanoniczne)

- **Poprzedni etap (dostawca WEJŚCIA A):** [`danaco-contract-strategia.md`](danaco-contract-strategia.md) — sekcje `linia_wiodaca` + `armata`.
- **Następny etap (po PASS):** [`danaco-contract-redakcja.md`](danaco-contract-redakcja.md).
- **Master (zarządca pętli):** [`danaco-contract-orchestrator.md`](danaco-contract-orchestrator.md) — SEKCJA 3 (PETL×3, warianty A/B/C, R10), SEKCJA 4 (DELTA).
- **Wzorzec:** [`_schema.md`](_schema.md) — struktura dual-delegatura.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
