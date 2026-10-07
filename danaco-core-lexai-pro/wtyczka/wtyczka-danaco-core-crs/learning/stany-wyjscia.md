---
name: stany-wyjscia
description: >-
  Dokument definiuje trzy rozłączne stany zakończenia biegu analitycznego (bazowy, delta, pojedynczy etap): STAN 1 pełny produkt autorstwa agenta, STAN 2 takeover chirurgiczny orchestratora po 3-strike z flagą UX, STAN 3 error terminalny bez PDF przy bramce blokującej. Opisuje tabelę artefaktów dla każdego kanału (PDF operatora oraz vault/index/log), propagację miękką i twardą oraz zasadę czystości brandowej: błędy żyją w logu, nigdy w treści pisma. Zawiera listy kontrolne i typowe pułapki.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning cross-etapowy — Stany wyjścia (STAN 1 / 2 / 3) i zasada czystości brandowej

> Wykład o tym, **czym kończy się bieg analizy** w architekturze Danaco. Każdy bieg — BAZOWY, DELTA
> albo pojedynczy etap — zamyka się w **jednym z trzech stanów** i wychodzi **dwoma kanałami**.
> Dokument uczy agenta i orchestratora rozpoznawać, w którym stanie się znajdują, jakie artefakty
> produkuje każdy stan, oraz dlaczego **PDF operatora nigdy nie nosi śladu błędu** (zasada czystości
> brandowej). To nie jest formalność administracyjna — to granica między **produktem kancelarii**
> a **dziennikiem technicznym**.

---

## 1. Po co w ogóle „stan wyjścia"

Bieg analityczny nie może kończyć się „jakoś". Operator (kancelaria) musi otrzymać **jednoznaczny
werdykt o tym, co dostał**: gotowe pismo firmowane przez agenta, pismo dokończone ręką orchestratora
(z jawną flagą), albo komunikat, że produkt **nie powstał** i dlaczego. Trzy stany to skończona,
rozłączna i wyczerpująca klasyfikacja — **tertium non datur**: nie ma czwartej możliwości i nie ma
stanu „pośredniego", w którym operator nie wie, co trzyma w ręku.

```
  BIEG (bazowy | delta | pojedynczy etap)
        │
   finał DanacoGate 0–9 (orchestrator) + osąd przesiania (R8)
        │
        ├─ wszystko czyste, autor = agent          → STAN 1
        ├─ etap dokończony przez orchestratora      → STAN 2 (flaga UX)
        └─ produkt nie może powstać                 → STAN 3 (error terminalny, BRAK PDF)
```

**Metodyka.** Senior counsel nie oddaje klientowi „roboczej wersji z dopiskami od korektora".
Oddaje albo **czysty produkt**, albo **uczciwą informację, że produktu nie ma**. Stany wyjścia
operacjonalizują tę zasadę zawodową: odpowiedzialność firmuje konkretny wykonawca (`wykonał:`),
a niepewność nigdy nie jest ukrywana pod pozorem gotowości.

---

## 2. Tabela artefaktów per stan (rdzeń dokumentu)

| | STAN 1 | STAN 2 | STAN 3 |
|---|---|---|---|
| **Nazwa** | Pełny produkt | Takeover orchestratora | Error terminalny |
| **Wyzwalacz** | finał Gate = DOPUSZCZONE; etap wykonany przez agenta | etap 3×FAIL → takeover chirurgiczny (R2); bramka KRYTYCZNA/Wysoka naprawiona ręką orchestratora | etap 3×FAIL nienaprawialny / bramka BLOKUJĄCA (3 prowenancja) FAIL / źródło nie istnieje |
| **KANAŁ 1 (PDF operatora)** | PDF czysty, kompletny (A–G / A–D) | PDF czysty, kompletny + **flaga UX** „STAN 2" | **BRAK PDF** (czystość brandowa) |
| **Autor (`wykonał:`)** | `danaco-agent-[etap]` | `danaco_orchestrator` | — (brak produktu) |
| **Flaga UX** | brak | „STAN 2 — etap dokończony przez orchestratora" | „STAN 3 — produkt nie powstał" (komunikat, nie pismo) |
| **KANAŁ 2 (vault/index/log)** | vault[etap]=PASS, log(DOPUSZCZONE) | vault[etap]=STAN 2 + dossier 3 prób, log(takeover) | vault do punktu zatrzymania, index ostatni wierny, log(ZATRZYMANIE/ZABLOKOWANE + error_log + bramki_fail) |
| **Propagacja** | pipeline biegnie dalej | **miękka** — pozostałe etapy biegną dalej | **twarda** — STOP etapów zależnych |
| **Treść błędu na PDF** | brak (nie ma błędu) | **brak** — błędy żyją w log, nie na PDF | brak (PDF nie istnieje) |

> **Czytanie tabeli.** Kolumna „Treść błędu na PDF" jest we wszystkich trzech stanach pusta — to
> graficzny dowód zasady czystości brandowej (sekcja 5): **żaden** stan nie wpuszcza błędu na papier
> operatora. STAN 2 jest tu kluczowy: pismo jest **kompletne i czyste**, a fakt takeoveru sygnalizuje
> **flaga UX w interfejsie Hub**, nigdy adnotacja w treści dokumentu.

---

## 3. STAN 1 — pełny produkt (autor: agent)

```
WARUNEK:    finał DanacoGate 0–9 = DOPUSZCZONE (SEKCJA 2.4 kontraktu orchestratora)
            + przesianie R8: brak sekcji ODRZUCONEJ wchodzącej do artefaktu
AUTOR:      danaco-agent-[etap] — agent wykonał etap i przeszedł bramki własnym dorobkiem
ARTEFAKTY:  KANAŁ 1 → PDF czysty (A–G pełne / A–D skrócone)
            KANAŁ 2 → vault.[etap] zintegrowany (PASS), log(DOPUSZCZONE, artefakty, timestamp)
ADNOTACJA:  "wykonał: danaco-agent-[etap]"
```

To stan **pożądany i domyślny**. Agent zbudował wynik, bramki potwierdziły jakość, orchestrator
przesiał (PRZYJĘTE) i wyeksportował. Operator dostaje produkt, za który **merytorycznie odpowiada
agent etapu** — orchestrator jedynie firmuje syntezę i eksport.

> **Wzorzec rozumowania.** STAN 1 nie znaczy „bez zastrzeżeń w ogóle" — może nieść sekcje **FLAGOWANE**
> (np. linia o umiarkowanej sile, ujawniona w briefie/przypisie redakcyjnym). Znaczy: **żadna sekcja
> ODRZUCONA nie weszła do pisma**, a autorstwo pozostaje przy agencie. Flaga jakości merytorycznej
> (FLAGOWANE) to co innego niż flaga stanu wykonania (STAN 2).

---

## 4. STAN 2 — takeover chirurgiczny (autor: orchestrator)

```
WARUNEK:    agent 3×FAIL na bramce KRYTYCZNEJ/Wysokiej  →  R2 takeover CHIRURGICZNY (SEKCJA 1.7)
DEFINICJA:  orchestrator NIE przepisuje całego wyniku — uzupełnia/koryguje WYŁĄCZNIE element,
            który nie przeszedł bramki; reszta dorobku agenta nietknięta.
AUTOR:      danaco_orchestrator
ARTEFAKTY:  KANAŁ 1 → PDF czysty, kompletny + FLAGA UX "STAN 2"
            KANAŁ 2 → vault.[etap]=STAN 2 + dossier WSZYSTKICH 3 prób, log(takeover, dossier)
ADNOTACJA:  "wykonał: danaco_orchestrator / stan: STAN 2"
PROPAGACJA: MIĘKKA — feralny etap zamknięty jako STAN 2, pozostałe etapy biegną normalnie
```

Przykład chirurgii (R2): agent ratio 3× nie przeszedł bramki 3 (prowenancja) na **jednym** cytacie.
Orchestrator uzupełnia prowenancję **tego jednego cytatu** (wywołanie bazy LEX 1:1) — **nie**
przepisuje całej analizy prawnej. Pozostały dorobek agenta zostaje.

> **Dlaczego flaga jest UX, a nie treścią pisma.** Operator musi wiedzieć, że etap został dokończony
> ręką orchestratora — to informacja o **wykonaniu**, nie o sprawie. Gdyby trafiła do treści PDF,
> zatruwałaby produkt techniczną adnotacją (naruszenie czystości brandowej). Dlatego: **flaga w Hub,
> czysty PDF na zewnątrz**. Dossier 3 prób żyje w `danaco-log` (audyt), nie na papierze.

> **Granica terminologiczna (KRYTYCZNA).** STAN 2 wynika z reguły 3-strike (R2 — porażka **wykonania**
> agenta). NIE należy go mylić z porażką **merytoryczną** linii w pętli SAD (UPADA/DO PRZEBUDOWY) —
> tam orchestrator **konfrontuje**, NIGDY nie przejmuje roli agenta. SAD nie produkuje STANU 2 z tytułu
> przegranej linii; produkuje wzmocnioną linię, PRZEPUŚĆ albo STOP.

---

## 5. STAN 3 — error terminalny (BRAK produktu) i zasada czystości brandowej

```
WARUNEK:    (a) etap 3×FAIL nienaprawialny takeoverem (źródło faktycznie nie istnieje), LUB
            (b) bramka BLOKUJĄCA (3 — prowenancja LEX) FAIL — cytat zmyślony/nieaktualny:
                BRAK retry (to nie kwestia jakości, lecz PRAWDY źródła)
AUTOR:      — (produkt nie powstał)
ARTEFAKTY:  KANAŁ 1 → BRAK PDF (NIGDY pismo z fałszywym cytatem / z logiem błędu)
            KANAŁ 2 → vault do PUNKTU zatrzymania (to, co przeszło — zostaje),
                      index ostatni wierny stan,
                      log(ZATRZYMANIE/ZABLOKOWANE, przyczyna, bramki_fail, error_log, timestamp)
KOMUNIKAT:  do operatora w Hub: "produkt nie powstał — przyczyna: [...]" (komunikat, nie pismo)
PROPAGACJA: TWARDA — STOP biegu dla etapów ZALEŻNYCH (bez akt nie ma ratio — kontynuacja byłaby fikcją)
```

### Zasada czystości brandowej — pełna metodyka

```
NIENARUSZALNA REGUŁA:
    PDF operatora jest CZYSTY albo NIEOBECNY — NIGDY z błędami, logami, adnotacjami technicznymi.

    Błędy ŻYJĄ w danaco-log. NIE na papierze.
```

**Dlaczego.** PDF to **wizytówka kancelarii** wobec sądu i przeciwnika. Pismo z dopiskiem
„błąd bramki 3" albo „cytat niezweryfikowany" byłoby kompromitacją zawodową i dowodem niestaranności
(potencjalnie odpowiedzialność profesjonalisty). Architektura **fizycznie** uniemożliwia powstanie
takiego dokumentu: jeśli produkt nie spełnia standardu, **nie powstaje wcale** (STAN 3), a uczciwa
informacja idzie kanałem technicznym (log + komunikat Hub).

```
  CO TRAFIA NA PDF (KANAŁ 1)          │  CO TYLKO DO LOGU/VAULT (KANAŁ 2)
  ───────────────────────────────────┼──────────────────────────────────────
  • treść merytoryczna (A–G / A–D)    │  • dossier 3 prób (takeover)
  • cytaty 1:1 z pinpointem           │  • bramki_fail, error_log
  • adnotacja autorstwa "wykonał:"    │  • flaga STAN 2 (UX — nie treść PDF)
  • (delta) adnotacja wywołania/      │  • przyczyna zatrzymania (STAN 3)
    zapalnika/klasy                   │  • hash_integ, timestamp eksportu
  • (pojedynczy etap) "brak pipeline" │  • wyniki_delta per etap
```

> **Test integralności (sprzężony z czystością).** Przed wysyłką KANAŁU 1: treść **wchodząca** do
> generatora == treść **wychodząca**. PASS → wpis log + wyślij PDF. FAIL → error do `danaco-log`
> + artefakt **NIEOBECNY**. To druga bariera chroniąca markę: nawet poprawna treść, którą generator
> zniekształcił, nie wychodzi na zewnątrz w wersji uszkodzonej.

---

## 6. Mapa stanów do propagacji i kanałów

```
STAN 1 ──► KANAŁ 1 (PDF czysty, autor=agent) ║ KANAŁ 2 (vault PASS, log DOPUSZCZONE) ──► pipeline DALEJ
STAN 2 ──► KANAŁ 1 (PDF czysty + flaga UX)    ║ KANAŁ 2 (vault STAN2 + dossier, log takeover) ──► MIĘKKA
STAN 3 ──► KANAŁ 1 = ∅ (BRAK PDF)             ║ KANAŁ 2 (vault do punktu, log ZATRZYMANIE)    ──► TWARDA STOP
```

**Przy wątpliwości twarda/miękka** (czy zatrzymać cały bieg, czy izolować etap): orchestrator
eskaluje przez `danaco-tool-orchestrator-checkpoint` do operatora (Danaco Chat):
„Etap [X] nie przeszedł — kontynuować z ryzykiem czy zatrzymać bieg?". System **nie zgaduje** w
sprawie o skutkach dla całej sprawy.

---

## 7. Pojedynczy etap a stany wyjścia

Bieg pojedynczego etapu (ŚCIEŻKA 3) kończy się **tym samym** trójstanem, ale eksport niesie
**obligatoryjną adnotację** „etap pojedynczy — brak pipeline". Operator nie może omyłkowo potraktować
wyniku jednego etapu jak kompletnej analizy sprawy. Adnotacja jest **treścią dopuszczalną** na PDF
(informuje o zakresie produktu), w odróżnieniu od adnotacji technicznych (zakazanych).

---

## 8. Listy kontrolne

**Przed deklaracją STAN 1:**
- [ ] finał Gate = DOPUSZCZONE (nie DO POPRAWY, nie ZABLOKOWANE)
- [ ] żadna sekcja ODRZUCONA nie weszła do artefaktu (R8)
- [ ] autor = agent etapu; adnotacja „wykonał:" obecna
- [ ] test integralności PASS

**Przed deklaracją STAN 2:**
- [ ] 3×FAIL udokumentowane (dossier wszystkich 3 prób, nie tylko ostatniej)
- [ ] takeover był **chirurgiczny** (tylko feralny element, reszta nietknięta)
- [ ] flaga UX „STAN 2" w KANALE 2 / Hub — **nie** w treści PDF
- [ ] propagacja oceniona (miękka domyślnie; checkpoint przy wątpliwości)

**Przed deklaracją STAN 3:**
- [ ] przyczyna nienaprawialna (źródło nie istnieje / bramka BLOKUJĄCA FAIL)
- [ ] PDF **NIEOBECNY** (zero pism z błędem)
- [ ] vault wyeksportowany do punktu zatrzymania; index ostatni wierny
- [ ] log(ZATRZYMANIE/ZABLOKOWANE + przyczyna + bramki_fail + error_log)
- [ ] propagacja twarda: STOP etapów zależnych

---

## 9. Pułapki

- **Symulacja PASS, by nie zatrzymywać biegu** — ZAKAZANA architektonicznie (zasada POMINIĘTA).
  Feralny etap nigdy „udaje", że przeszedł.
- **Adnotacja techniczna na PDF** („STAN 2", „3×FAIL", „bramka 3 fail") — naruszenie czystości
  brandowej; takie informacje należą do KANAŁU 2 / flagi UX.
- **Mylenie STAN 2 (3-strike) z porażką SAD** — to dwa różne narzędzia (wykonanie vs. merytoryka).
- **Mylenie flagi STAN 2 z flagą FLAGOWANE** — pierwsza dotyczy wykonania (kto dokończył), druga
  jakości merytorycznej sekcji (siła linii).
- **Eksport pojedynczego etapu bez adnotacji „brak pipeline"** — operator bierze fragment za całość.
- **PDF mimo BLOKUJĄCEJ bramki 3** — fałszywy cytat NIE może powstać; STAN 3, BRAK PDF.

---

## Powiązania

- Kontrakt: [`../contracts/danaco-contract-orchestrator.md`](../contracts/danaco-contract-orchestrator.md) (SEKCJE 1.6–1.7, 2.4, 5.6–5.7)
- Learning: [`regula-3-strike.md`](regula-3-strike.md) · [`system-bramek-0-9.md`](system-bramek-0-9.md) · [`architektura-agentowa.md`](architektura-agentowa.md) · [`sekwencja-bazowa.md`](sekwencja-bazowa.md)
- SAD (granica terminologiczna): [`../stages/sad/learning/petla-konfrontacji.md`](../stages/sad/learning/petla-konfrontacji.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
