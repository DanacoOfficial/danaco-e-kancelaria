---
name: danaco-armata-contract
description: >-
  Kontrakt wywołania komponentu danaco-armata — moduł M2 (z M5) etapu danaco-strategia.
  Buduje jeden skupiony cios podważający najsilniejszy element narracji przeciwnika
  (klasyczny atak lub hipoteza obalająca wiarygodność P1), z kalkulacją siły S i portfelem
  główny + rezerwowy. Wywołujący: danaco-agent-strategia (build) + orchestrator
  (R10: bramki 3+8). Inwariant: R10 ARMATA-SALWA, P1 (cross-fact), P8 (formuła S),
  R2 (takeover chirurgiczny).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania komponentu `danaco-armata`

> Kontrakt **WYWOŁANIA komponentu**. Etapowy: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md).

---

## 2. Warunek aktywacji — BIEG BAZOWY i DELTA

```
BIEG BAZOWY:
    AKTYWACJA: ZAWSZE (po M1 contra).
    WARUNEK WEJŚCIA: ranking_zagrozen (M1) + vault.akta (narracja/hipotezy/dowody) + vault.ratio.
    ŚCIEŻKA 2 (P1) dostępna IFF vault.akta.hipotezy_niewiarygodnosci != null;
        w przeciwnym razie wyłącznie ŚCIEŻKA 1.

DELTA:
    AKTYWACJA: ZAWSZE.
    ZADANIE: czy zapalnik zmienia punkt nośny / osłabia ogniwa armaty (recalc S).
    Klasa C: armata = najsilniejszy zarzut zaskarżenia (obalający podstawę wyroku).
    Sprzężenie PETL: po FAIL orchestrator ujawnia tezę obalającą → armata wzmacnia
        zaatakowane OGNIWO (nie całość) → ponowna iteracja (max ×3).
```

---

## 3. Kontrakt I/O

### WEJŚCIE (READ)

| Źródło | Klucz | Wymagalność |
|---|---|---|
| `danaco-contra` (M1) | `ranking_zagrozen` | wymagane (najgroźniejszy front) |
| `vault.akta` | `dekompozycja_narracji` | wymagane (ŚCIEŻKA 1 — punkt nośny) |
| `vault.akta` | `hipotezy_niewiarygodnosci` | opcjonalne (ŚCIEŻKA 2 / P1) — strategia WYBIERA, nie generuje |
| `vault.akta` | `mapa_dowodowa` | wymagane (ogniwo FAKTY — pinpointy W2) |
| `vault.ratio` | `subsumpcja` | wymagane (ogniwo NORMA) |
| `vault.ratio` | `orzecznictwo` | wymagane (ogniwo ORZECZNICTWO) |

**Priorytet ścieżek (P8 — decyzja algorytmiczna, nie uznaniowa):**

```
IF hipoteza.sila_% > 60%  → ŚCIEŻKA 2 PRIORYTETOWA (oceniaj PRZED ścieżką 1)
IF hipoteza.sila_% ≤ 60%  → kalkulacja S dla OBU ścieżek → wybór wyższego S
IF hipotezy_niewiarygodnosci == null  → WYŁĄCZNIE ŚCIEŻKA 1 (bez błędu)
```

### WYJŚCIE (WRITE → `danaco-agent-vault`, sekcja `strategia`, klucz `armata`)

```
armata: {
    sciezka: 1|2,
    punkt_nosny_przeciwnika: string,
    cios_glowny:    { norma, orzecznictwo, fakty, skutek, S },
    cios_rezerwowy: [ { ognisko, S } ],   # 1–2, INNE ogniwo
    S_glowna, S_rezerwowy
}   # READ ONLY przez danaco-agent-sad — WEJŚCIE A do PETL
```

---

## 4. Bramki per-modułowe (R10 — wykonuje ORCHESTRATOR przed PETL)

| Bramka | Wykonawca | Warunek PASS | Status przy niespełnieniu |
|---|---|---|---|
| **—** | agent | S kalkulowane dla obu ścieżek; wybór wyższego S | n/d |
| **3** (prowenancja) | **orchestrator** | każdy cytat armaty = wywołanie LEX 1:1 | **NIGDY POMINIĘTA** — KRYTYCZNY STOP; brak prowenancji = BLOKADA PETL |
| **8** (wierność) | **orchestrator** | WSKAZUJE NORMĘ + POPIERA AUTORYTETEM (oba weryfikowane) | **NIGDY POMINIĘTA** — KRYTYCZNY STOP |

```
FAIL bramki 3 lub 8:
    retry armaty (max ×2)
    po ×2 → takeover CHIRURGICZNY (R2): orchestrator uzupełnia WYŁĄCZNIE brakujące
            prowenancje; NIE przepisuje całej armaty (dorobek agenta zachowany) → STAN 2
```

---

## 5. Narzędzia

| Narzędzie | Tryb | Cel |
|---|---|---|
| `danaco-tool-orchestrator-armata` | ANALIZA — `OCENA_ARMATY` | S = 0.4·min + 0.6·geom-EV + najsłabsze ogniwo |
| `danaco-tool-lex-szukaj` | READ | norma demolująca punkt nośny |
| `danaco-tool-lex-pakiet` | READ | pakiet orzeczniczy (pinpoint do ciosu) |
| `danaco-tool-lex-wiernosc` | READ | wierność cytatu 1:1 (przygotowanie bramki 8) |
| `danaco-tool-sprawa-zapisz` | WRITE | `armata` → vault (READ przez sad) |

---

## 6. Zależności

```
W GÓRĘ:    danaco-contra (ranking) + akta (narracja/hipotezy/dowody) + ratio (subsumpcja/orzecznictwo)
W DÓŁ:     orchestrator (R10) → danaco-sedzia (PETL, WEJŚCIE A)
           danaco-trigger (M3) ocenia ogniwo „cios" linii na podstawie S armaty
SPRZĘŻENIE: PETL zwrotnie wywołuje wzmocnienie zaatakowanego ogniwa (max ×3)
```

---

## 7. Błędy i przypadki brzegowe

| Sytuacja | Reakcja |
|---|---|
| Brak `hipotezy_niewiarygodnosci` | ŚCIEŻKA 2 niedostępna — wyłącznie ŚCIEŻKA 1 (bez błędu) |
| ŚCIEŻKA 2 z <2 dowodami obciążającymi | za słaba — odrzuć zarzut niewiarygodności lub przejdź na ŚCIEŻKĘ 1 |
| `cios_rezerwowy` atakuje to samo ogniwo co główny | dublet — SCAL lub przesuń na inną podstawę (zakaz rozpraszania R10) |
| Cytat bez prowenancji | bramka 3 KRYTYCZNY STOP — armata NIE wchodzi do PETL |
| 2× FAIL prowenancji | takeover CHIRURGICZNY (R2) — uzupełnienie WYŁĄCZNIE prowenancji → STAN 2 |
| `min(ogniwa)` ukryte / S wpisane ręcznie | błąd — S musi wynikać z ogniw (P8); odsłoń najsłabsze ogniwo |

---

## 8. Powiązania

- SKILL: [`SKILL.md`](SKILL.md) · Moduł: [`../../../stages/strategia/modules/danaco-mod-armata.md`](../../../stages/strategia/modules/danaco-mod-armata.md)
- Kontrakt etapu: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md)
- Narzędzie S: [`../../../orchestrator/tools/danaco-tool-orchestrator-armata.md`](../../../orchestrator/tools/danaco-tool-orchestrator-armata.md)
- R10/takeover: [`../../../orchestrator/takeover.md`](../../../orchestrator/takeover.md) · Gate: [`../../../orchestrator/gate-system.md`](../../../orchestrator/gate-system.md)
- Poprzedni: [`../danaco-contra/contract.md`](../danaco-contra/contract.md) · Następny: [`../danaco-trigger/contract.md`](../danaco-trigger/contract.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
