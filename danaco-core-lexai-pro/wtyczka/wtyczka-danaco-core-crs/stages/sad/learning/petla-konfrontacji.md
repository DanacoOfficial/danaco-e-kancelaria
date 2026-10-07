---
name: petla-konfrontacji
description: >-
  Dokument edukacyjny (learning trzeci) etapu sąd tłumaczący logikę pętli
  PETL trzykrotnej: dlaczego ocena orchestratora jest binarna z progiem 80
  procent, dlaczego kryteria a-d łączy koniunkcja a nie średnia, oraz jak
  interpretować trzy możliwe werdykty (broni się, upada, do przebudowy).
  Omawia pełny cykl trzech iteracji z wariantami po potrójnym niepowodzeniu,
  stop konsultacyjny aktywny nawet przy przejściu oraz granicę pojęciową
  między pętlą PETL a mechanizmem przejęcia chirurgicznego.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ③ — Pętla konfrontacji (logika PASS/FAIL, warunki terminalne, ×3)

> Cel pliku: nauczyć, **jak rozumieć i prowadzić pętlę PETL×3** — dlaczego ocena jest binarna, dlaczego koniunkcja a nie średnia, jak interpretować trzy werdykty, i czym PETL różni się od takeover.
> Plik operacyjny (przepływ): [`../petla-konfrontacji.md`](../petla-konfrontacji.md).

---

## 1. Dlaczego ocena jest BINARNA, nie skalarna

Na sali rozpraw nie ma „linii w 73% mocnej" — linia albo przekonuje sąd, albo nie. Stąd ocena sadu jest **binarna**:

```
≥ 80% przekonania orchestratora, że linia PRZEGRA procesowo → FAIL
< 80% → PASS  (PASS = po prostu nie-FAIL; NIE ma osobnego progu PASS)
```

Próg 80% to **wysoka poprzeczka dla FAIL** — celowo. Chcemy obalać linię tylko wtedy, gdy cios *naprawdę* przebija, nie przy każdej drobnej wątpliwości. Inaczej pętla nigdy by się nie zamknęła (zawsze da się coś podważyć na 30%). FAIL ma oznaczać: *„gdyby to powiedział przeciwnik na sali, mielibyśmy poważny problem"*.

---

## 2. Dlaczego orchestrator, nie agent, ocenia

```
       agent sad           orchestrator (arbiter)        agent strategia
       buduje cios   ──▶   ocenia binarnie ≥80%   ◀──    broni linii
       (WEJŚCIE B)         TRZECIA pozycja              (WEJŚCIE A)
```

Nikt nie jest bezstronnym sędzią własnego ciosu. Gdyby agent sad sam oceniał, miałby **konflikt interesów** w obie strony: albo zawyżyłby (by „wygrać"), albo zaniżyłby (by linia przeszła). Orchestrator jest **trzecią, niezależną pozycją** — nie agentem, nie operatorem — i to jego **wyłączna kompetencja**. Agent dostarcza tezę i czeka; nie steruje iteracjami.

---

## 3. Koniunkcja (a)–(d), NIE średnia (P7) — wykład

```
80% = (a) AND (b) AND (c) AND (d)        ← KONIUNKCJA
      NIE  ( a + b + c + d ) / 4         ← NIE średnia
```

**Dlaczego to ma kluczowe znaczenie.** Rozważ cios:

| Kryterium | Cios X |
|---|---|
| (a) specyficzność | 1.0 — precyzyjne ognisko |
| (b) podstawa normatywna | 1.0 — norma 1:1, idealna |
| (c) trafność faktyczna | 1.0 — ognisko realnie słabe |
| (d) skuteczność procesowa | **0.0** — sąd NIE może tego zastosować (np. zarzut prekludowany) |

```
Średnia:    (1 + 1 + 1 + 0) / 4 = 0.75  → wyglądałby na „prawie FAIL"
Koniunkcja: 1 AND 1 AND 1 AND 0 = FALSE → cios NIE przebija → BRONI SIĘ
```

Cios z jednym zerowym kryterium jest **bezwartościowy** — przeciwnik uderzy dokładnie w to zero („zarzut spóźniony, art. 205¹² KPC"). Średnia (0.75) **zamaskowałaby** fatalną lukę; koniunkcja ją **obnaża**. To sedno P7: **najsłabsze kryterium decyduje**, bo to w nie uderzy przeciwnik.

---

## 4. Trzy werdykty — jak je interpretować

| Werdykt | Diagnoza | Reakcja strategii | Głębokość interwencji |
|---|---|---|---|
| **BRONI SIĘ** | Cios nie przebija (<80%); linia wytrzymuje | — (linia → redakcja) | brak |
| **UPADA** | Cios dosięga punktu nośnego (≥80%, koniunkcja a–d) | Wzmocnij **WYŁĄCZNIE** zaatakowane ogniwo | minimalna (chirurgiczna) |
| **DO PRZEBUDOWY** | Cios ujawnia wadę **architektoniczną** linii | Przebuduj STRUKTURĘ (kotwica/norma/podejście) | głęboka (strukturalna) |

**UPADA vs DO PRZEBUDOWY — różnica praktyczna.** UPADA to „jedno ogniwo pękło, ale konstrukcja jest słuszna" → łata punktowa. DO PRZEBUDOWY to „cała oś stoi na błędnym założeniu" → wzmocnienie ogniwa nic nie da, bo problem leży w *fundamencie* (np. zły reżim odpowiedzialności, błędna kwalifikacja roszczenia). Mylenie ich prowadzi do *kosmetycznych poprawek linii, która i tak przegra*.

> **BRONI SIĘ ≠ linia optymalna.** Werdykt BRONI SIĘ oznacza tylko, że *ten cios* nie przebił — nie że linia jest najlepsza możliwa. Dlatego aktywny jest **STOP KONSULTACYJNY**: jeśli orchestrator widzi realnie lepszy koncept, kieruje sprawę do operatora **nawet przy PASS**.

---

## 5. Pełny cykl PETL×3 (warunki terminalne)

```
ITERACJA 1:  cios → ocena
   BRONI SIĘ → PASS → redakcja (+ ewentualny STOP KONSULTACYJNY)
   UPADA/PRZEBUDOWY → FAIL → ujawnienie tezy strategii → wzmocnienie → ITERACJA 2

ITERACJA 2:  (linia wzmocniona) cios → ocena
   BRONI SIĘ → PASS → redakcja
   FAIL → wzmocnienie → ITERACJA 3

ITERACJA 3:  (linia wzmocniona ponownie) cios → ocena
   BRONI SIĘ → PASS → redakcja
   FAIL → 3×FAIL → WARIANT A / B / C
```

### Trzy warianty po 3×FAIL

```
WARIANT A — linia zapasowa dostępna AND silniejsza:
    nowy cykl PETL dla linii zapasowej → PASS → redakcja ("linia zmieniona po 3×FAIL")
    3×FAIL zapasowej → WARIANT B

WARIANT B — brak lepszej linii → PRZEPUŚĆ:
    vault flag "linia_ryzykowna = true" → checkpoint operatora
    → redakcja z adnotacją "3×FAIL — ryzyko procesowe"  (danaco-log: PETL_3xFAIL_PRZEPUSC)

WARIANT C — STOP KONSULTACYJNY:
    żadna linia nie przechodzi AND problem fundamentalny (zły reżim / brak podstaw)
    → Danaco Chat z operatorem
```

> **Dlaczego max 3.** Po trzech nieudanych iteracjach problem jest *strukturalny*, nie iteracyjny — dalsze pętlenie to strata czasu i sygnał, że decyzję powinien podjąć operator (warianty B/C). Limit chroni przed nieskończonym wzmacnianiem linii, która z natury przegrywa.

---

## 6. GRANICA — PETL ≠ takeover (R2). Nie zlewać dwóch „×3"

To **najczęstsze źródło rozstrojenia architektury**. Oba mają „×3" i „FAIL", ale są to **dwa różne mechanizmy**:

| | PETL (pętla sad) | 3-strike / takeover (R2) |
|---|---|---|
| Co zawodzi | Linia **PRZEGRYWA MERYTORYCZNIE** | **WYKONANIE** agenta (nie zdał bramek 7/9) |
| Reakcja | Strategia **WZMACNIA linię** | Orchestrator **PRZEJMUJE ROLĘ agenta** |
| Kto działa | strategia + sad + orchestrator (arbiter) | orchestrator (chirurgicznie) |
| Wynik | nowa iteracja / warianty A/B/C | STAN 2 (orchestrator-za-agenta) |

```
PETL:     "cios dobry, linia słaba"  → napraw LINIĘ
takeover: "cios zły, agent nie potrafi" → napraw AGENTA (przejmij)
```

Mogą wystąpić **równolegle**: jeśli agent sad 3× nie potrafi zbudować poprawnego ciosu (bramki 7/9 FAIL), uruchamia się takeover *budowy ciosu* — niezależnie od tego, ile było iteracji PETL.

---

## 7. STOP KONSULTACYJNY — aktywny nawet przy PASS

```
IF orchestrator posiada realnie LEPSZY koncept (mimo BRONI SIĘ):
    → danaco-tool-orchestrator-checkpoint → Danaco Chat → operator
    → operator: kontynuuj z aktualną linią / rerun z nowym konceptem
Cel: PASS nie blokuje LEPSZEGO pisma.
```

To wyraz zasady: **system optymalizuje jakość pisma, nie tylko przejście bramki**. Orchestrator nie jest biernym licznikiem — gdy widzi silniejszą drogę, ma obowiązek ją zaproponować.

---

## Powiązania

- [`../petla-konfrontacji.md`](../petla-konfrontacji.md) — operacyjny przepływ pętli.
- [`struktura-ciosu.md`](struktura-ciosu.md) — co podlega ocenie (a)–(d).
- [`izolacja-linii.md`](izolacja-linii.md) · [`sad-overview.md`](sad-overview.md).
- [`../../../contracts/danaco-contract-orchestrator.md`](../../../contracts/danaco-contract-orchestrator.md) — SEKCJA 3 (zarządzanie pętlą).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
