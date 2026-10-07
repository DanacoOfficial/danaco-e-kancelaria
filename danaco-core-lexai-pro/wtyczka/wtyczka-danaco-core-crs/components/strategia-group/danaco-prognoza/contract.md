---
name: danaco-prognoza-contract
description: >-
  Kontrakt wywołania komponentu danaco-prognoza — moduł M4 (z M5) etapu danaco-strategia.
  Buduje trzy scenariusze procesowe (optymistyczny/bazowy/pesymistyczny) z wartością
  oczekiwaną i obligatoryjnym profilem ryzyka ogona (R4: max strata, prawdopodobieństwo
  ruiny, koszty przeciwnika). Wywołujący: danaco-agent-strategia (skill domenowy, krok M4).
  Bramka własna: 9 (werdykt zbiorczy — prognoza kompletna; R4 obowiązkowy). Inwariant:
  R4 RYZYKO-OGONA (obowiązkowy), art. 98 KPC (koszty).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania komponentu `danaco-prognoza`

> Kontrakt **WYWOŁANIA komponentu**. Etapowy: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md).

---

## 2. Warunek aktywacji — BIEG BAZOWY i DELTA

```
BIEG BAZOWY:
    AKTYWACJA: ZAWSZE (po M3 trigger).
    WARUNEK WEJŚCIA: linia_wiodaca (M3) + vault.case.koszty + armata (M2) + kontrargumentacja (M1).

DELTA:
    AKTYWACJA: ZAWSZE.
    ZADANIE: recalc szans scenariuszy + profilu ogona (R4 ponownie) wobec nowych faktów.
    Klasa C (niekorzystny wyrok): prognoza per zaskarżenie:
        utrzymanie wyroku / zmiana / uchylenie i przekazanie;
        czas II instancji + ryzyko kosztowe II instancji;
        interes klienta = czas × koszty × szansa wygranej.
    Wynik: KORYGUJ (nowe szanse/ogon) lub DODATKOWY (prognoza per środek zaskarżenia).
```

---

## 3. Kontrakt I/O

### WEJŚCIE (READ)

| Źródło | Klucz | Wymagalność |
|---|---|---|
| `vault.case` | `koszty` | **wymagane** (READ, NIE recalc) |
| `danaco-trigger` (M3) | `linia_wiodaca` | wymagane (bazowa szansa) |
| `danaco-contra` (M1) | `kontrargumentacja` | wymagane (scenariusz pesymistyczny) |
| `danaco-armata` (M2) | `armata` | wymagane (scenariusz optymistyczny) |
| operator | `próg_klienta` | opcjonalne (default 3 × EV) |

### WYJŚCIE (WRITE → `danaco-agent-vault`, sekcja `strategia`, klucz `prognoza`)

```
prognoza: {
    scenariusze: [ { wariant: opt|baz|pes, opis, p, wynik_pln } ],   # Σp = 1.0
    EV: kwota,
    ryzyko_ogona: { max_strata, p_ruina, koszty_ogon },              # R4 obowiązkowy
    prog_ugodowy: kwota,                                             # zasila M5
    adnotacja_ogona: "WYSOKI PRÓG RYZYKA OGONA — rekomendacja ugody" | null
}
```

---

## 4. Bramki per-modułowe

| Bramka | Warunek PASS | Status przy niespełnieniu |
|---|---|---|
| **9** | 3 scenariusze; Σp = 1.0; `ryzyko_ogona` kompletne (max_strata, p_ruina, koszty_ogon); decyzja twarda zastosowana | **FAIL** — **R4 obowiązkowy**; prognoza bez profilu ogona = FAIL. NIGDY POMINIĘTA. Retry ×3 → takeover (STAN 2) |

Narzędzie: `danaco-tool-gate-audyt`. Status: PASS / FAIL (retry ×3) / POMINIĘTA.

---

## 5. Narzędzia

| Narzędzie | Tryb | Cel |
|---|---|---|
| `danaco-tool-prognoza` | ANALIZA | EV + profil ryzyka ogona (R4) |
| `danaco-tool-sprawa-projekcja` | READ | projekcja wartości sprawy (do scenariuszy) |
| `danaco-tool-gate-audyt` | bramka 9 | werdykt zbiorczy — prognoza kompletna |

---

## 6. Zależności

```
W GÓRĘ:  trigger (linia) + contra (M1) + armata (M2) + case (koszty)
W DÓŁ:   prog_ugodowy + ryzyko_ogona + adnotacja_ogona → danaco-ugoda (widełki + BATNA)
         + wkład memorandum strategicznego (PDF, STAN 1)
UWAGA:   koszty READ z case — NIE ponowne wywołanie kalkulatora kosztów
```

---

## 7. Błędy i przypadki brzegowe

| Sytuacja | Reakcja |
|---|---|
| Σp ≠ 1.0 | błąd kalkulacji EV — FAIL bramki 9 |
| `max_strata` bez kosztów przeciwnika | błąd art. 98 KPC — niedoszacowanie ogona; korekta |
| Brak profilu ogona | **FAIL bramki 9** (R4 obowiązkowy) |
| Przeciwnik bez majątku | dopisz `ryzyko_nieegzekwowalnosci` do warunków scenariusza |
| EV dodatni + p_ruina > 30% + max_strata > próg | adnotacja ogona OBLIGATORYJNA (rekomendacja ugody mimo dodatniego EV) |
| 3× FAIL bramki 9 | takeover CHIRURGICZNY → STAN 2 |

---

## 8. Powiązania

- SKILL: [`SKILL.md`](SKILL.md) · Moduł: [`../../../stages/strategia/modules/danaco-mod-prognoza.md`](../../../stages/strategia/modules/danaco-mod-prognoza.md)
- Kontrakt etapu: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md)
- Gate: [`../../../orchestrator/gate-system.md`](../../../orchestrator/gate-system.md) · Takeover: [`../../../orchestrator/takeover.md`](../../../orchestrator/takeover.md)
- Poprzedni: [`../danaco-trigger/contract.md`](../danaco-trigger/contract.md) · Następny: [`../danaco-ugoda/contract.md`](../danaco-ugoda/contract.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
