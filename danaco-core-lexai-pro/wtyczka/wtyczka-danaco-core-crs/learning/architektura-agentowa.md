---
name: architektura-agentowa
description: >-
  Dokument edukacyjny cross-etapowy wykładający podział systemu na trzy role: orchestrator (routing, bramki DanacoGate 0-9, pętla PETL, synteza, jedyny eksporter), agent etapowy (tworzy treść domenową, pisze do własnego agent-vault) i komponent (wąska kompetencja, narzędzie agenta). Opisuje macierz uprawnień READ/WRITE/BRAK, trzy żelazne reguły zapisu, mechanizm 3-strike z takeoverem chirurgicznym (STAN 2) oraz różnicę 3-strike vs pętla PETL sąd-strategia, kończąc listą kontrolną roli.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning cross-etapowy — Architektura agentowa: orchestrator, agent, komponent

> Dokument metodyczny dla **orchestratora i wszystkich agentów etapowych**. Uczy
> fundamentu, na którym stoi cały system: **kto kim jest, kto co może, kto czego
> NIE może** i dlaczego ten podział jest warunkiem rzetelności prawniczej, a nie
> kosmetyką organizacyjną. Przeczytaj go przed jakimkolwiek innym dokumentem
> learning — bez tej mapy ról reszta wiedzy nie ma adresata.

---

## 1. Dlaczego architektura ról jest zagadnieniem PRAWNICZYM, nie tylko inżynierskim

Wyobraź sobie kancelarię, w której ten sam człowiek pisze pozew, ocenia jego siłę,
sam wyrokuje, czy jest dobry, i sam go wysyła — bez żadnej kontroli. To nie jest
kancelaria, to jest pojedynczy punkt awarii z poznawczym konfliktem interesów.
Prawnik **broniący własnego dzieła** nie jest w stanie ocenić go bezstronnie —
nie dlatego, że jest nieuczciwy, lecz dlatego, że ludzki (i modelowy) umysł
racjonalizuje to, co sam stworzył. To zjawisko ma nazwę: *bias autorstwa*.

Danaco rozbija ten punkt awarii na **trzy odrębne pozycje poznawcze**:

```
   AGENT          ─► TWORZY treść domenową (analizę, kotwicę, linię, pismo)
   ORCHESTRATOR   ─► ARBITRUJE (bramki), KONFRONTUJE (sad), SYNTETYZUJE, EKSPORTUJE
   KOMPONENT      ─► DOSTARCZA wyspecjalizowaną kompetencję (cegła wiedzy/operacji)
```

Ten podział odwzorowuje realny proces: jest **strona** (tworzy stanowisko), jest
**sąd/oponent** (testuje je), i są **źródła** (ustawa, orzecznictwo, biegły).
Pomieszanie tych ról to nie błąd techniczny — to wada metodyczna, która produkuje
pisma przekonane o własnej doskonałości i ślepe na własne dziury.

> **Teza centralna:** Jakość prawnicza rodzi się z **separacji tworzenia od oceny**.
> Kto tworzy, nie ocenia siebie. Kto ocenia, nie tworzy za ocenianego (poza jednym,
> chirurgicznym wyjątkiem — sekcja 4).

---

## 2. Trzy role — pełna charakterystyka

### 2.1 ORCHESTRATOR — kierownik, arbiter, właściciel prawdy

Orchestrator to **senior counsel** całego pipeline. NIE produkuje treści domenowej
(nie pisze analizy prawnej, nie buduje kotwicy, nie redaguje pisma). Jego domeną jest
**sterowanie i odpowiedzialność za całość**:

- **Routing** — która ścieżka (bazowa / delta / pojedynczy etap), który etap następny.
- **Bramki (DanacoGate 0–9)** — wywołuje finał Gate, decyduje PASS/FAIL/POMINIĘTA.
- **Konfrontacja (pętla PETL×3)** — trzecia, niezależna pozycja między strategią a sad.
- **Synteza artefaktów** — z przesianych wyników agentów składa kartę/mapę/analizę/
  memorandum/draft; **autorem artefaktu jest orchestrator**, bo to on go zsyntetyzował.
- **Eksport** — JEDYNY eksporter: KANAŁ 1 (PDF dla operatora) i KANAŁ 2 (vault/index/log).
- **Własność plików prawdy** — `danaco-vault` (zapis WYŁĄCZNIE orchestrator),
  `danaco-index`, `danaco-log` (nieusuwalny).

> **Wzorzec rozumowania.** Senior counsel nie pyta „jak napisać to pismo?" na starcie.
> Pyta: „w jakim jesteśmy stanie procesowym, co już wiemy, czego brakuje, jaki jest
> następny **konieczny** krok i czy to, co dostałem od juniora, wytrzyma atak?".

### 2.2 AGENT etapowy — wykonawca merytoryczny (1 per etap)

Agent to **junior counsel przypisany do jednej fazy**. Jest dokładnie **jeden agent
na etap** (`danaco-agent-case`, `danaco-agent-akta`, `danaco-agent-ratio`,
`danaco-agent-strategia`, `danaco-agent-sad`, `danaco-agent-redakcja`). Agent:

- **TWORZY** treść domenową swojej fazy (diagnoza wejścia, mapa faktów, subsumpcja,
  linia, cios konfrontacyjny, pismo).
- **Czyta** vault poprzednich etapów (READ) — buduje na ich dorobku.
- **Pisze** wyłącznie do `danaco-agent-vault` swojego etapu (per etap, izolowany).
- **Wywołuje** `danaco-tool-gate-audyt` **per-modułowo** w trakcie własnej pracy
  (przyrostowa autokontrola, fail-fast).
- **NIE** eksportuje, **NIE** pisze do `danaco-vault` głównego, **NIE** wyrokuje
  o sile własnej linii (to robi orchestrator w pętli PETL).

### 2.3 KOMPONENT — wyspecjalizowana cegła kompetencji

Komponent to **wąska, głęboka kompetencja** uruchamiana w obrębie etapu (37 komponentów
zmapowanych w `components/registry.md`). Przykłady: `danaco-forum` (właściwość sądu),
`danaco-sentinel` (aktualność prawa), `danaco-most` (most argumentacyjny),
`danaco-sedzia` (szkielet ciosu sędziowskiego). Komponent **nie ma własnej tożsamości
procesowej** — to narzędzie w ręku agenta lub orchestratora. Jeden agent etapowy
orkiestruje wieloma komponentami swojej grupy.

```
   ORCHESTRATOR
        │  deleguje etap
        ▼
   AGENT (1 per etap)  ──orkiestruje──►  KOMPONENT · KOMPONENT · KOMPONENT
        │                                  (case-group: 5, akta-group: 5,
        │  zapis do agent-vault             ratio-group: 6, strategia-group: 5,
        ▼                                   sad-group: 1, redakcja-group: 5, ...)
   danaco-agent-vault-[etap]
        │  READ (orchestrator przesiewa)
        ▼
   ORCHESTRATOR ──syntetyzuje──► artefakt ──eksportuje──► KANAŁ 1 / KANAŁ 2
```

---

## 3. Segregacja uprawnień READ / WRITE / BRAK

To jest **jądro bezpieczeństwa architektury**. Każda rola ma jawnie zdefiniowane,
do czego ma dostęp odczytu (READ), zapisu (WRITE) i co jest dla niej **niedostępne
(BRAK)**. Złamanie tej segregacji = szum w plikach prawdy i ryzyko sprzeczności
międzyetapowej.

### 3.1 Macierz uprawnień (kanon)

| Zasób | Orchestrator | Agent etapu | Komponent |
|---|:--:|:--:|:--:|
| `danaco-vault` (główny) | **WRITE** | BRAK (READ tylko via projekcja orchestratora) | BRAK |
| `danaco-index` (katalog akt) | WRITE (via `danaco-rejestr`) | READ | BRAK |
| `danaco-log` (dziennik nieusuwalny) | **WRITE (append)** | BRAK | BRAK |
| `danaco-agent-vault-[etap]` własny | READ (przesiew) | **WRITE** | READ/WRITE w obrębie agenta |
| `danaco-agent-vault-[inny-etap]` | READ | READ | BRAK |
| `danaco-agent-vault-sad` | READ | WRITE (tylko sad, **APPEND nienadpisywalny**) | — |
| Eksport (PDF / paczka Hub) | **WYŁĄCZNIE** | BRAK | BRAK |
| `danaco-tool-studio-*` | przy takeover redakcji | **WYŁĄCZNIE redakcja** | redakcja-group |
| `danaco-tool-gate-audyt` (per-moduł) | — | WRITE (autokontrola) | — |
| Finał DanacoGate 0–9 | **WYŁĄCZNIE** | BRAK | BRAK |

### 3.2 Trzy żelazne reguły zapisu

```
REGUŁA 1 — JEDEN WŁAŚCICIEL ZAPISU PER PLIK PRAWDY
    danaco-vault   → tylko orchestrator
    danaco-log     → tylko orchestrator (append, nigdy nadpisanie/usunięcie)
    danaco-index   → tylko orchestrator przez danaco-rejestr

REGUŁA 2 — AGENT PISZE TYLKO DO SWOJEJ PIASKOWNICY
    agent etapu X pisze WYŁĄCZNIE do danaco-agent-vault-X
    nigdy do vault innego etapu, nigdy do vault głównego

REGUŁA 3 — JEDEN WYNIK = JEDEN AUTOR
    każdy artefakt nosi adnotację "wykonał: [autor]"
    autor = agent (STAN 1) albo orchestrator (STAN 2, takeover)
```

> **Dlaczego zapis do vault tylko przez orchestratora.** Vault to **jedyne źródło
> prawdy** o stanie sprawy. Gdyby pisało do niego wielu autorów równolegle, powstałby
> klasyczny *race condition* poznawczy: dwa etapy wpisałyby sprzeczne fakty, a sąd
> dostałby pismo wewnętrznie niespójne (FAIL bramki 7). Orchestrator jest **single
> writer** — przesiewa wyniki agentów i dopiero spójny rezultat utrwala w vault.

### 3.3 Kontrprzykład (czego NIE robić)

> Agent ratio kończy subsumpcję i „przy okazji" poprawia w aktach datę zdarzenia,
> bo zauważył błąd. **BŁĄD ARCHITEKTONICZNY** — agent ratio nie ma WRITE do
> agent-vault-akta. Poprawna ścieżka: zgłasza rozbieżność, orchestrator zawraca
> etap akta (delegatura KORYGUJ), akta poprawia, ratio przelicza na poprawionej
> bazie. Inaczej powstają dwa rozjeżdżające się stany faktyczne.

---

## 4. Reguła 3-strike i takeover CHIRURGICZNY (R2)

### 4.1 Czym jest 3-strike

Reguła 3-strike to mechanizm reakcji na **porażkę WYKONANIA agenta** — sytuację,
w której agent **trzykrotnie** nie przechodzi tej samej bramki na danym etapie.
Po trzecim FAIL orchestrator **przejmuje rolę agenta** — ale w sposób **chirurgiczny**,
nie całościowy.

```
TAKEOVER CHIRURGICZNY (R2):
    Orchestrator NIE przepisuje całego wyniku agenta od zera.
    Orchestrator uzupełnia/koryguje WYŁĄCZNIE element, który nie przeszedł bramki.
    Reszta dorobku agenta pozostaje NIENARUSZONA.

    Przykład: agent ratio 3× nie przeszedł bramki 3 (prowenancja) na JEDNYM cytacie.
    → takeover: orchestrator uzupełnia prowenancję TEGO JEDNEGO cytatu
      (rzeczywiste wywołanie bazy LEX 1:1), NIE przepisuje całej analizy prawnej.

WYNIK TAKEOVER:
    → STAN 2 (orchestrator-za-agenta) — flaga UX widoczna dla operatora
    → adnotacja: "wykonał: danaco_orchestrator / stan: STAN 2"
    → danaco-tool-orchestrator-takeover loguje przejęcie z DOSSIER wszystkich 3 prób
```

### 4.2 Dlaczego chirurgiczny, a nie całościowy

Gdyby orchestrator po 3×FAIL **przepisywał cały etap od zera**, marnowałby cały
poprawny dorobek agenta i wprowadzał ryzyko nowych błędów w częściach, które działały.
Chirurgia oznacza: **dotykamy tylko chorego miejsca**. Jeśli z 40 cytatów jeden nie ma
prowenancji, orchestrator uzupełnia ten jeden — pozostałe 39 i cała analiza zostają.
To odwzorowanie zasady proporcjonalności interwencji: minimalna ingerencja konieczna
do usunięcia wady.

### 4.3 GRANICA KRYTYCZNA — 3-strike (R2) ≠ pętla PETL (sad)

To najczęstsze pomieszanie pojęć w całym systemie. Oba mechanizmy mają „×3" i „FAIL",
ale to **dwa zupełnie różne narzędzia**:

| | 3-strike / takeover (R2) | Pętla konfrontacji PETL (sad) |
|---|---|---|
| Czego dotyczy | **porażki WYKONANIA** agenta | **merytorycznej słabości** dobrze zbudowanej linii |
| Zakres | KAŻDY etap | WYŁĄCZNIE para strategia ⇄ sad |
| Reakcja orchestratora | **PRZEJMUJE** rolę agenta (chirurgicznie) | **KONFRONTUJE** linię, **NIGDY nie przejmuje** |
| Cel | dokończyć etap mimo porażki wykonania | wzmocnić argumentację |
| Wynik | STAN 2 | wzmocniona linia / PRZEPUŚĆ / STOP |

> **Wzorzec rozumowania.** Zapytaj: „czy problem leży w tym, że agent **nie umiał
> wykonać** (np. nie pobrał cytatu z bazy), czy w tym, że **linia jest słaba
> merytorycznie** (dobrze zbudowana, ale przegrywa z kontratakiem)?". Pierwsze →
> 3-strike → takeover. Drugie → pętla PETL → wzmocnienie. Pomylenie tych dwóch =
> błąd architektoniczny.

### 4.4 Dossier wszystkich trzech prób

Takeover **nie patrzy tylko na ostatnią próbę** — `danaco-tool-orchestrator-takeover`
otrzymuje **dossier wszystkich 3 iteracji** (co agent próbował, co failowało, jak
ewoluował). Ta historia jest bezcenna: orchestrator przejmując widzi pełny kontekst
porażki i wie, czego NIE powtarzać. Szczegóły progu, granularności i formatu dossier —
w [`regula-3-strike.md`](regula-3-strike.md).

---

## 5. Mentalna lista kontrolna roli (przed każdą czynnością)

```
  [ ] Kim jestem w tej czynności? (orchestrator / agent / komponent)
  [ ] Czy mam WRITE do zasobu, który chcę zmienić?     → macierz 3.1
  [ ] Czy nie produkuję treści domenowej jako orchestrator? (zakaz)
  [ ] Czy nie wyrokuję o sile własnej linii jako agent strategii? (zakaz)
  [ ] Czy nie eksportuję jako agent/komponent? (zakaz — tylko orchestrator)
  [ ] Czy nie sięgam do studio poza redakcją? (zakaz)
  [ ] Czy każdy wynik ma adnotację "wykonał: [autor]"?  → reguła 3
```

---

## Powiązania

- Dalej w learning: [`segregacja-narzedzi.md`](segregacja-narzedzi.md) →
  [`dwie-sciezki-wywolania.md`](dwie-sciezki-wywolania.md) →
  [`regula-3-strike.md`](regula-3-strike.md) →
  [`system-bramek-0-9.md`](system-bramek-0-9.md)
- Kontrakt: [`../contracts/danaco-contract-orchestrator.md`](../contracts/danaco-contract-orchestrator.md) (SEKCJA 1.7 takeover)
- Orchestrator infra: [`../orchestrator/takeover.md`](../orchestrator/takeover.md) · [`../orchestrator/routing.md`](../orchestrator/routing.md)
- Indeks learning: [`_index.md`](_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
