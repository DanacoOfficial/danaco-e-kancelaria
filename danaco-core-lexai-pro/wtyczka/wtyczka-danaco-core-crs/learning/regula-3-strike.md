---
name: regula-3-strike
description: >-
  Dokument edukacyjny cross-etapowy wyjaśniający regułę 3-strike: po trzech
  FAIL tej samej bramki w tym samym etapie orchestrator przestaje czekać i
  wykonuje takeover chirurgiczny — uzupełnia wyłącznie feralny element, nie
  przepisując całego dorobku agenta. Opisuje granularność licznika wg pary
  (etap, bramka), wyjątek bramki BLOKUJĄCEJ bez retry, obowiązek dossier trzech
  prób, wynik STAN 2 z flagą UX oraz eskalację do STAN 3. Odróżnia 3-strike od
  pętli PETL sądu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning cross-etapowy — Reguła 3-strike i takeover chirurgiczny (R2)

> Dokument metodyczny dla **orchestratora i wszystkich agentów**. Uczy jednego
> z najsubtelniejszych mechanizmów systemu: co się dzieje, gdy agent **trzykrotnie**
> nie potrafi przejść bramki. Wyjaśnia próg „3 failures", obowiązek zachowania
> **dossier wszystkich trzech prób** (nie tylko ostatniej), naturę **takeover
> chirurgicznego** (STAN 2, flaga UX) i — co najważniejsze — **żelazną granicę**
> wobec pętli konfrontacji PETL×3, z którą reguła 3-strike bywa mylona.

---

## 1. Po co istnieje reguła 3-strike — odporność bez nieskończonej pętli

Agent może nie przejść bramki z wielu powodów: nie pobrał cytatu z bazy, źle obliczył
termin, pominął dowód, nie domknął spójności grafu. Pierwsza nieudana próba to nie
katastrofa — to sygnał „popraw i spróbuj jeszcze raz". Ale system nie może próbować
**w nieskończoność** — to byłaby pętla bez wyjścia, blokująca eksport na zawsze.

Reguła 3-strike wyznacza **twardy próg**: po **trzech** FAIL na tej samej bramce
orchestrator przestaje czekać na agenta i **przejmuje** wykonanie — chirurgicznie.

```
   próba 1: FAIL  →  retry (agent poprawia)
   próba 2: FAIL  →  retry (agent poprawia)
   próba 3: FAIL  →  STOP retry → TAKEOVER (orchestrator, R2) → STAN 2
```

> **Teza:** Trzy próby to kompromis między **daniem szansy naprawy** (błędy bywają
> naprawialne wysiłkiem) a **niedopuszczeniem do zawieszenia pipeline**. Po trzech
> nieudanych próbach prawdopodobieństwo, że czwarta nagle się powiedzie bez zmiany
> podejścia, jest na tyle niskie, że taniej i pewniej jest przejąć chirurgicznie.

---

## 2. Próg: 3 failures per (etap, bramka) — granularność

### 2.1 Co dokładnie liczy „strike"

Strike to **FAIL tej samej bramki w obrębie tego samego etapu**. Licznik jest
prowadzony **per bramka per etap** — nie globalnie. Oznacza to:

```
agent ratio, bramka 3 (prowenancja):  FAIL · FAIL · FAIL  → takeover bramki 3 w ratio
agent ratio, bramka 8 (wierność):     FAIL                → wciąż retry (osobny licznik)

agent akta,  bramka 2 (pokrycie):     FAIL · FAIL · FAIL  → takeover bramki 2 w akta
```

> **Reguła granularności.** Licznik 3-strike jest **lokalny dla pary (etap, bramka)**.
> Trzy różne bramki failujące po jednym razie to NIE 3-strike — to trzy niezależne
> retry. Takeover uruchamia się dopiero, gdy **jedna konkretna bramka** failuje
> trzykrotnie. To zapobiega przedwczesnemu przejęciu przy rozproszonych, pojedynczych
> usterkach, które agent normalnie naprawia.

### 2.2 Zachowanie per waga bramki

Próg „×3" obowiązuje dla bramek z mechanizmem retry. Wagi bramek różnią się reakcją
na FAIL (pełna tabela — [`system-bramek-0-9.md`](system-bramek-0-9.md)):

| Waga bramki | Reakcja na FAIL | Czy 3-strike → takeover |
|---|---|---|
| **KRYTYCZNA** | retry ×3 → takeover → eksport STAN 2 | TAK |
| **Wysoka** | retry ×3 → takeover STAN 2 | TAK |
| **BLOKUJĄCA** (bramka 3 prowenancja) | **brak retry** — vault/index/log bez PDF | NIE — patrz §2.3 |
| **— (synteza, bramka 9)** | werdykt zbiorczy, brak FAIL | nie dotyczy |

### 2.3 Wyjątek BLOKUJĄCA — bramka 3 nie ma retry

Bramka 3 (prowenancja LEX) jest **BLOKUJĄCA**: nie ma retry, bo to nie kwestia
wysiłku, lecz **istnienia źródła**. Albo cytat pochodzi z rzeczywistego wywołania
bazy LEX 1:1, albo nie — trzykrotne próbowanie nie sprawi, że nieistniejące źródło
zacznie istnieć. Jednak **takeover chirurgiczny pozostaje możliwy**: orchestrator może
uzupełnić prowenancję jednego cytatu przez własne wywołanie bazy (to robi go autorem
tego fragmentu → STAN 2). Granica: jeśli źródło **naprawdę nie istnieje**, nie ma
takeover — jest blokada PDF (FAIL terminalny → STAN 3 dla tego artefaktu).

---

## 3. Takeover CHIRURGICZNY (R2) — minimalna ingerencja

```
DEFINICJA TAKEOVER CHIRURGICZNEGO (R2):
    Orchestrator NIE przepisuje całego wyniku agenta od zera.
    Orchestrator uzupełnia/koryguje WYŁĄCZNIE element, który nie przeszedł bramki.
    Reszta dorobku agenta pozostaje NIENARUSZONA.

    Przykład: agent ratio 3× nie przeszedł bramki 3 (prowenancja) na JEDNYM cytacie.
    → takeover: orchestrator uzupełnia prowenancję TEGO JEDNEGO cytatu
      (rzeczywiste wywołanie bazy LEX 1:1), NIE przepisuje całej analizy prawnej.

WYNIK TAKEOVER:
    → STAN 2 (orchestrator-za-agenta) — flaga UX widoczna dla operatora
    → adnotacja: "wykonał: danaco_orchestrator / stan: STAN 2"
    → danaco-tool-orchestrator-takeover loguje przejęcie z DOSSIER 3 prób
```

### 3.1 Dlaczego chirurgiczny, a nie całościowy

Gdyby orchestrator po 3×FAIL przepisywał cały etap, **marnowałby cały poprawny dorobek
agenta** i wprowadzał ryzyko nowych błędów w częściach, które działały. Chirurgia =
**dotykamy tylko chorego miejsca**. Z 40 cytatów jeden bez prowenancji → uzupełniamy
ten jeden; pozostałe 39 i cała analiza zostają. To zasada proporcjonalności
interwencji: minimalna ingerencja konieczna do usunięcia wady.

> **Kontrprzykład (czego NIE robić).** „Agent zawiódł na bramce 3, więc napiszę całą
> analizę prawną od nowa." BŁĄD — to całościowe przejęcie, nie chirurgiczne. Niszczy
> poprawny dorobek, mnoży ryzyko i fałszuje autorstwo całości. R2 nakazuje dotknąć
> **wyłącznie** feralnego ogniwa.

---

## 4. Dossier wszystkich trzech prób (nie tylko ostatniej)

Takeover **nie patrzy tylko na trzecią, ostatnią próbę**. `danaco-tool-orchestrator-takeover`
otrzymuje **dossier wszystkich trzech iteracji**:

```
DOSSIER TAKEOVER (R2) — zawartość:
    próba 1: {co agent wykonał, która bramka FAIL, przyczyna, timestamp}
    próba 2: {jak agent zmodyfikował podejście, która bramka FAIL, przyczyna, ts}
    próba 3: {ostatnia wersja, bramka FAIL, przyczyna, ts}
    → pełna trajektoria porażki dostępna dla orchestratora przy przejęciu
```

### 4.1 Dlaczego cała historia, a nie tylko ostatnia próba

Trajektoria porażki niesie informację, której nie ma w pojedynczym zrzucie: **czego
agent już próbował i co NIE zadziałało**. Gdyby orchestrator widział tylko ostatnią
próbę, mógłby powtórzyć błędne podejście z próby pierwszej. Dossier pozwala mu od razu
wykluczyć ślepe uliczki i sięgnąć po rozwiązanie, którego agent nie spróbował. To
odwzorowanie zasady: senior przejmujący sprawę od juniora **czyta cały wątek**, nie
tylko ostatni e-mail.

---

## 5. Wynik = STAN 2 (orchestrator-za-agenta, flaga UX)

Takeover zawsze produkuje **STAN 2** — jeden z trzech stanów wyjścia systemu:

| Stan | Autor | Charakter | Flaga UX |
|---|---|---|---|
| **STAN 1** | agent | wynik organiczny, pełny PDF | — |
| **STAN 2** | **orchestrator** (takeover R2) | pełny PDF, ale przejęty chirurgicznie | **TAK** — widoczna dla operatora |
| **STAN 3** | — | error terminalny, brak PDF | — |

> **Po co flaga UX przy STAN 2.** Operator musi **wiedzieć**, że dany fragment pisma
> powstał w trybie przejęcia, a nie organicznej pracy agenta. To kwestia transparentności
> i odpowiedzialności: pismo jest pełnowartościowe (przeszło bramki), ale jego geneza
> jest jawnie oznaczona. Ukrywanie takeover byłoby zatajeniem istotnej okoliczności
> o procesie powstania artefaktu.

Adnotacja artefaktu: `wykonał: danaco_orchestrator / stan: STAN 2`. Pełna tabela
stanów wyjścia i ich artefaktów — w `stany-wyjscia.md`.

---

## 6. GRANICA KRYTYCZNA — 3-strike (R2) ≠ pętla PETL×3 (sad)

To **najczęstsze pomieszanie pojęć w całym systemie**. Oba mechanizmy mają „×3"
i „FAIL" — ale to **dwa zupełnie różne narzędzia o różnych celach**.

```
3-strike / takeover (R2)          ≠          pętla konfrontacji PETL (sad)

= porażka WYKONANIA agenta                   = linia DOBRZE ZBUDOWANA,
  (nie umiał wykonać czynności)                lecz PRZEGRYWA MERYTORYCZNIE
  np. nie pobrał cytatu z bazy                 np. silny kontratak obala kotwicę

Dotyczy: KAŻDEGO etapu                       Dotyczy: WYŁĄCZNIE pary strategia ⇄ sad

Reakcja: orchestrator PRZEJMUJE              Reakcja: orchestrator KONFRONTUJE,
         rolę agenta (chirurgicznie)                  NIGDY nie przejmuje etapu

Cel: dokończyć etap mimo porażki             Cel: WZMOCNIĆ argumentację
Wynik: STAN 2                                Wynik: wzmocniona linia / PRZEPUŚĆ / STOP
```

### 6.1 Test rozróżniający (zadaj to pytanie)

> **„Czy problem leży w tym, że agent NIE UMIAŁ WYKONAĆ, czy w tym, że linia jest
> SŁABA MERYTORYCZNIE?"**
>
> - Nie umiał wykonać (brak cytatu, zły termin, luka dowodowa) → **3-strike → takeover (R2)**.
> - Dobrze zbudowana linia, ale przegrywa z ciosem → **pętla PETL → wzmocnienie**.

### 6.2 Dlaczego orchestrator NIGDY nie przejmuje w pętli PETL

W pętli PETL orchestrator jest **trzecią, niezależną pozycją** (sędzia antycypowany)
między strategią (broni linii) a sad (zadaje cios). Gdyby przejął którąkolwiek z tych
ról, utraciłby bezstronność oceny i wpadłby w ten sam bias autorstwa, który pętla ma
eliminować. W 3-strike przejęcie jest dopuszczalne, bo dotyczy **wykonania** (mechaniki),
nie **oceny merytorycznej**. To różnica między „dokończyć za kogoś robotę" a „rozsądzić
spór" — orchestrator robi pierwsze, nigdy nie miesza go z drugim. Pełny opis pętli PETL —
[`stages/sad/learning/petla-konfrontacji.md`](../stages/sad/learning/petla-konfrontacji.md).

---

## 7. Schemat przepływu 3-strike (per bramka per etap)

```
   AGENT wykonuje moduł
        │
        ▼
   danaco-tool-gate-audyt (bramka B)
        │
   ┌────┴────┐
  PASS     FAIL ───► strike++ (licznik B w etapie E)
   │         │
   │    ┌────┴─────────────────┐
   │  strike < 3            strike = 3
   │    │                      │
   │  retry (agent             ▼
   │  poprawia B)         TAKEOVER R2 (orchestrator)
   │    │                 • dossier 3 prób
   │    └──► (powrót)     • chirurgicznie tylko element B
   │                      • adnotacja STAN 2 + flaga UX
   ▼                      • danaco-tool-orchestrator-log(TAKEOVER, dossier)
  dalej w pipeline             │
                               ▼
                          eksport STAN 2
```

---

## 8. Mentalna lista kontrolna (orchestrator)

```
  [ ] Czy to porażka WYKONANIA, czy słabość MERYTORYCZNA?     → test §6.1
      (jeśli merytoryczna i to para strategia⇄sad → to PETL, nie 3-strike)
  [ ] Licznik strike jest per (etap, bramka)?                 → §2.1
  [ ] Bramka BLOKUJĄCA (3)? Źródło istnieje?                  → §2.3
  [ ] Takeover CHIRURGICZNY — tylko feralny element?          → §3
  [ ] Dossier wszystkich 3 prób przekazane do takeover?       → §4
  [ ] Adnotacja STAN 2 + flaga UX + log przejęcia?            → §5
```

---

## 9. Mechanizm eskalacji — STAN 2 → STAN 3 → operator

Takeover chirurgiczny (R2) produkuje STAN 2. Ale co się dzieje, gdy STAN 2 nadal nie
przechodzi bramki (orchestrator też nie zdołał naprawić feralnego elementu)?

```
ŚCIEŻKA ESKALACJI PO TAKEOVER:

  TAKEOVER R2 (orchestrator uzupełnia feralny element)
      │
      ▼
  danaco-tool-gate-audyt (ta sama bramka B, po takeover)
      │
  ┌───┴────┐
 PASS    FAIL
  │        │
  ▼        ▼
STAN 2   STAN 3 — error terminalny
 (OK)         │
              ├─► Bramka KRYTYCZNA / Wysoka: brak eksportu PDF tego etapu
              │   → orchestrator-checkpoint: eskalacja do OPERATORA
              │   → operator decyduje: ręczna interwencja / pominięcie etapu / abort
              │
              └─► Bramka BLOKUJĄCA (3 — prowenancja):
                  NIE ma takeover (źródło nie istnieje) → od razu STAN 3
                  → blokada PDF → orchestrator-checkpoint → OPERATOR
```

### 9.1 Co dostaje operator przy eskalacji STAN 3

```
CHECKPOINT (eskalacja operatora) — zawartość:
    etap:       identyfikator etapu i modułu
    bramka:     numer i typ (KRYTYCZNA / Wysoka / BLOKUJĄCA)
    dossier:    wszystkie próby agenta (3 szt.) + próba takeover (jeśli była)
    stan:       STAN 3 — opis feralnego elementu i dlaczego nie udało się naprawić
    opcje:      [ręczna korekta] / [pomiń element z adnotacją] / [abort etapu]
```

### 9.2 Zasada eskalacji — bez ukrywania

Orchestrator **nie „symuluje" sukcesu** po nieudanym takeover. STAN 3 jest jawny:
operator musi mieć pełną informację o tym, że dany element nie przeszedł bramki nawet
po przejęciu. Ukrywanie STAN 3 lub eksportowanie dokumentu z nienaprawionym elementem
bez flagi to naruszenie P6 (integralność artefaktu).

---

## Powiązania

- Poprzednio: [`dwie-sciezki-wywolania.md`](dwie-sciezki-wywolania.md)
- Dalej: [`system-bramek-0-9.md`](system-bramek-0-9.md)
- Architektura ról: [`architektura-agentowa.md`](architektura-agentowa.md) §4
- Pętla PETL (granica!): [`../stages/sad/learning/petla-konfrontacji.md`](../stages/sad/learning/petla-konfrontacji.md)
- Kontrakt: [`../contracts/danaco-contract-orchestrator.md`](../contracts/danaco-contract-orchestrator.md) (SEKCJA 1.7 R2)
- Orchestrator infra: [`../orchestrator/takeover.md`](../orchestrator/takeover.md) · [`../orchestrator/exit-states.md`](../orchestrator/exit-states.md)
- Narzędzie: [`../tools/orchestrator/danaco-tool-orchestrator-takeover.md`](../tools/orchestrator/danaco-tool-orchestrator-takeover.md)
- Indeks learning: [`_index.md`](_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
