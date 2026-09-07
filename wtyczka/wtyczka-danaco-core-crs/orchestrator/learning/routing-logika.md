---
name: routing-logika
description: >-
  Dokument metodyczny warstwy learning: uczy jak myśleć o routingu jak prawnik
  prowadzący sprawę, nie tylko jakie są reguły. Wyjaśnia trzy ścieżki
  bazowa/delta/etap jako sytuacje życiowe kancelarii, kolejność warunków (etap >
  pusty vault > istniejąca analiza), granicę bazowa-delta przy
  ukończone_etapy=0, szerokie rozpoznanie zapalnika przy deterministycznej
  odpowiedzi (pełny re-run), klasy A-E jako fokus, twardy warunek powrotu do
  akt R6 z gradacją G1-G3, wzorce, kontrprzykłady, diagram mentalny.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Metodyka Routingu (learning)

## 1. Po co ten dokument

`routing.md` opisuje *co* robi routing (reguły, kolejność, ścieżki). Ten plik uczy *jak
myśleć* o routingu jak prawnik prowadzący — dlaczego rozróżnienie bieg bazowy/delta/etap jest
głębokie, jakie pułapki czyhają, jak rozpoznać zapalnik i kiedy wracać do akt.

---

## 2. Trzy ścieżki to trzy sytuacje życiowe kancelarii

| Ścieżka | Sytuacja realna | Pytanie prawnika |
|---|---|---|
| **BAZOWA** | przyjęcie nowej sprawy | „Od czego zacząć? Właściwość, terminy, linia, pismo wszczynające." |
| **DELTA** | coś nowego w sprawie w toku | „Co się zmieniło i jaką czynność procesową to wymusza?" |
| **ETAP** | weryfikacja/serwis jednego fragmentu | „Sprawdźmy tylko subsumpcję, reszta zostaje." |

Routing nie jest „techniczną dyspozycją" — to **rozpoznanie sytuacji procesowej**. Błędne
rozpoznanie (np. potraktowanie nowej sprawy jako delty) zburzyłoby cały dalszy tok.

---

## 3. Dlaczego kolejność warunków jest sztywna

```
1. "etap:" w prompcie?        → ETAP   (jawna intencja operatora — najwyższy priorytet)
2. vault pusty / etapy=0?     → BAZOWA (nie ma od czego liczyć delty)
3. vault niepusty, etapy≥1?   → DELTA  (jest istniejąca analiza do zróżnicowania)
```

**Wzorzec rozumowania:** intencja człowieka (parametr `etap:`) bije stan automatu. Jeśli
operator świadomie żąda jednego etapu, system nie „domyśla się lepiej". Dopiero przy braku
jawnej intencji rozstrzyga stan repo. To prawnicza zasada prymatu woli mocodawcy nad
automatyzmem.

**Pułapka odwrócenia:** gdyby najpierw sprawdzać stan vault, żądanie „etap: ratio" przy
pełnym vault uruchomiłoby deltę całej sprawy — wbrew intencji operatora, który chciał
tylko serwisu ratio.

---

## 4. Bieg bazowy vs delta — subtelna granica

Najczęstszy błąd: „skoro vault istnieje, to delta". **Nie zawsze.** Delta wymaga
*ukończonej analizy*, którą można zróżnicować (`sprawa-diff`). Jeśli vault istnieje, lecz
`ukończone_etapy = 0` (sprawa zainicjowana, nigdy nieanalizowana), to **BIEG BAZOWY** — nie ma od
czego liczyć delty.

```
Test mentalny:
  „Czy istnieje POPRZEDNI, UKOŃCZONY stan analizy, względem którego liczę różnicę?"
     TAK → delta.   NIE → bieg bazowy.
```

---

## 5. Zapalnik — rozpoznanie szerokie, odpowiedź deterministyczna

Sednem delty jest **zapalnik** — cokolwiek nowego wymagającego czynności procesowej.
Kluczowa zasada:

```
DETERMINIZM jest w ODPOWIEDZI (zawsze pełny re-run, stała struktura),
NIE w WYZWALACZU (rozpoznanie szerokie, nieenumeratywne).
```

**Dlaczego szeroko:** życie procesowe jest nieprzewidywalne — nowy dowód, postanowienie
sądu, bezczynność, wątek równoległy, albo coś, czego żadna lista nie przewidziała. Zamknięta
taksonomia przegapiłaby przypadki spoza listy. Klasy A–E to *przykłady i parametry fokusu*,
nie krata, w którą trzeba wcisnąć każdą sytuację.

**Dlaczego odpowiedź deterministyczna:** mimo szerokiego wyzwalacza, reakcja jest zawsze
ta sama struktura — pełny re-run wszystkich etapów w świetle zapalnika. To gwarantuje, że
żaden etap nie zostanie pominięty „bo zapalnik wydawał się dotyczyć tylko jednego".

### Klasy jako parametr fokusu (nie zakres etapów)

```
KLASA A (nowy dowód)        → cel: PRZECIWNIK   → KORYGUJ/UZUPEŁNIJ
KLASA B (nowa argumentacja) → cel: PRZECIWNIK   → KORYGUJ/UZUPEŁNIJ
KLASA C (niekorzystny wyrok)→ cel: SĄD          → DODATKOWY (zaskarżenie, pion)
KLASA D (wątek równoległy)  → cel: PRZECIWNIK+zawisłość → DODATKOWY
KLASA E (stagnacja)         → cel: SĄD/ORGAN     → DODATKOWY (przewlekłość/bezczynność)
```

Klasa mówi agentom *na co celować* (fokus adwersaryjny) i *jak integrować wynik* (tryb),
ale NIGDY *które etapy* — zawsze wszystkie.

---

## 6. Twardy warunek powrotu do akt (R6) — jak myśleć

Po rozpoznaniu zapalnika orchestrator decyduje: czy wystarczy vault + streszczenia, czy
trzeba **wrócić do surowych akt**?

```
v2 TRÓJSTANOWY (domniemanie FALSE):
  FALSE     → start od vault + streszczenia (akta nie potrzebne)
  UNCERTAIN → shallow-scan → IF pokrycie OK: FALSE; IF brak: TRUE
  TRUE      → obligatoryjny powrót, gradacja G1/G2/G3:
                G1 skan nagłówkowy
                G2 selektywne dokumenty
                G3 pełna analiza akt
              klasa C (niekorzystny wyrok): ZAWSZE G3
```

**Metodyka:** powrót do akt jest kosztowny (czas, ryzyko przeoczenia), więc domniemanie
brzmi FALSE — startuj od streszczeń, jeśli pokrywają zapalnik. Ale gdy zapalnik dotyka
materiału spoza streszczeń (np. niekorzystny wyrok — klasa C), pełna analiza akt (G3) jest
obowiązkowa: zaskarżenie wyroku wymaga znajomości całości materiału, nie skrótu.

**Filtr relacyjny przed testem:** korelacja zapalnika z `danaco-index` rozstrzyga, czy
wystarczy shallow-scan (powierzchowny) czy full-scan (pełny). To oszczędza pracę, gdy
zapalnik dotyczy wąskiego, dobrze udokumentowanego fragmentu.

---

## 7. Wzorce i kontrprzykłady

**Wzorzec 1 — klasa C zawsze G3:**
```
Przyszło postanowienie odmowne. Pokusa: „to drobna korekta, G1 wystarczy".
Błąd. Klasa C = zaskarżenie = trzeba znać całość materiału (zarzuty apelacyjne
muszą być osadzone w pełnych aktach). Zawsze G3. Oryginał (linia vs przeciwnik)
UTRZYMAJ jako zgodny + NOWA sekcja zaskarżeniowa (wątek pionowy).
```

**Wzorzec 2 — wątek równoległy (klasa D):**
```
Wpłynęło powiązane postępowanie. To nie zmienia osi głównej (linia vs przeciwnik
zostaje UTRZYMANA) — to DODATKOWY wątek (zawisłość/res iudicata). Pełny re-run, ale
oryginał nienaruszony, nowa sekcja vault.[etap]_dodatkowy.
```

**Kontrprzykład — błędne zawężenie:**
```
Zapalnik: nowy dowód dotyczący jednego faktu. Pokusa: „przeanalizuj tylko akta,
reszta bez zmian". Błąd — determinizm odpowiedzi wymaga PEŁNEGO re-runu: nowy
dowód może zmienić subsumpcję (ratio), linię (strategia), a nawet wytrzymałość
w pętli sad. Zawsze wszystkie etapy w świetle zapalnika.
```

---

## 8. Diagram mentalny routingu

```
   „Co mam przed sobą?"
            │
   ┌────────┼─────────────────────────────┐
   ▼        ▼                              ▼
żądanie    nowa sprawa                   sprawa w toku
etapu      (brak ukończonej analizy)     + coś nowego
   │        │                              │
   ▼        ▼                              ▼
ETAP      BAZOWA                         DELTA
serwis    pełna budowa od zera           rozpoznaj zapalnik (szeroko)
          case→…→redakcja                → klasa = fokus, nie zakres
                                         → R6: wracać do akt? (FALSE/UNCERTAIN/TRUE)
                                         → pełny re-run (determinizm odpowiedzi)
```

---

## 9. Powiązania

- `../routing.md` — reguły operacyjne routingu.
- `../tools/danaco-tool-orchestrator-router.md` — narzędzie dyspozycji.
- `../../stages/delta/twardy-warunek-akt.md` — pełna specyfikacja R6.
- `propagacja-porazki.md` — co po porażce etapu w wybranej ścieżce.
- `orchestrator-overview.md` — kontekst całości.
- `../../contracts/danaco-contract-orchestrator.md` — SEKCJA 1 (PIPELINE BAZOWY) i SEKCJA 4 (DELTA).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
