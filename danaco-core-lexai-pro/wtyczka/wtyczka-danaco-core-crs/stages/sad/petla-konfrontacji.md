---
name: petla-konfrontacji
description: >-
  Plik operacyjny opisujący przepływ pętli konfrontacji PETL trzykrotnej:
  schemat WEJŚCIA A (linia wiodąca i armata po przejściu bramek 3 i 8, R10
  armata-salwa) i WEJŚCIA B (teza obalająca agenta sad), zasady oceny
  binarnej orchestratora jako koniunkcji czterech kryteriów z progiem 80
  procent, trzy możliwe werdykty, scenariusze przejścia i niepowodzenia w
  iteracjach, trzy warianty po potrójnym niepowodzeniu oraz granicę wobec
  mechanizmu przejęcia i zachowanie pętli w trybie delta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Pętla Konfrontacji — PETL×3 (logika operacyjna)

> Plik operacyjny: definiuje przepływ WEJŚCIE A / WEJŚCIE B, ocenę binarną, werdykty, scenariusze PASS/FAIL i 3 warianty po 3×FAIL.
> Master zarządzający: [`../../contracts/danaco-contract-orchestrator.md`](../../contracts/danaco-contract-orchestrator.md) — SEKCJA 3.
> Warstwa learning (jak to rozumieć): [`learning/petla-konfrontacji.md`](learning/petla-konfrontacji.md).

---

## 0. Czym jest PETL

**PETL = Pętla Ewaluacji Tezy Linii** (max ×3 iteracje per linia). Orchestrator jest **TRZECIĄ, NIEZALEŻNĄ pozycją** — nie agentem, nie operatorem — i konfrontuje:
- `danaco-agent-strategia` (broni linii, WEJŚCIE A) z
- `danaco-agent-sad` (zadaje cios, WEJŚCIE B).

Pętla jest **jedynym mechanizmem w systemie zarządzanym przez orchestratora bezpośrednio** — agent sad dostarcza tezę i czeka; sterowanie iteracjami należy wyłącznie do arbitra.

---

## 1. Schemat pętli (ASCII)

```
                 ┌─────────────────────────────────────────────┐
                 │           ORCHESTRATOR (arbiter)            │
                 │   ocena binarna: ≥80% → FAIL / <80% → PASS  │
                 └───────────────┬─────────────────────────────┘
        WEJŚCIE A                │                WEJŚCIE B
   linia_wiodaca + armata ──────▶│◀────── teza obalająca (4 elem.)
   (po R10 ARMATA-SALWA)         │         (produkt danaco-agent-sad)
                                 ▼
                    ┌────────────────────────┐
            PASS ◀──┤  <80% przekonania?     ├──▶ FAIL (≥80%)
       (BRONI SIĘ)  └────────────────────────┘   (UPADA / DO PRZEBUDOWY)
            │                                          │
            ▼                                          ▼
        redakcja                  orchestrator UJAWNIA tezę → danaco-agent-strategia
                                  wzmacnia / przebudowuje → iteracja N+1 (max 3)
```

---

## 2. WEJŚCIE A — linia broniona (READ przez orchestratora, izolowane dla agenta)

```
Z danaco-vault/strategia (agent sad widzi WYŁĄCZNIE):
    linia_wiodaca:  [{id_kotwicy, S, uzasadnienie, ogniwo_najslabsze}]   — linia GŁÓWNA (nie ewentualna)
    armata:         {sciezka: 1|2, cios_glowny, podstawa, S_obliczona}

NIE:  linie_zapasowe / petitum_ewentualne / kontrargumentacja / prognoza / ugoda
      → orchestrator zapewnia izolację techniczną (patrz: learning/izolacja-linii.md).
```

## 3. WEJŚCIE B — cios (produkt agenta sad)

Produkt 2-modułowej pracy `danaco-agent-sad`: **teza obalająca 4-elementowa** (KONTRTEZA / OGNISKO / PODSTAWA / SKUTEK) — po przejściu self-testu koniunkcji (a)–(d) i bramek 3+8 podstawy.

## 4. R10 ARMATA-SALWA — warunek wejścia armaty do PETL

Armata z WEJŚCIA A musi przejść bramki **PRZED** wejściem do PETL — nie po:

| Bramka | Warunek | Niezdanie |
|---|---|---|
| **3** (prowenancja) | Każdy cytat armaty = `danaco-tool-lex-wiernosc` 1:1 z pinpointem | BLOKADA STOP |
| **8** (wierność) | Most arg.: WSKAZUJE NORMĘ + POPIERA AUTORYTETEM | BLOKADA STOP |

```
Niezdanie → retry armaty (max ×2) → po ×2: takeover chirurgiczny armaty (R2).
Armata bez prowenancji NIE wchodzi do PETL — STOP przed przekazaniem agentowi sad.
```

> Egzekutorem 3+8 jest **orchestrator** (nie agent sad). Agent sad otrzymuje armatę dopiero po PASS tych bramek.

---

## 5. Ocena binarna (kompetencja WYŁĄCZNA orchestratora)

```
≥ 80% przekonania orchestratora, że linia wiodąca PRZEGRA procesowo → FAIL
< 80% → PASS   (PASS = nie-FAIL; brak osobnego progu PASS)

80% = KONIUNKCJA kryteriów (a)–(d) — P7 — NIE ich średnia:
  (a) SPECYFICZNOŚĆ:        cios wskazuje KONKRETNE ogniwo osi (nie linię ogólnie)
  (b) PODSTAWA NORMATYWNA:  norma/orzeczenie ma zastosowanie per TEN stan faktyczny (bramki 3+8)
  (c) FAKTYCZNA TRAFNOŚĆ:   ognisko jest rzeczywiście słabym miejscem linii (nie peryferią)
  (d) SKUTECZNOŚĆ PROC.:    sąd/strona mogłyby realistycznie zastosować ten cios

IF (a) AND (b) AND (c) AND (d) = TRUE → cios przebija → FAIL (≥80% możliwe)
IF którekolwiek = FALSE → cios NIE przebija → BRONI SIĘ
```

> **Dlaczego koniunkcja, nie średnia (P7).** Cios z trzema mocnymi kryteriami i jednym zerowym jest *bezwartościowy* — przeciwnik uderzy w to jedno zero. Średnia (np. 0.75) zamaskowałaby fatalną lukę; koniunkcja ją obnaża. Por. [`learning/petla-konfrontacji.md`](learning/petla-konfrontacji.md) §3.

---

## 6. Werdykty (3 stany — zapisywane w vault-sad)

| Werdykt | Znaczenie | Reakcja strategii |
|---|---|---|
| **BRONI SIĘ** | Cios nie przebija; linia wytrzymuje; PASS możliwy | — (linia kontynuuje do redakcji) |
| **UPADA** | Cios dosięga punktu nośnego (≥80% = koniunkcja a–d) | Wzmocnij **WYŁĄCZNIE** zaatakowane ogniwo (interwencja minimalna, chirurgiczna) |
| **DO PRZEBUDOWY** | Cios ujawnia wadę **architektoniczną** linii | Przebuduj STRUKTURĘ linii (zmiana kotwicy/normy/podejścia — wzmocnienie ogniwa nie wystarczy) |

---

## 7. Scenariusze

### PASS (iteracja 1/2/3 — werdykt BRONI SIĘ)

```
→ orchestrator APPEND do vault-sad: {teza, werdykt: BRONI SIĘ, przekonanie_%, kryteria, timestamp}
→ PROOF PRZEJŚCIA: werdykt BRONI SIĘ + proof_iteracji w vault-sad
→ danaco-tool-orchestrator-log(SAD PASS, iteracja N, przekonanie_%)
→ orchestrator inicjuje danaco-agent-redakcja

STOP KONSULTACYJNY — AKTYWNY NAWET PRZY PASS:
    IF orchestrator posiada realnie LEPSZY koncept argumentacyjny (mimo PASS):
        → danaco-tool-orchestrator-checkpoint → Danaco Chat → operator
        → operator: kontynuuj z aktualną linią / rerun z nowym konceptem
    Cel: PASS nie blokuje LEPSZEGO pisma, jeśli orchestrator widzi silniejszą drogę.
```

### FAIL — iteracja 1 lub 2 (werdykt UPADA / DO PRZEBUDOWY)

```
→ orchestrator APPEND do vault-sad: {teza, werdykt, przekonanie_%, ognisko, timestamp}
→ UJAWNIENIE TEZY: orchestrator ujawnia tezę danaco-agent-strategia
    (jedyny moment, gdy agent_strategia widzi tezę obalającą;
     NIE ujawnia agentowi sad — sad nie dostaje feedbacku bezpośrednio)
→ strategia: UPADA → wzmacnia ogniwo / DO PRZEBUDOWY → przebudowuje linię
→ orchestrator inicjuje iterację N+1 z linią_wzmocnioną
```

### 3×FAIL — trzy warianty

```
WARIANT A — linia zapasowa dostępna AND silniejsza:
    → nowy cykl PETL dla linii zapasowej (iteracja_zap_1..3)
    → PASS → redakcja (brief: "linia zmieniona po 3×FAIL: [nazwa zapasowej]")
    → 3×FAIL zapasowej → WARIANT B

WARIANT B — brak lepszej linii → PRZEPUŚĆ:
    → vault flag: "3×FAIL — linia_ryzykowna = true"
    → checkpoint operatora → redakcja z adnotacją "3×FAIL — ryzyko procesowe"
    → danaco-log: PETL_3xFAIL_PRZEPUSC

WARIANT C — STOP KONSULTACYJNY:
    → żadna linia nie przechodzi AND orchestrator widzi problem fundamentalny
      (zły reżim / błąd formalny / brak podstaw) → Danaco Chat z operatorem
```

---

## 8. Granica terminologiczna — PETL ≠ takeover (R2)

```
3-strike / takeover (R2)  = porażka WYKONANIA agenta (3× nie zdał bramek 7/9)
                            → orchestrator PRZEJMUJE ROLĘ agenta (chirurgicznie). Wynik = STAN 2.

Pętla sad (PETL)          = linia dobrze zbudowana, lecz PRZEGRYWA MERYTORYCZNIE
                            → strategia WZMACNIA linię. NIGDY przejęcie etapu.
```

Oba mechanizmy mają „×3" i „FAIL", lecz to **dwa różne mechanizmy o różnych celach**. Mylenie ich rozstraja architekturę.

---

## 9. Pętla w delcie

- **Linia UTRZYMAJ** (strategia-delta) AND nowe okoliczności nie dotykają fundamentu → **bez nowej pętli** (poprzednia konfrontacja aktualna).
- **Linia ZMIENIONA / klasa C** → nowa seria `iteracja_delta_N` (APPEND), pełna PETL×3 dla nowej/zmienionej linii. Klasa C: cios = REPLIKA SĄDU II INSTANCJI (symulacja sądu broniącego wyroku). Szczegóły: [`../delta/sad-jako-adwersarz.md`](../delta/sad-jako-adwersarz.md).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
