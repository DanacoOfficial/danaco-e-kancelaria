---
name: zapalnik-otwarty
description: >-
  Dokument edukacyjny tłumaczący otwarty zapalnik delty przez przykłady, nie zamkniętą taksonomię:
  kluczowe pytanie brzmi, czy zdarzenie wymaga czynności procesowej, nie do której rubryki je
  przypisać. Przedstawia klasy A-E jako soczewki fokusu i celu adwersaryjnego (nowy materiał, nowa
  linia, niekorzystne rozstrzygnięcie sądu, wątek równoległy, stagnacja), tabelę rozpoznania zapalnika
  z przykładami oraz stagnację jako zapalnik, którego nikt nie zgłasza. Zamyka kontrprzykładami błędów.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# LEARNING ② — Zapalnik Otwarty: Przykłady, nie Taksonomia

> Powiązania: [`../zapalnik.md`](../zapalnik.md) · [`delta-overview.md`](delta-overview.md) · [`stagnacja-procesowa.md`](stagnacja-procesowa.md) · [`sad-jako-adwersarz.md`](sad-jako-adwersarz.md)

---

## 1. Sedno: nie klasyfikuj — rozpoznawaj

Zapalnik jest OTWARTY. Pytanie nie brzmi „do której z pięciu rubryk to wrzucić", lecz **„czy to
wymaga czynności procesowej?"**. Jeśli tak — to zapalnik, niezależnie od formy i tego, czy pasuje do
przykładu z listy.

> **Dlaczego to ważne.** Zamknięta taksonomia byłaby ślepa na zdarzenie spoza listy. Prawo procesowe
> generuje sytuacje nieprzewidywalne. Klasy A–E to **soczewki** (fokus, cel adwersaryjny, domyślny
> tryb), a nie szuflady, do których trzeba coś wcisnąć.

---

## 2. Klasy jako parametr fokusu (mapa myślenia)

```
Klasa A — nowy materiał faktyczny/dowodowy   → cel: PRZECIWNIK   → KORYGUJ/UZUPEŁNIJ
Klasa B — nowa linia (bez nowego dokumentu)  → cel: PRZECIWNIK   → KORYGUJ/UZUPEŁNIJ
Klasa C — niekorzystne rozstrzygnięcie sądu  → cel: SĄD          → DODATKOWY (pionowy)
Klasa D — wątek równoległy                   → cel: PRZECIWNIK+   → DODATKOWY (poziomy/pionowy)
                                               zawisłość/res iud.
Klasa E — stagnacja/bezczynność              → cel: SĄD/ORGAN     → DODATKOWY → skarga
Klasa … — cokolwiek innego                   → per sytuacja        → per sytuacja
```

> Klasa NIE zawęża etapów. Re-run jest ZAWSZE pełny. Klasa zmienia, **na kogo celujemy** i **jakiego
> trybu się spodziewamy** — nie **które** etapy uruchamiamy.

---

## 3. Trening rozpoznania — przykłady i właściwa reakcja

| Sytuacja z promptu | Zapalnik? | Klasa | Pierwsza myśl |
|---|---|---|---|
| „Przyszła replika przeciwnika" | TAK | A | nowe argumenty → ratio/strategia |
| „Klient przypomniał sobie o e-mailu z 2022" | TAK | A | nowy fakt → akta + twardy warunek |
| „Sąd oddalił nasz pozew" | TAK | C | SĄD = adwersarz → apelacja (DODATKOWY) |
| „Druga sprawa między stronami ruszyła" | TAK | D | zawisłość/res iudicata → DODATKOWY |
| „Od 8 miesięcy sąd nic nie robi" | TAK | E | stagnacja → skarga na przewlekłość |
| „Chcemy zmienić argumentację, bez nowych dok." | TAK | B | nowa linia → strategia |
| „Wyrok się uprawomocnił (korzystny)" | (moduł) | — | NIE re-run → klauzula/egzekucja (if/then) |

---

## 4. Stagnacja — zapalnik, którego nikt nie zgłasza

> Najtrudniejszy do dostrzeżenia: **brak** zdarzenia. Dlatego orchestrator testuje stagnację
> **proaktywnie** przy każdym wejściu w deltę (log → ostatnia czynność → próg). „Cisza" jest klasą E.
> Patrz: [`stagnacja-procesowa.md`](stagnacja-procesowa.md).

---

## 5. Kontrprzykłady

> **„To nie pasuje do żadnej klasy, więc to nie zapalnik."** BŁĄD — istnieje klasa OTWARTA („…").
> Brak dopasowania do A–E nie wyklucza zapalnika; pytaj o czynność procesową, nie o etykietę.

> **„Niekorzystny wyrok = klasa A (nowy dokument)."** BŁĄD — forma (dokument) myli. To klasa C: zmienia
> się CEL adwersaryjny (sąd), tryb (DODATKOWY pionowy), głębokość akt (G3 obligatoryjnie).

> **„Skoro klasa to tylko terminowy zapalnik, dotknę jedynie case."** BŁĄD — klasa to fokus, nie filtr
> etapów. Nowy termin może wymusić zmianę kolejności pism (strategia) i przyspieszenie redakcji.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
