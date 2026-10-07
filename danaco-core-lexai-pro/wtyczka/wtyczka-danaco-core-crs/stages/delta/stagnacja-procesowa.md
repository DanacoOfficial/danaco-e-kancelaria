---
name: stagnacja-procesowa
description: >-
  Opis stagnacji procesowej jako zapalnika nieoczywistego klasy E: brak czynności sądu lub organu
  przez nieuzasadniony czas, wykrywany proaktywnym testem stagnacji przy każdym wejściu w deltę (log,
  ostatnia czynność, próg), nawet bez zgłoszenia operatora. Przedstawia dobór środka wedle trybu
  postępowania (skarga na przewlekłość, ponaglenie KPA art. 37, skarga do WSA z PPSA art. 55), fokus
  re-runu delta na etap oraz relację do modułu terminów. Zamyka kontrprzykładami błędów biernego
  oczekiwania.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Stagnacja Procesowa — Zapalnik Nieoczywisty (Klasa E)

> Powiązania: [`SKILL.md`](SKILL.md) · [`zapalnik.md`](zapalnik.md) · [`sad-jako-adwersarz.md`](sad-jako-adwersarz.md) · [`pipeline-delta.md`](pipeline-delta.md) · [`conditional-modules/danaco-mod-delta-terminy.md`](conditional-modules/danaco-mod-delta-terminy.md) · [`learning/stagnacja-procesowa.md`](learning/stagnacja-procesowa.md)

---

## 1. Czym jest stagnacja

Stagnacja jest zapalnikiem **NIEOCZYWISTYM**: nie pochodzi z doręczonego pisma ani z rozstrzygnięcia
sądu, lecz z **BRAKU czynności** — z upływu czasu. Dlatego wymaga **osobnego mechanizmu rozpoznania**:
orchestrator wykrywa ją **testem stagnacji** (`danaco-tool-orchestrator-log` → ostatnia czynność i
data) przy **każdym** wejściu w deltę, nawet gdy operator nie zgłasza nowego zdarzenia.

```
Stagnacja = brak czynności sądu / organu przez NIEUZASADNIONY czas.
          = NOWA OKOLICZNOŚĆ wymagająca czynności procesowej.
          = klasa zapalnika E (cel adwersaryjny: SĄD / ORGAN; tryb: DODATKOWY → skarga).
```

---

## 2. Test stagnacji (kompetencja orchestratora)

```
danaco-tool-sprawa-projekcja  → aktualny vault (data ostatniej czynności w harmonogramie)
danaco-tool-orchestrator-log  → ostatnia czynność i jej data
  → obliczenie czasu bezczynności vs. PRÓG uzasadnionego oczekiwania (per tryb/etap)
  → IF próg przekroczony → zapalnik klasy E → re-run delta z fokusem stagnacji
```

> Test uruchamiany **proaktywnie** przy każdym wejściu w deltę — stagnacja bywa „cicha", nikt jej nie
> zgłasza. To jedyny zapalnik, który orchestrator może rozpoznać **bez** promptu operatora.

---

## 3. Etapy re-runu (fokus per etap)

| Etap | Fokus delta (stagnacja) |
|---|---|
| **case** | obliczenie czasu bezczynności; ustalenie właściwego trybu skargi (sądowy / administracyjny / sądowoadministracyjny) |
| **akta** | weryfikacja, czy w aktach nie ma czynności „ukrytej" (np. zawieszenie postępowania art. 174–177 KPC) usprawiedliwiającej zwłokę |
| **ratio** | podstawy: ustawa z 17.06.2004 / KPA art. 37 / PPSA art. 55 (dobór wg trybu); test „nieuzasadnionej zwłoki" |
| **strategia** | skarga na przewlekłość vs. ponaglenie vs. wniosek — który środek daje więcej i jest dopuszczalny w tym trybie |
| **sad** | test linii skargi: czy bezczynność jest „nieuzasadniona" w rozumieniu ustawy; ryzyko oddalenia skargi |
| **redakcja** | pismo: skarga na przewlekłość / ponaglenie / skarga na bezczynność do WSA |

---

## 4. Podstawy prawne (dobór wg trybu postępowania)

| Tryb | Podstawa | Środek |
|---|---|---|
| **Sądowy** (cywilny / karny) | Ustawa z 17.06.2004 o skardze na naruszenie prawa strony do rozpoznania sprawy bez nieuzasadnionej zwłoki | skarga na przewlekłość (do sądu przełożonego) |
| **Administracyjny** | KPA art. 37 | ponaglenie (do organu wyższego stopnia) |
| **Sądowoadministracyjny** | PPSA art. 55 (oraz art. 3 §2 pkt 8 PPSA — bezczynność) | skarga na bezczynność / przewlekłość do WSA |

```
Ustawa z 17.06.2004 — pełny tytuł: o skardze na naruszenie prawa strony do rozpoznania sprawy
  w postępowaniu przygotowawczym prowadzonym lub nadzorowanym przez prokuratora i postępowaniu
  sądowym bez nieuzasadnionej zwłoki.
```

> **Sekwencja w trybie administracyjnym/sądowoadministracyjnym:** ponaglenie (KPA art. 37) bywa
> **warunkiem** dopuszczalności skargi na bezczynność do WSA — orchestrator eskaluje wybór środka
> przez `danaco-tool-orchestrator-checkpoint`, gdy dopuszczalny jest więcej niż jeden.

> Wszystkie podstawy pobierane z bazy (`danaco-tool-lex-pakiet`) — **brzmienie z bazy, nie z pamięci**
> (bramka 3, prowenancja cytatu 1:1 z pinpointem).

---

## 5. Tryb wyniku i relacja do modułu warunkowego

```
TRYB WYNIKU: DODATKOWY (nowy wątek — skarga na przewlekłość), oryginał UTRZYMAJ.
RELACJA: stagnacja (klasa E) uruchamia PEŁNY re-run delta.
         Osobno działa danaco-mod-delta-terminy (if/then) — monitoring terminów procesowych.
         Moduł NIE zastępuje re-runu — biegnie OBOK (patrz conditional-modules/README.md).
```

---

## 6. Schemat decyzyjny

```
   każde wejście w deltę
          │
   TEST STAGNACJI (log → ostatnia czynność, data)
          │
   bezczynność > próg uzasadniony? ── NIE ──► brak zapalnika E (kontynuuj zwykłą deltę)
          │
         TAK
          ▼
   ustal TRYB postępowania (case)
          │
   ┌──────┼───────────────┬─────────────────────┐
   ▼      ▼               ▼                     ▼
 sądowy  administracyjny  sądowoadministracyjny  (mieszany → eskalacja checkpoint)
 ust.    KPA art.37       PPSA art.55
 2004    ponaglenie       skarga bezczynność
   │      │               │
   └──────┴───────┬───────┘
                  ▼
         re-run delta (fokus stagnacja) → skarga / ponaglenie (redakcja-delta)
```

---

## 7. LEARNING — jak myśleć o bezczynności

> **Wzorzec.** Brak ruchu to też zdarzenie. Prawnik nie czeka biernie — mierzy czas od ostatniej
> czynności i pyta: czy zwłoka jest **uzasadniona** (zawieszenie, oczekiwanie na opinię biegłego, na
> prawomocność w sprawie prejudycjalnej), czy **nieuzasadniona** (sąd „zapomniał" o sprawie)?

> **Kontrprzykład 1.** „Nic nie przyszło, więc nic nie robię". BŁĄD — to klasyczna stagnacja; bierność
> może oznaczać utratę szansy na przyspieszenie i nawet odpowiedzialność za niewykorzystanie środka.

> **Kontrprzykład 2.** „Bezczynność = od razu skarga na przewlekłość". UWAGA — najpierw sprawdź, czy
> zwłoka jest *nieuzasadniona* (etap sad: test) i czy nie zachodzi zawieszenie (etap akta). Skarga
> oczywiście bezzasadna naraża na koszty i osłabia pozycję.

> **Kontrprzykład 3.** „W postępowaniu administracyjnym od razu skarga do WSA". BŁĄD — często wymagane
> jest wcześniejsze **ponaglenie** (KPA art. 37) jako warunek dopuszczalności skargi na bezczynność.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
