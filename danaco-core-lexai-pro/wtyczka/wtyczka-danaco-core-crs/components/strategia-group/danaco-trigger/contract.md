---
name: danaco-trigger-contract
description: >-
  Kontrakt wywołania komponentu danaco-trigger — moduł M3 (z M5) etapu danaco-strategia.
  Spośród kandydatów na linię wybiera 1–2 linie wiodące formułą ważonej siły
  S = 0.4·min(ogniwa) + 0.6·EV, szereguje linie zapasowe i izoluje argumentację ewentualną
  od próbnego sądu. Wywołujący: danaco-agent-strategia (krok M3). Bramki własne:
  7 (spójność i siła linii), 9 (synteza). Inwariant: P8 (S), R7 (ranking), R5 (WYCOFANIE
  w delta), izolacja WEJŚCIA A.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania komponentu `danaco-trigger`

> Kontrakt **WYWOŁANIA komponentu**. Etapowy: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md).

---

## 2. Warunek aktywacji — BIEG BAZOWY i DELTA

```
BIEG BAZOWY:
    AKTYWACJA: ZAWSZE (po M2 armata).
    WARUNEK WEJŚCIA: vault.ratio.kandydaci_linia[] != null + armata (M2) + kontrargumentacja (M1).

DELTA:
    AKTYWACJA: ZAWSZE.
    ZADANIE: recalc S wszystkich kandydatów wobec nowych faktów.
    IF nowa linia zapasowa przewyższa wiodącą → KORYGUJ (zmiana linii wiodącej).
    IF nowy fakt rujnuje fundament linii (np. prejudykat przesądzający przegraną) → WYCOFANIE (R5).
    Klasa C: DODATKOWY — nowa linia per zaskarżenie obok strategii głównej.
```

---

## 3. Kontrakt I/O

### WEJŚCIE (READ)

| Źródło | Klucz | Wymagalność |
|---|---|---|
| `vault.ratio` | `kandydaci_linia[]` | **wymagane** (bez kandydatów nie ma czego rankować) |
| `danaco-armata` (M2) | `armata` | wymagane (ocena ogniwa „cios") |
| `danaco-contra` (M1) | `kontrargumentacja` | wymagane (ryzyka ripost → ogniwa obronne) |
| `vault.ratio` | `orzecznictwo` | wymagane (autorytety wspierające ogniwa) |

### WYJŚCIE (WRITE → `danaco-agent-vault`, sekcja `strategia`)

```
linia_wiodaca:  [ { id, teza, id_kotwicy, ogniwa[], model_sily{min_ogniwa,geom_EV,S},
                    ogniwo_najslabsze, uzasadnienie } ]   # 1–2  [READ przez sad]
linie_zapasowe: [ { id, id_kotwicy, teza, S, uzasadnienie } ]   # PETL WARIANT A (NIE do sad)
ewentualne:     [ { id_kotwicy, opis } ]                        # pismo, NIE do sad
```

> **Izolacja egzekwowana na poziomie zapisu:** `linie_zapasowe` i `ewentualne` zapisywane tak, by interfejs sad ich nie widział (av-strategia §5) — twardy kontrakt, nie konwencja.

---

## 4. Bramki per-modułowe

| Bramka | Warunek PASS | Status przy niespełnieniu |
|---|---|---|
| **7** | każda linia wiodąca ma `ogniwa[]` i `model_sily` z S **wyprowadzonym** (P8); 1–2 linie; uzasadnienie wyboru obecne; izolacja zachowana | **FAIL** → retry agenta ×3 → takeover CHIRURGICZNY (STAN 2). NIGDY POMINIĘTA (selekcja = sedno etapu) |
| **9** | synteza: linia wiodąca spójna z armatą (M2) i prognozą (M4) | korekta syntezy |

Narzędzie: `danaco-tool-gate-audyt`. Status: PASS / FAIL (retry ×3) / POMINIĘTA.

---

## 5. Narzędzia

| Narzędzie | Tryb | Cel |
|---|---|---|
| `danaco-tool-orchestrator-armata` | ANALIZA — `RANKING_ZAPASOWE`/`OCENA_ARMATY` | S per linia + ranking + R7 korekta kontekstowa |
| `danaco-tool-gate-audyt` | bramki 7, 9 | spójność/siła linii + synteza |
| `danaco-tool-sprawa-zapisz` | WRITE | utrwalenie decyzji selekcyjnej |

---

## 6. Zależności

```
W GÓRĘ:  ratio (kandydaci) + armata (M2) + contra (M1)
W DÓŁ:   linia_wiodaca → danaco-prognoza (bazowa szansa scenariusza) + danaco-agent-sad (WEJŚCIE A)
         linie_zapasowe → rezerwa PETL WARIANT A
SPRZĘŻENIE: po 3×FAIL w sad — WARIANT A (zapasowa, jeśli S_zap > S_wiod) vs WARIANT B (przepuść+checkpoint)
```

---

## 7. Błędy i przypadki brzegowe

| Sytuacja | Reakcja |
|---|---|
| >2 linie „wiodące" | FAIL bramki 7 — brak decyzji; nadmiarowe → zapasowe |
| S wpisane ręcznie bez pokrycia w ogniwach | FAIL bramki 7 (S musi być wyprowadzona z P8) |
| `ewentualne` przeciekają do interfejsu sad | naruszenie izolacji — błąd kontraktu av-strategia §5 |
| Po 3×FAIL: S_zapasowa = S_wiodaca (remis) | WARIANT B (przepuść z checkpointem), NIE podmiana |
| Fundament linii zrujnowany (delta) | WYCOFANIE (R5 — 5. tryb delty) |
| 3× FAIL bramki 7 | takeover CHIRURGICZNY → STAN 2 |

---

## 8. Powiązania

- SKILL: [`SKILL.md`](SKILL.md) · Moduł: [`../../../stages/strategia/modules/danaco-mod-trigger.md`](../../../stages/strategia/modules/danaco-mod-trigger.md)
- Kontrakt etapu: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md)
- Narzędzie S: [`../../../orchestrator/tools/danaco-tool-orchestrator-armata.md`](../../../orchestrator/tools/danaco-tool-orchestrator-armata.md)
- Gate: [`../../../orchestrator/gate-system.md`](../../../orchestrator/gate-system.md) · Takeover: [`../../../orchestrator/takeover.md`](../../../orchestrator/takeover.md)
- Poprzedni: [`../danaco-armata/contract.md`](../danaco-armata/contract.md) · Następny: [`../danaco-prognoza/contract.md`](../danaco-prognoza/contract.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
