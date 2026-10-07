---
name: danaco-zabezpieczenie-contract
description: >-
  Kontrakt wywołania komponentu danaco-zabezpieczenie [WARUNKOWY] — etap danaco-redakcja,
  moduł danaco-mod-zabezpieczenie (M4 z 6), wywoływany przez danaco-agent-redakcja w M4.
  Konstruuje wniosek o zabezpieczenie roszczenia na podstawie art. 730¹ KPC (obie przesłanki),
  art. 731 (zakaz zaspokojenia), art. 747 i art. 69 UKSC: uprawdopodobnienie, interes prawny,
  dobór sposobu i kalkulacja opłaty. Zasila bramki modułowe 1, 2 (KRYTYCZNE — w zakresie wniosku).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania komponentu: danaco-zabezpieczenie [WARUNKOWY]

> Alias kanonu: `contract`. Kontrakt **WYWOŁANIA** komponentu.
> Komponent: [`SKILL.md`](./SKILL.md) · Moduł: [`danaco-mod-zabezpieczenie` (M4)](../../../stages/redakcja/modules/danaco-mod-zabezpieczenie.md) · Kontrakt etapu: [`danaco-contract-redakcja`](../../../contracts/danaco-contract-redakcja.md)

---

## 2. Warunek aktywacji — BIEG BAZOWY / DELTA

```
BAZOWY: WARUNKOWY.
        AKTYWNY  ⟺ uprawdopodobnienie roszczenia + interes prawny mają oparcie w faktach konkretnych
        NIEAKTYWNY → bramki 1, 2 (w zakresie M4) POMINIĘTE z adnotacją
                     ("bramki 1,2 (M4) POMINIĘTE — brak wniosku o zabezpieczenie")
                     NIE symuluje PASS.

DELTA:  WARUNKOWY (delta-M4).
        AKTYWNY  ⟺ zapalnik wprowadza NOWE PRZESŁANKI zabezpieczenia (np. dłużnik zbywa majątek)
        NIEAKTYWNY → POMINIĘTY
        Por. stages/delta/conditional-modules/danaco-mod-delta-zabezpieczenie.md
```

---

## 3. Kontrakt I/O

### Wejście (precondition)

| Wymóg | Źródło | Twardość |
|---|---|---|
| Dowody na uprawdopodobnienie + interes prawny | `vault.akta.mapa_dowodowa` | TWARDY — brak = nie da się uprawdopodobnić |
| Wartość roszczenia (opłata) | `vault.strategia` | TWARDY — kalkulacja art. 69 UKSC |
| Deadline wniosku | `vault.case.terminy` | TWARDY — bramka 1 |

### Wyjście (postcondition)

```
vault.redakcja.zabezpieczenie = {
  aktywny: true,
  uprawdopodobnienie: { fakty, dowody, pinpointy },
  interes_prawny: { ryzyko, fakty_konkretne, dowody },
  sposob: "art. 747 — [wybrany]",
  granica_zaspokojenia_zachowana: true,    // zdanie art. 731 obecne
  oplata: { kwota, podstawa: "art. 69 UKSC" }
}
```

Postcondition wymaga: obie przesłanki (art. 730¹) z pokryciem dowodowym **i** sposób (art. 747)
nieprzekraczający granicy art. 731 **i** zdanie art. 731 obecne **i** opłata skalkulowana.

---

## 4. Bramki per-modułowe

| Bramka | Warunek PASS | FAIL → | POMINIĘTA |
|---|---|---|---|
| **1** | termin wniosku o zabezpieczenie zachowany | korekta; eskalacja (R2) | **TAK**, gdy M4 nieaktywny — adnotacja, nie PASS |
| **2** | uprawdopodobnienie + interes prawny mają pokrycie dowodowe + pinpoint | uzupełnienie dowodów/pinpointów | **TAK**, gdy M4 nieaktywny — adnotacja |

> Bramki 1, 2 **w zakresie M4** dotyczą wyłącznie wniosku o zabezpieczenie. Bramki 1, 2 całego pisma
> pozostają aktywne w finale (inny zakres).

---

## 5. Zależności

```
WEJŚCIOWE:
  vault.akta.mapa_dowodowa → dowody (interes prawny + uprawdopodobnienie)
  vault.strategia          → wartość roszczenia (opłata)
  vault.case.terminy       → deadline (bramka 1)

WYJŚCIOWE:
  M5 (danaco-studio)       → wniosek wchodzi do petitum/uzasadnienia pisma
  bramki 1, 2              → termin + pokrycie przesłanek

NARZĘDZIA:
  danaco-tool-lex-szukaj    (READ)         — art. 730¹/731/747/753/754 KPC, art. 69 UKSC
  danaco-tool-lex-pakiet    (READ)         — orzecznictwo per sposób
  danaco-tool-lex-wiernosc  (READ)         — cytat 1:1 przepisów i orzeczeń
  danaco-tool-gate-audyt    (bramki 1, 2)  — termin wniosku + pokrycie przesłanek
```

---

## 6. Błędy i stany brzegowe

| Kod | Sytuacja | Reakcja |
|---|---|---|
| `BRAK_DOWODOW_M4` | brak pokrycia uprawdopodobnienia/interesu | bramka 2 FAIL — uzupełnić |
| `OBAWA_HIPOTETYCZNA` | interes prawny oparty na „mógłby zbyć" | wymagane fakty konkretne |
| `BRAK_ZDANIA_731` | brak zdania art. 731 w uzasadnieniu | dodać zdanie obowiązkowe |
| `SPOSOB_ZASPOKAJA` | wybrany sposób przekracza granicę art. 731 | dobrać sposób zachowujący majątek |
| `TERMIN_PRZEKROCZONY` | deadline wniosku minął | bramka 1 FAIL |

---

## 7. Inwarianty (nienaruszalne)

- **WARUNKOWY** — bramki 1, 2 (M4) POMINIĘTE legalnie, nigdy symulacja PASS.
- **Obie przesłanki art. 730¹ łącznie** — uprawdopodobnienie ORAZ interes prawny.
- **Granica art. 731** — sposób nigdy nie zaspokaja roszczenia (wyjątek: alimenty/renta).
- **Zakres M4 ≠ zakres finału** — bramki 1, 2 całego pisma sprawdzane osobno w finale.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
