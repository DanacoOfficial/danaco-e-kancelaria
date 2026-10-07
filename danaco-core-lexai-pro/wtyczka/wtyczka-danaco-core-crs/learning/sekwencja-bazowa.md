---
name: sekwencja-bazowa
description: >-
  Wykład edukacyjny cross-etapowy o pełnym biegu nowej sprawy przez sześć etapów
  case→akta→ratio→strategia⇄sąd→redakcja: wyjaśnia, dlaczego kolejność etapów jest
  konieczna, definiuje zależności twarde i miękkie między nimi, prezentuje macierz
  etap×bramka DanacoGate 0–9, opisuje pętlę orchestratora dla każdego etapu (routing,
  delegacja, ocena bramek) oraz dwa kanały eksportu — PDF operatora i Hub (vault/index/log).
  Zawiera pełny przykład biegu sprawy oraz listy kontrolne z typowymi pułapkami.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning cross-etapowy — Sekwencja bazowa (pełny pipeline nowej sprawy)

> Wykład o **pełnym biegu nowej sprawy** w architekturze Danaco: jak orchestrator prowadzi sprawę
> przez sześć etapów `case → akta → ratio → strategia ⇄ sad → redakcja`, **dlaczego** ta kolejność
> jest konieczna (a nie umowna), które zależności są **twarde** (blokują), a które **miękkie**
> (jakościowe), jaki podzbiór bramek pracuje na każdym etapie i jak bieg zamyka się **dwoma kanałami
> eksportu**. To operacjonalizacja pytania senior counsela: „w jakim jesteśmy stanie procesowym i jaki
> jest następny **konieczny** krok?".

---

## 1. Pipeline jako łańcuch konieczności

```
   ┌──────┐   ┌──────┐   ┌───────┐   ┌───────────┐ ⇄ ┌─────┐   ┌──────────┐
   │ case │──►│ akta │──►│ ratio │──►│ strategia │   │ sad │──►│ redakcja │──► EKSPORT
   └──────┘   └──────┘   └───────┘   └───────────┘   └─────┘   └──────────┘
   bramki:    bramki:    bramki:     bramki:         bramki:   bramki:
   0·1·7      1·2·7      3·7·8       7·9             7·9       1·2·4·5·6·8 (+ finał 0–9)
```

> **Dlaczego ta kolejność jest konieczna, nie umowna.** Nie da się subsumować normy pod fakty, których
> nie zrekonstruowano (akta przed ratio). Nie da się zbudować strategii bez podstaw prawnych (ratio
> przed strategią). Nie da się hartować linii, która nie istnieje (strategia przed sad). Nie da się
> redagować pisma bez przetestowanej linii (sad przed redakcją). Każda strzałka to **twarda zależność
> merytoryczna**, nie konwencja porządkowa.

---

## 2. Twarde vs. miękkie zależności — definicja

```
ZALEŻNOŚĆ TWARDA:   wejście etapu B NIE ISTNIEJE bez wyjścia etapu A.
                    Brak A = B byłby FIKCJĄ. → pominięcie blokuje pipeline (propagacja twarda).
                    Przykład: "bez akt nie ma ratio" — subsumpcja bez faktów to teza bez dowodu.

ZALEŻNOŚĆ MIĘKKA:   B MOŻE ruszyć bez pełnego A, ale JAKOŚĆ B cierpi / rośnie ryzyko.
                    → nie blokuje biegu, ale obniża siłę / podnosi flagę FLAGOWANE.
                    Przykład: ratio bez korelacji portfolio (case M4) — działa, ale słabiej osadzone.
```

> **Wzorzec rozumowania.** Twarda zależność chroni przed **pokusą skrótu**: „linia strategii jest tak
> dobra, że pójdziemy dalej mimo oblanej bramki 2 (pokrycie dowodowe)". BŁĄD — linia bez dowodów to
> teza bez subsumpcji; sąd odrzuci ją na pierwszym posiedzeniu. Twarda zależność istnieje właśnie po to,
> by tę pokusę **uniemożliwić**.

---

## 3. Etapy — wejście, wyjście, bramki, zależności

### CASE — fundament (bramki 0 · 1 · 7)
```
WEJŚCIE:   prompt operatora / brief / wstępny opis sprawy
PRODUKUJE: strony · reżim · właściwość/forum · terminy (materialne+wejściowe) · koszty · powiązania
BRAMKI:    0 (reżim i dopuszczalność — KRYTYCZNA) · 1 (terminy i koszty — KRYTYCZNA) · 7 (graf — M4 korelacje)
TWARDA:    — (etap startowy)
MIĘKKA:    portfolio-indeks (M4 korelacje) — TBD-02; bez niego case działa, korelacje słabsze
```
Błąd reżimu (bramka 0) **unieważnia wszystko dalej** — dlatego case jest pierwszy i KRYTYCZNY.

### AKTA — rekonstrukcja faktów (bramki 1 · 2 · 7)
```
WEJŚCIE:   vault.case + dokumenty sprawy (PDF/skany)
PRODUKUJE: index_dok · rekonstrukcja warstwowa (W1+W2+W3) · dekompozycja narracji ·
           HARMONOGRAM · mapa faktów-dowodów (pinpoint)
BRAMKI:    1 (terminy — M5 harmonogram) · 2 (pokrycie dowodowe + pinpoint — M3+M6, KRYTYCZNA) · 7 (graf — M3+M4)
TWARDA:    case (reżim/strony/forum determinują, czego szukać w aktach)
MIĘKKA:    danaco-streszczenia (TBD-01) — bez per-dok streszczeń delta akta jest droższa
```
Każde twierdzenie faktyczne = dowód z **pinpointem** (karta akt). Twierdzenie bez dowodu =
nieudowodnione (art. 6 KC). To **twarde wejście dla ratio**.

### RATIO — subsumpcja i podstawy (bramki 3 · 7 · 8)
```
WEJŚCIE:   vault.akta (fakty + dowody + mapa)
PRODUKUJE: podstawy prawne · orzecznictwo (linie) · zgodność konstytucyjna · subsumpcja
           (kotwica 5-elementowa: norma/próg/fakt/dowód/skutek) · argumentacja
BRAMKI:    3 (prowenancja LEX — BLOKUJĄCA, M1+M2) · 7 (graf — M3–M5) · 8 (wierność cytatu — M2+M4+M5)
TWARDA:    akta (subsumpcja wymaga ustalonych faktów; "bez akt nie ma ratio")
MIĘKKA:    metryki temporalne / sentinel — wzbogacają, nie warunkują
```
Każdy cytat = **rzeczywiste wywołanie bazy LEX 1:1** z pinpointem (bramka 3, BLOKUJĄCA — brak retry).

### STRATEGIA — linia wiodąca, zapas, prognoza (bramki 7 · 9)
```
WEJŚCIE:   vault.ratio (podstawy + subsumpcja)
PRODUKUJE: kontrargumentacja · armata (salwa, R10) · linia_wiodąca · linie_zapasowe ·
           prognoza ilościowa (formuła S = 0.4·min(ogniwa) + 0.6·EV) · BATNA/ugoda
BRAMKI:    7 (graf — M1+M3) · 9 (synteza/werdykt — M3+M4)
TWARDA:    ratio (strategia operuje na gotowych podstawach prawnych)
MIĘKKA:    — ; sprzężenie ⇄ z sad (iteracyjne hartowanie)
```

### SAD — pętla konfrontacji adwersaryjnej (bramki 7 · 9) — sprzężenie ⇄ ze strategią
```
WEJŚCIE:   vault.strategia (linia wiodąca + zapasowe)
ROBI:      izoluje linię → atakuje adwersaryjnie → PETL ×3: BRONI SIĘ | UPADA | DO PRZEBUDOWY
           FAIL = ≥80% przekonania o obaleniu; koniunkcja warunków (a)–(d)
PRODUKUJE: wzmocnioną linię / werdykt PRZEPUŚĆ / STOP; agent-vault-sad nienadpisywalny per iteracja
BRAMKI:    7 (graf — M2) · 9 (werdykt — per iteracja)
TWARDA:    strategia (nie ma czego hartować bez linii)
SPRZĘŻENIE: ⇄ strategia — UPADA/DO PRZEBUDOWY zawraca do strategii (nowa/wzmocniona linia)
```
> **Granica:** SAD NIGDY nie przejmuje roli agenta (to nie 3-strike). Konfrontuje linię, by ją
> **wzmocnić** — porażka merytoryczna ≠ STAN 2. Patrz: [`../stages/sad/learning/petla-konfrontacji.md`](../stages/sad/learning/petla-konfrontacji.md).

### REDAKCJA — materializacja pisma (bramki 1 · 2 · 4 · 5 · 6 · 8 + finał 0–9)
```
WEJŚCIE:   vault.strategia (po przejściu sad) + brief operatora (11 elementów)
PRODUKUJE: pismo A–G (pełne) / A–D (skrócone) · mikroredakcja 5 poziomów · most argumentacyjny
           (WSKAZUJE NORMĘ + POPIERA AUTORYTETEM) · doręczenia
BRAMKI:    1 (M4+M6) · 2 (M4) · 4 (formalia/brief — M1+M5) · 5 (zarzuty — M3, POMINIĘTA jeśli N/A) ·
           6 (język — M2+M5) · 8 (cytat — M5)
FINAŁ:     pełny re-audyt DanacoGate 0–9 (JEDYNE miejsce pełnego re-audytu) — wywołuje ORCHESTRATOR
TWARDA:    strategia po sad (redagujemy PRZETESTOWANĄ linię, nie surową)
```

---

## 4. Macierz etap × bramka (P9 — synteza)

```
       │ 0 │ 1 │ 2 │ 3 │ 4 │ 5 │ 6 │ 7 │ 8 │ 9 │
  ─────┼───┼───┼───┼───┼───┼───┼───┼───┼───┼───┤
  case │ ● │ ● │   │   │   │   │   │ ● │   │   │
  akta │   │ ● │ ● │   │   │   │   │ ● │   │   │
  ratio│   │   │   │ ● │   │   │   │ ● │ ● │   │
  strat│   │   │   │   │   │   │   │ ● │   │ ● │
  sad  │   │   │   │   │   │   │   │ ● │   │ ● │
  redak│   │ ● │ ● │ ● │ ● │ ● │ ● │   │   │   │
  FINAŁ│ ● │ ● │ ● │ ● │ ● │ ● │ ● │ ● │ ● │ ● │  ← pełny re-audyt 0–9 przed eksportem
```

**Przyrostowo, nie raz na końcu.** Bramki per-modułowe łapią błąd **najwcześniej** (fail-fast):
zły reżim w case nie czeka do finału. Finał to **siatka bezpieczeństwa** — re-audytuje wszystko razem,
bo na styku etapów powstają niespójności niewidoczne lokalnie (cytat zgodny w ratio, niespójny w piśmie).

---

## 5. Bieg orchestratora (pętla per etap)

```
1. ROUTING:          ustal następny KONIECZNY etap (stan vault → twarda zależność)
2. SELEKCJA KONTRAKTU: danaco-contract-[etap] — delegatura bazowa (CZĘŚĆ I)
3. DELEGACJA:        danaco-tool-orchestrator-deleguj → danaco-agent-[etap]
4. LOG STARTU:       orchestrator-log(START, agent, etap, bazowe)
                     ───── agent pracuje, gate-audyt per moduł ─────
5. ODCZYT WYNIKU:    danaco-agent-vault po ukończeniu
6. OCENA BRAMEK:     gate-audyt (podzbiór właściwy dla etapu)
7. ROZSTRZYGNIĘCIE:
     PASS → integracja agent-vault.[etap] → vault.[etap] → log(PASS) → kolejny etap
     FAIL → retry ×3 → takeover CHIRURGICZNY (R2) → STAN 2
```
Po redakcji: **finał Gate 0–9** → DOPUSZCZONE / DO POPRAWY (zawrót do KONKRETNEGO etapu) / ZABLOKOWANE.

---

## 6. Eksport — KANAŁ 1 i KANAŁ 2

```
PO finale = DOPUSZCZONE:

KANAŁ 1 — OPERATOR (PDF):
    narzędzie: danaco-tool-hub-outbox
    treść:     pismo A–G / A–D, CZYSTE (zasada czystości brandowej)
    adnotacja: "wykonał: danaco-agent-[etap] / danaco_orchestrator"

KANAŁ 2 — HUB (vault/index/log):
    narzędzie: danaco-tool-hub-sync + hub-outbox
    format:    JSON strukturalny (⚠ TBD-06 JSON Schema przed produkcją parsera Hub)
    zawiera:   vault (wszystkie etapy) · index · log(DOPUSZCZONE, artefakty, hash_integ, timestamp)

INWARIANT: oba kanały zasila TEN SAM przesiany vault (R8) — brak rozjazdu PDF vs. Hub.
```

> **Przesianie przed eksportem (R8).** Artefakt to **synteza**, nie sklejka: orchestrator wybiera
> PRZYJĘTE, oznacza FLAGOWANE, pomija ODRZUCONE (sekcja sprzeczna lub oblana na KRYTYCZNEJ NIE wchodzi
> do PDF). Test integralności (treść wchodząca == wychodząca) przed wysyłką KANAŁU 1. Pełna metodyka:
> [`zasada-czystosci-brandowej.md`](zasada-czystosci-brandowej.md) · [`stany-wyjscia.md`](stany-wyjscia.md).

---

## 7. Pełny przykład biegu (skrót)

```
Sprawa: roszczenie o zapłatę z umowy (przedsiębiorca).
  case → reżim cywilny (0 PASS), termin 31.12.2026 + marża (1 PASS), graf (7 PASS) → STAN 1
  akta → 12 dok., harmonogram, mapa dowodowa z pinpointem (2 PASS), graf (7 PASS) → STAN 1
  ratio → 535 KC + 481 KC, linia SN, subsumpcja 5-elem., cytaty 1:1 (3 PASS, 8 PASS) → STAN 1
  strat → linia wiodąca + 2 zapasowe, S=0.71, prognoza (9 werdykt) → STAN 1
  sad  → PETL ×3: BRONI SIĘ → PRZEPUŚĆ → STAN 1
  redak→ pismo A–G, most argum., finał 0–9 = DOPUSZCZONE → STAN 1
  EKSPORT: KANAŁ 1 (PDF czysty, autor=agent) ║ KANAŁ 2 (vault/index/log, log DOPUSZCZONE)
```

---

## 8. Listy kontrolne i pułapki

**Lista kontrolna biegu:**
- [ ] każdy etap ruszył dopiero po PASS twardej zależności
- [ ] bramki per-moduł wywołane przyrostowo (nie odłożone na finał)
- [ ] sprzężenie strategia ⇄ sad zamknięte werdyktem (PRZEPUŚĆ/STOP)
- [ ] finał 0–9 = DOPUSZCZONE przed eksportem
- [ ] przesianie R8 + test integralności wykonane
- [ ] oba kanały z tego samego przesianego vault

**Pułapki:**
- **Skrót przez twardą zależność** („linia za dobra, idziemy dalej") — sąd odrzuci tezę bez dowodów.
- **Bramki tylko na finale** — błąd case wykryty zbyt późno, kosztowne cofanie łańcucha.
- **Mylenie sprzężenia sad z 3-strike** — sad konfrontuje (merytoryka), nie przejmuje (wykonanie).
- **Eksport bez przesiania** — sekcja ODRZUCONA przemycona na czysty PDF.
- **Rozjazd PDF vs. Hub** — gdy kanały zasilono różnymi wersjami vault (inwariant: jeden przesiany vault).

---

## Powiązania

- Sekwencja DELTA (re-run): [`sekwencja-delta.md`](sekwencja-delta.md)
- Stany/czystość: [`stany-wyjscia.md`](stany-wyjscia.md) · [`zasada-czystosci-brandowej.md`](zasada-czystosci-brandowej.md)
- Bramki: [`system-bramek-0-9.md`](system-bramek-0-9.md) · 3-strike: [`regula-3-strike.md`](regula-3-strike.md)
- Kontrakt: [`../contracts/danaco-contract-orchestrator.md`](../contracts/danaco-contract-orchestrator.md) (SEKCJE 1.5, 2.2–2.4, 5.7)
- Etapy: [`../stages/case/learning/case-overview.md`](../stages/case/learning/case-overview.md) … [`../stages/redakcja/learning/redakcja-overview.md`](../stages/redakcja/learning/redakcja-overview.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
