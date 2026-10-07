---
name: propagacja-porazki
description: >-
  Dokument metodyczny uczący, jak myśleć o porażce etapu jak prawnik: kiedy
  zatrzymać cały bieg (STOP), a kiedy kontynuować z feralnym fragmentem
  oznaczonym jako error (CONTINUE). Opisuje hierarchię reakcji (retry agenta
  x3, takeover chirurgiczny, dopiero potem propagacja), test twarda/miękka
  zależność, wzorzec fundamentu (oś główna case-akta-ratio zawsze twarda) i
  pobocznego wątku delta (miękki), rolę checkpointu, wzorce, kontrprzykłady i
  złote zasady propagacji.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Metodyka Propagacji Porażki (learning)

## 1. Po co ten dokument

`../propagacja-porazki.md` (warstwa operacyjna) podaje reguły STOP/CONTINUE. Ten plik uczy
*jak myśleć* o porażce etapu jak prawnik: kiedy zatrzymać cały bieg, a kiedy iść dalej z
feralnym fragmentem oznaczonym jako error — i dlaczego ta decyzja bywa trudniejsza, niż się
wydaje.

---

## 2. Hierarchia reakcji na porażkę (pełny obraz)

Propagacja to **ostatni szczebel** reakcji na porażkę — następuje dopiero po wyczerpaniu
wcześniejszych:

```
FAIL bramki
   │
   ▼
retry agenta ×3   ← pierwsza linia obrony (agent próbuje poprawić)
   │ (3× FAIL)
   ▼
takeover chirurgiczny  ← druga linia (orchestrator przejmuje ognisko)
   │ (takeover FAIL lub niemożliwy/zablokowany 3-8)
   ▼
PROPAGACJA  ← ten dokument: STOP (twarda) vs CONTINUE (miękka)
```

**Wniosek dydaktyczny:** propagacja nie jest reakcją na pierwszy FAIL. Najpierw agent
poprawia (×3), potem orchestrator ratuje ognisko (takeover). Dopiero gdy i to zawiedzie,
pada pytanie: zatrzymać bieg czy kontynuować?

---

## 3. Twarda vs miękka — test fundamentu

Sednem decyzji jest pytanie:

```
„Czy etapy NASTĘPNE mają sens BEZ poprawnego wyniku tego etapu?"
   NIE → zależność TWARDA → STOP
   TAK → zależność MIĘKKA → CONTINUE (feralny = STAN 3 lokalnie)
```

### Wzorzec „fundamentu" (twarda)

```
case ✓ → akta ✗ → ratio ── strategia ── redakcja
              │      (bezprzedmiotowe — nie ma stanu faktycznego do subsumpcji)
              ▼
           STOP
```

`ratio` (subsumpcja) **nie ma czego subsumować**, jeśli `akta` nie ustaliły faktów. Budowa
pisma na tym byłaby fasadą — pozornie kompletną, merytorycznie pustą. STOP jest jedyną
uczciwą reakcją. To prawnicza zasada: nie argumentuj prawnie faktów, których nie ustaliłeś
(art. 6 KC — ciężar dowodu; bez faktu nie ma subsumpcji).

### Wzorzec „pobocznego wątku" (miękka)

```
oś główna:   case ✓ → akta ✓ → ratio ✓ → strategia ✓ → sad ✓ → redakcja ✓  (STAN 1)
poboczny:    [delta_dodatkowy: skarga równoległa] ✗ → STAN 3 lokalnie
```

Wątek DODATKOWY (klasa C/D/E) poległ, ale **oś główna** ma własną, kompletną wartość
procesową. Zatrzymanie całości przez porażkę pobocznego wątku byłoby marnotrawstwem —
klient straciłby wartościowe pismo główne z powodu fragmentu, który mógł poczekać.

---

## 4. Gdzie miękkość realnie występuje

W **kanonicznej osi bazowej** (`case → akta → ratio → strategia ⇄ sad → redakcja`)
**wszystkie zależności są TWARDE** — każdy etap karmi następny. Miękkość pojawia się
prawie wyłącznie w **wątkach pobocznych delta**:

| Sytuacja | Zależność | Reakcja |
|---|---|---|
| etap osi głównej (akta, ratio, strategia…) | TWARDA | STOP |
| sekcja DODATKOWA (zaskarżenie, wątek równoległy, skarga na przewlekłość) | MIĘKKA/odroczalna | CONTINUE |

**Dydaktycznie:** nie szukaj miękkości w osi pisma — tam jej nie ma. Szukaj jej w bocznych
gałęziach delty, które są odroczalne bez szkody dla rdzenia.

---

## 5. Rola osądu orchestratora i checkpointu

Przy miękkiej zależności decyzja CONTINUE należy do **osądu orchestratora** — ocenia, czy
bieg zachowuje wartość mimo lokalnej porażki. Gdy nie jest pewien:

```
IF wątpliwość co do wartości biegu:
   danaco-tool-orchestrator-checkpoint → operator → decyzja
```

**Metodyka:** orchestrator jest autonomiczny w kwestiach technicznych, ale „czy to pismo
ma jeszcze sens bez pobocznego wątku" bywa decyzją o wartości dla klienta. Przy realnej
wątpliwości lepiej zapytać operatora niż zgadywać.

---

## 6. Wzorce i kontrprzykłady

**Wzorzec — STOP twardy zostawia wierny stan:**
```
Bieg zatrzymany na akta (ratio nie przeszło). vault NIE jest pusty ani uszkodzony —
zawiera poprawny stan do ostatniego PASS (case + akta). log: ZATRZYMANIE z przyczyną.
STAN 3 (brak PDF). Operator widzi dokładnie, dokąd doszła analiza i dlaczego stanęła.
```

**Wzorzec — CONTINUE z oznaczeniem:**
```
Oś główna kompletna (STAN 1), poboczna skarga równoległa poległa (STAN 3 lokalnie).
Eksport osi normalny; wątek poboczny oznaczony i zalogowany jako error/odroczony.
Klient dostaje wartościowe pismo główne; poboczny wątek wraca do obsłużenia.
```

**Kontrprzykład — błędne CONTINUE przy twardej:**
```
akta poległo, orchestrator „kontynuuje, żeby dać pismo". Pismo wychodzi pozornie
kompletne, ale subsumpcja stoi na nieustalonych faktach → fasada. Na rozprawie
przeciwnik wykazuje brak podstawy faktycznej → kompromitacja linii. To czego NIE robić.
```

**Kontrprzykład — błędne STOP przy miękkiej:**
```
Poboczna skarga na przewlekłość poległa, orchestrator zatrzymuje CAŁY bieg. Klient
traci kompletną, wartościową oś główną przez fragment, który mógł poczekać.
Nadmierna ostrożność też jest błędem.
```

---

## 7. Diagram mentalny

```
        etap poległ (po retry ×3 i takeover)
                    │
        „Czy następne etapy mają sens bez niego?"
            ┌───────┴────────┐
           NIE              TAK / odroczalne
            │                │
         TWARDA           MIĘKKA
            │                │
          STOP          „Czy bieg ma wartość bez niego?"
       (STAN 3,          ┌──────┴───────┐
        vault→punkt,    TAK          WĄTPLIWOŚĆ
        log STOP)        │              │
                      CONTINUE      checkpoint
                   (feralny=STAN3,  → operator
                    reszta normalna)
```

---

## 8. Złote zasady propagacji

```
1. Propagacja to ostatni szczebel — dopiero po retry ×3 i takeover.
2. Oś główna biegu bazowego = zawsze twarda → STOP jest domyślny.
3. Miękkość żyje w pobocznych wątkach delta (DODATKOWY), nie w osi pisma.
4. STOP twardy zawsze zostawia wierny vault do punktu (nigdy pusty/uszkodzony).
5. Przy wątpliwości miękkiej → checkpoint do operatora, nie zgadywanie.
6. Każda propagacja = wpis w danaco-log z przyczyną (audytowalność).
```

---

## 9. Powiązania

- `../propagacja-porazki.md` — reguły operacyjne (STOP/CONTINUE).
- `../takeover.md` — szczebel poprzedzający propagację.
- `../exit-states.md` — STAN 3 (STOP) i oś STAN 1/2 + wątek STAN 3 (miękka).
- `../tools/danaco-tool-orchestrator-checkpoint.md` — eskalacja przy wątpliwości.
- `orchestrator-overview.md` — kontekst całości.
- `../../contracts/danaco-contract-orchestrator.md` — SEKCJA 1 (PROPAGACJA PORAŻKI).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
