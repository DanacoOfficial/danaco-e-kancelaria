---
name: propagacja-porazki
description: >-
  Specyfikacja reguły orchestratora po nieudanym etapie (3× FAIL, takeover
  nieudany): STOP vs CONTINUE zależy od typu zależności między etapami.
  Zależność TWARDA (B wymaga wyniku A, np. ratio potrzebuje faktów z akt)
  daje STOP biegu i zapis vault do punktu zatrzymania; MIĘKKA/ODROCZENIE
  (wątek poboczny delta klasy C/D/E) daje kontynuację osi głównej z wątkiem
  oznaczonym STAN 3. Zawiera drzewo decyzyjne, algorytm krokowy, reguły
  brzegowe PP-1–PP-6 i wzorce/pułapki myślenia o propagacji.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Propagacja Porażki: Zależność Twarda vs Miękka

> Zasada: **TWARDA → STOP** · **MIĘKKA/ODROCZENIE → CONTINUE**.

---

## 1. Cel i rola

Gdy etap nie przechodzi mimo retry i takeover, orchestrator musi zdecydować: **zatrzymać
cały bieg** czy **kontynuować z feralnym etapem oznaczonym jako error**. Ta decyzja zależy
od **typu zależności** między etapami: twarda (B nie ma sensu bez A) versus miękka /
odroczalna (B może powstać niezależnie od porażki A).

### Metodyka prawnicza

Łańcuch analizy procesowej ma realne zależności logiczne:
- **ratio** (subsumpcja) nie ma czego subsumować, jeśli **akta** nie zrekonstruowały stanu faktycznego → zależność TWARDA.
- harmonogram terminów pobocznych (np. wątek równoległy klasy D) może być odroczony bez blokowania osi pisma → zależność MIĘKKA / ODROCZENIE.

Propagacja porażki to przeniesienie zasady „nie buduj na fundamencie, którego nie ma" do
sterowania pipeline. Kontynuowanie biegu na zerwanym fundamencie twardym dałoby pismo
pozornie kompletne, ale merytorycznie puste (np. argumentacja prawna bez ustalonych faktów).

---

## 2. Definicje

```
ZALEŻNOŚĆ TWARDA (B zależy od A):
  B wymaga ukończonego, poprawnego wyniku A jako wejścia.
  Porażka A czyni B bezprzedmiotowym lub fałszywym.

ZALEŻNOŚĆ MIĘKKA / ODROCZENIE:
  B może powstać niezależnie od porażki A (A jest pobocznym/równoległym wątkiem
  lub jego brak jest odroczalny bez szkody dla osi pisma).
```

W kanonicznej sekwencji bazowej (`case → akta → ratio → strategia ⇄ sad → redakcja`)
**wszystkie zależności w głównej osi są TWARDE** — każdy etap wymaga poprzedniego.
Miękkość pojawia się przy **wątkach pobocznych delta** (klasy C/D/E — sekcje DODATKOWE,
które nie są fundamentem osi pisma).

---

## 3. Propagacja TWARDA → STOP

```
ZALEŻNOŚĆ TWARDA (B zależy od A) → STOP biegu pipeline:
  danaco-vault:  eksport do PUNKTU ZATRZYMANIA (stan poprawny do ostatniego PASS)
  danaco-index:  ostatni wierny stan
  danaco-log:    wpis ZATRZYMANIA z przyczyną
  Stan wyjścia:  STAN 3 (error terminalny — brak PDF)
```

```
case ✓ → akta ✓ → ratio ✗(3×FAIL+takeover FAIL) → strategia ── ── redakcja
                       │                              ✗ NIE startuje (twarda)
                       ▼
                  STOP biegu
                  vault: do akta (punkt zatrzymania)
                  log: ZATRZYMANIE (ratio nie przeszło)
                  STAN 3
```

**Reguła:** orchestrator NIE inicjuje etapów zależnych od feralnego. Bieg zatrzymuje się,
vault zachowuje stan do ostatniego poprawnego etapu (tu: do `akta`), a log notuje przyczynę.
PDF nie powstaje (STAN 3). To uczciwsze niż wyprodukowanie pisma opartego na nieistniejącej
subsumpcji.

---

## 4. Propagacja MIĘKKA / ODROCZENIE → CONTINUE

```
ZALEŻNOŚĆ MIĘKKA / ODROCZENIE → CONTINUE:
  feralny etap = STAN 3 (lokalnie), pozostałe etapy NORMALNE
  decyzja przez OSĄD orchestratora (wartość biegu)
  IF wątpliwość: danaco-tool-orchestrator-checkpoint → operator
```

```
oś główna:    case ✓ → akta ✓ → ratio ✓ → strategia ✓ → sad ✓ → redakcja ✓  (STAN 1)
wątek poboczny: [delta_dodatkowy: skarga równoległa] ✗(3×FAIL)
                       │
                       ▼
                feralny wątek = STAN 3 (lokalnie)
                oś główna eksportowana normalnie
                log: wątek X odroczony/error, oś niezależna
```

**Reguła:** jeśli feralny element jest **pobocznym wątkiem odroczalnym**, orchestrator
kontynuuje główną oś (która ma własną wartość procesową) i oznacza tylko feralny wątek
jako STAN 3. Decyzja należy do **osądu orchestratora** — ocenia, czy bieg zachowuje wartość
mimo lokalnej porażki. Przy wątpliwości eskaluje do operatora (`checkpoint`).

---

## 5. Drzewo decyzyjne propagacji (ASCII)

```
ETAP X: 3× FAIL  AND  takeover FAIL (lub niemożliwy)
              │
              ▼
   ┌───────────────────────────────────┐
   │ Czy etapy NASTĘPNE zależą TWARDO   │
   │ od wyniku etapu X?                 │
   └─────────────┬─────────────────────┘
        TAK      │      NIE / ODROCZALNE
         │       │            │
         ▼       │            ▼
   ┌─────────┐   │   ┌──────────────────────┐
   │  STOP   │   │   │ Czy bieg zachowuje    │
   │ biegu   │   │   │ wartość bez etapu X?  │
   │ STAN 3  │   │   └──────────┬───────────┘
   │ vault→  │   │      TAK      │     WĄTPLIWOŚĆ
   │ punkt   │   │       │       │         │
   │ log STOP│   │       ▼       │         ▼
   └─────────┘   │  CONTINUE     │   checkpoint
                 │  feralny=     │   → operator
                 │  STAN 3       │   (decyzja
                 │  reszta       │    wartości biegu)
                 │  normalna     │
                 └───────────────┘
```

---

## 6. Algorytm krok-po-kroku

```
1. Detekcja: etap X = 3× FAIL i takeover nie naprawił (lub był niemożliwy/zablokowany 3-8).
2. Klasyfikacja zależności następników:
     czy któryś następny etap wymaga wyniku X jako wejścia? → TWARDA.
     czy X to poboczny/odroczalny wątek? → MIĘKKA.
3. TWARDA → STOP:
     a. zatrzymaj inicjację etapów zależnych.
     b. vault: zapis do punktu ostatniego PASS.
     c. index: ostatni wierny stan.
     d. log: danaco-tool-orchestrator-log(ZATRZYMANIE, etap X, przyczyna).
     e. wynik: STAN 3 (brak PDF).
4. MIĘKKA → CONTINUE:
     a. oznacz etap X = STAN 3 lokalnie.
     b. kontynuuj oś główną (pozostałe etapy normalnie).
     c. IF orchestrator ma wątpliwość co do wartości biegu:
          danaco-tool-orchestrator-checkpoint → operator → decyzja.
     d. log: wpis o odroczeniu/błędzie wątku X + niezależności osi.
5. Eksport zgodnie z wynikiem (STAN 3 dla osi vs. STAN 1/2 dla osi + STAN 3 dla wątku).
```

---

## 7. Reguły brzegowe

| # | Reguła |
|---|---|
| PP-1 | W kanonicznej osi bazowej wszystkie zależności są TWARDE — STOP to domyślna reakcja. |
| PP-2 | Miękkość dotyczy głównie wątków DODATKOWYCH delta (klasy C/D/E), nie osi pisma. |
| PP-3 | STOP twardy zawsze zostawia wierny vault do punktu zatrzymania (nigdy pusty/uszkodzony). |
| PP-4 | Decyzja MIĘKKA należy do osądu orchestratora — przy wątpliwości obowiązkowy checkpoint. |
| PP-5 | Każda propagacja generuje wpis w danaco-log z przyczyną (audytowalność). |
| PP-6 | Propagacja następuje dopiero PO wyczerpaniu retry ×3 i takeover — nie przy pierwszym FAIL. |

---

## 8. Treść learningowa — jak myśleć o propagacji

**Wzorzec (fundament):** „Nie buduję dachu, gdy nie ma ścian." Jeśli `akta` nie ustaliły
stanu faktycznego (3× FAIL, takeover nie pomógł), to `ratio` (subsumpcja) i `strategia`
(linia) są bezprzedmiotowe — nie ma czego subsumować ani na czym budować linii. STOP jest
jedyną uczciwą reakcją; pismo „na siłę" byłoby fasadą.

**Wzorzec (poboczny wątek):** delta klasy D wniosła wątek równoległy (skarga w powiązanym
postępowaniu) jako sekcję DODATKOWĄ. Ten wątek poległ, ale **oś główna pisma** (reakcja na
przeciwnika w głównej sprawie) jest kompletna i wartościowa. Orchestrator eksportuje oś
(STAN 1), oznacza wątek poboczny jako STAN 3, loguje — klient dostaje wartościowe pismo
główne, a poboczny wątek wraca do obsłużenia.

**Pułapka „kontynuuj zawsze, byle dać pismo":** groźny antywzorzec przy zależności twardej.
Pismo zbudowane na zerwanym fundamencie wygląda kompletnie, lecz merytorycznie jest puste i
eksponuje klienta. Lepiej STOP + jawny błąd niż wadliwe pismo.

**Pułapka „STOP zawsze, bo bezpieczniej":** przeciwny błąd. Przy realnie miękkiej zależności
STOP marnuje wartościową, kompletną oś główną przez porażkę pobocznego wątku. Osąd
orchestratora (i checkpoint przy wątpliwości) chroni przed obiema skrajnościami.

---

## 9. Powiązania

- `SKILL.md` — kompetencja #6 (propagacja).
- `routing.md` — KROK 4 (ocena agenta → propagacja).
- `takeover.md` — propagacja następuje po nieudanym takeover.
- `exit-states.md` — STOP twardy → STAN 3; miękka → oś STAN 1/2 + wątek STAN 3.
- `tools/danaco-tool-orchestrator-checkpoint.md` — eskalacja przy wątpliwości miękkiej.
- `../contracts/danaco-contract-orchestrator.md` — SEKCJA 1 (PROPAGACJA PORAŻKI).
- `learning/propagacja-porazki.md` — rozszerzony materiał metodyczny.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
