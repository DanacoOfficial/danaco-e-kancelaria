---
name: armata-metodyka
description: >-
  Dokument edukacyjny (learning) etapu strategia wykładający metodykę
  armaty: budowę jednego skupionego ciosu w fundament narracji przeciwnika
  zamiast rozproszenia na wiele argumentów. Wyjaśnia test punktu nośnego i
  różnicę wobec ogniwa najsłabszego, dwie ścieżki ataku (klasyczną przez
  normę-orzecznictwo-fakty-skutek oraz przez hipotezę obalającą
  wiarygodność P1), zasadę portfela główny plus rezerwowy R10
  armata-salwa, protokół prowenancji przed pętlą PETL oraz sprzężenie
  armaty z pętlą sad.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ④ — armata-metodyka: punkt nośny, dwie ścieżki, R10 salwa

> Cel: nauczyć agenta budowania **jednego skupionego ciosu** w fundament narracji przeciwnika — oraz rozróżniania ataku klasycznego od ataku przez obalenie wiarygodności (P1).

---

## 0. Teza dokumentu

Armata to **nie suma argumentów**, lecz jeden cios w punkt, którego upadek rozsadza całą narrację przeciwnika. Strateg-amator strzela dziesięć razy w różne miejsca i nie przebija żadnej ściany. Strateg-mistrz koncentruje całą siłę w **jeden punkt nośny** — i wali fundament. To zasada jednego ogniska.

---

## 1. Punkt nośny — co to jest i jak go znaleźć

Punkt nośny to **centralny** argument przeciwnika, na którym stoi reszta jego narracji. Nie peryferyjny, nie najsłabszy — **nośny**.

```
TEST PUNKTU NOŚNEGO:
  Dla każdego centralnego argumentu przeciwnika zapytaj:
    „Gdyby TEN argument upadł, czy narracja przeciwnika przetrwa?"
       → NIE  = punkt nośny (cel armaty)
       → TAK  = peryferia (nie marnuj na to ciosu głównego)
```

### Punkt nośny ≠ najsłabsze ogniwo

To częsta pomyłka. Najsłabsze ogniwo (`min`, formuła S) to **nasze** ryzyko. Punkt nośny to **fundament przeciwnika**. Atakujemy tam, gdzie upadek pociąga resztę — nawet jeśli przeciwnik to ogniwo dobrze broni. Cios w dobrze bronione, ale nośne ogniwo, jest skuteczniejszy niż cios w słabe, ale peryferyjne.

```
Narracja przeciwnika:
   [pełne niewykonanie] ◀── PUNKT NOŚNY (cała kara umowna stoi na tym)
        ├── [zwłoka zawiniona]      ← peryferia (stoi na punkcie nośnym)
        ├── [brak protokołu]        ← peryferia
        └── [żądanie pełnej kary]   ← skutek punktu nośnego

Obal „pełne niewykonanie" (dowód 90% wykonania) → cała kara upada → narracja się sypie.
```

---

## 2. Dwie ścieżki armaty

### ŚCIEŻKA 1 — atak przez punkt nośny (klasyczna)

Budujemy cios z czterech ogniw, każde z prowenancją:

```
NORMA:        przepis demolujący narrację + wykładnia + metryka temporalna
ORZECZNICTWO: precedens dokładnie na ten stan (pinpoint 1:1)
FAKTY:        materiał dowodowy przeczący punktowi nośnemu (pinpoint z W2 akta)
SKUTEK:       co dzieje się z linią przeciwnika po obaleniu tego ogniwa
```

### ŚCIEŻKA 2 — atak przez hipotezę obalającą wiarygodność (P1, cross-fact)

```
Wejście: vault.akta.hipotezy_niewiarygodnosci (produkt akta M4 — silnik korelacji faktów)
  Strategia NIE generuje hipotez — ODCZYTUJE najsilniejszą i robi z niej broń.

  [H] HIPOTEZA: „świadek X zeznał nieprawdę co do daty Y, bo dokument Z temu przeczy"
  [D] DOWODY:   ≥ 2 dowody obciążające z pinpointami (W2)
  [E] WNIOSEK:  procesowy — odrzucenie twierdzeń strony jako NIEWIARYGODNYCH
```

### Kiedy która ścieżka

```
IF hipoteza.sila_% > 60%  → ŚCIEŻKA 2 PRIORYTETOWA
IF hipoteza.sila_% ≤ 60%  → policz S dla OBU → wybierz wyższe S
```

> **Dlaczego ścieżka 2 bywa silniejsza (istota P1):** sąd rzadko zmienia wykładnię prawa pod wpływem strony, ale **regularnie odrzuca twierdzenia świadka/strony**, gdy wykaże się ich sprzeczność z dowodem z dokumentu (art. 233 § 1 KPC). Obalenie wiarygodności uderza w **fundament faktyczny** narracji, nie w jej nadbudowę prawną. Wiarygodność, raz podważona, kontaminuje **wszystkie** twierdzenia tego źródła — to efekt domina, którego atak prawny nie daje.

---

## 3. R10 — ARMATA-SALWA (portfel: główny + rezerwowy)

```
GŁÓWNY:    jeden punkt nośny, pełna siła w JEDNYM ognisku → trafia w OŚ pisma (WEJŚCIE A do sad)
REZERWOWY: 1–2 niezależne, w INNE ogniwo (różne podstawy normatywne)
           gotowe dla PETL WARIANT A (gdy główny 3×FAIL → linia zapasowa)
           rozwijane RÓWNOLEGLE, nie zamiast głównego

ZAKAZ ROZPRASZANIA:
  ciosy zbieżne tematycznie → SCAL w jeden mocniejszy
  rezerwowy ≠ dywersja: uderza w INNE ogniwo, nie duplikuje głównego
```

Napięcie do zrozumienia: **główny cios = JEDEN punkt** (zasada ogniska), ale rezerwowy **istnieje** (asekuracja na FAIL). To nie sprzeczność — rezerwowy nie strzela równocześnie z głównym, czeka w odwodzie.

---

## 4. Protokół prowenancji przed PETL (wykonuje ORCHESTRATOR)

```
Armata MUSI przejść bramki 3 i 8 ZANIM trafi do danaco-agent-sad:
  Bramka 3 (prowenancja): KAŻDY cytat = wywołanie LEX 1:1. Brak → BLOKADA STOP, armata nie wchodzi do PETL.
  Bramka 8 (wierność):    WSKAZUJE NORMĘ + POPIERA AUTORYTETEM. Format {norma: przepis+brzmienie, autorytet: sygn+teza+ratio}.
  Niezdanie → retry armaty (×2) → takeover CHIRURGICZNY (R2): orchestrator uzupełnia TYLKO brakujące prowenancje.
```

> Agent strategii **dostarcza** armatę; orchestrator **waliduje** ją (3+8) i dopiero PASS otwiera PETL. Prowenancja to nie biurokracja — cytat „z pamięci" w armacie obala wiarygodność całego pisma przed sądem, dlatego bramka 3 jest KRYTYCZNYM STOP.

---

## 5. Wzorzec i kontrprzykład

**Wzorzec (armata skupiona):**
> Punkt nośny przeciwnika: „pozwany w ogóle nie wykonał umowy". Cios (ŚCIEŻKA 1): NORMA art. 484 § 2 KC (miarkowanie) · ORZECZNICTWO SN sygn. … (miarkowanie przy wykonaniu częściowym, ratio: …) · FAKTY protokół DOC-004 k.31 (wykonanie 90%) · SKUTEK: upada podstawa pełnej kary, sąd miarkuje. S = 0.81. Rezerwowy: nadużycie prawa art. 5 KC (inne ogniwo).

**Kontrprzykład (rozproszenie):**
> Dziesięć drobnych zarzutów: zła data, literówka w wezwaniu, brak pieczęci, opóźniona faktura… Żaden nie wali fundamentu „niewykonania". Sąd odhacza je jako nieistotne i utrzymuje pełną karę. **Brak punktu nośnego = brak armaty.**

---

## 6. Sprzężenie z pętlą sad

```
armata → orchestrator (bramki 3+8) → sad (PETL WEJŚCIE A)
  werdykt BRONI SIĘ → linia idzie do redakcji
  werdykt UPADA (FAIL ≥80%) → orchestrator ujawnia tezę obalającą →
       strategia wzmacnia ZAATAKOWANE ogniwo (nie całość) → ponowny PETL (max ×3)
  3×FAIL → WARIANT A (rezerwowy/zapasowa, jeśli S ściśle większe) / B (przepuść) / C (takeover)
```

---

## 7. Powiązania

- Moduł: [`../modules/danaco-mod-armata.md`](../modules/danaco-mod-armata.md) (M2)
- Siła ciosu: [`model-sily-linii.md`](model-sily-linii.md) (P8) · Overview: [`strategia-overview.md`](strategia-overview.md)
- Źródło hipotez (P1): [`../../akta/`](../../akta/) (`hipotezy_niewiarygodnosci`) · Odbiorca: [`../../sad/`](../../sad/)
- R10 / takeover: [`../../../orchestrator/takeover.md`](../../../orchestrator/takeover.md) · Inwarianty: R10, P1, P8, R2

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
