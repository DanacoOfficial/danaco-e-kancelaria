---
name: danaco-tool-sprawa-projekcja
description: >-
  Specyfikacja API narzędzia MCP danaco-tool-sprawa-projekcja (alias sprawa_projekcja),
  tryb RO, rodzina sprawa_. Zwraca aktualny, skonsolidowany stan sprawy z .danaco-index:
  metrykę, komplet zapisanych sekcji ze statusem, stan grafu (węzły/krawędzie/walidacja)
  oraz liczbę wpisów dziennika. To jedyne autorytatywne źródło "gdzie jesteśmy" — na jego
  podstawie orchestrator routuje bieg bazowy albo deltę, a Hub buduje pulpit. Wejście:
  katalog sprawy, sygnatura.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-sprawa-projekcja — specyfikacja API

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-sprawa-projekcja` |
| **Alias engine** | `sprawa_projekcja` |
| **Rodzina** | SPRAWA (`sprawa_`) |
| **Tryb** | RO (read-only) |
| **Priorytet (TBD-07)** | **BLOKUJĄCE produkcję** (READ vault — stan sprawy) |
| **Idempotentność** | TAK |

---

## 1. Cel i rola metodyczna

`danaco-tool-sprawa-projekcja` zwraca **aktualny, skonsolidowany stan sprawy** — projekcję
`.danaco-index`: metrykę, komplet zapisanych sekcji, stan grafu, liczbę wpisów dziennika. To
**jedyne, autorytatywne źródło „gdzie jesteśmy"** w cyklu życia sprawy: na jego podstawie
orchestrator routuje (bieg bazowy vs delta), agent ocenia kompletność wejścia, a Hub buduje pulpit.

### Dlaczego projekcja, a nie surowe pliki

Stan sprawy jest rozproszony (sekcje, graf, log). Projekcja **składa go w jeden spójny obraz** —
deterministycznie, z jednego źródła prawdy. To eliminuje rozjazd między „co agent myśli, że jest"
a „co faktycznie zapisano". W szczególności projekcja jest podstawą decyzji routingowej
orchestratora: pusta sprawa → ścieżka bazowa; sprawa z wypełnionymi sekcjami → ścieżka delta.

### Miejsce w workflow

- **orchestrator** — routing, kontrola postępu, przesianie. **Każdy etap** — wejściowy przegląd stanu.
- **Hub** (most) — projekcja zasila pulpit i matrycę pipeline.

---

## 2. Parametry wejściowe

| Parametr | Typ | Wymagalność | Opis |
|---|---|---|---|
| `katalog_sprawy` | string | **wymagany** | Ścieżka repo sprawy. |
| `sygnatura` | string | **wymagany** | Sygnatura sprawy. |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta)

```json
{
  "ok": true,
  "dane": {
    "sygnatura": "...",
    "metryka": { "strony": [], "rezim": "...", "terminy": [], "koszty": {} },
    "sekcje": {
      "case": { "stan": "WYPELNIONA", "wersja": 3 },
      "akta": { "stan": "WYPELNIONA", "wersja": 2 },
      "ratio": { "stan": "PUSTA" }
    },
    "graf": { "wezly": 14, "krawedzie": 21, "ostatnia_walidacja": "OK" },
    "log_wpisy": 27,
    "etap_biezacy": "ratio"
  },
  "wersja": "1.0"
}
```

---

## 4. Błędy

| Kod | Znaczenie | Zachowanie agenta |
|---|---|---|
| `SPRAWA_NIEZNANA` | Repo niezainicjowane | Najpierw `sprawa-init`. |
| `BLAD_WEWNETRZNY` | Wyjątek silnika | Powtórz raz. |

---

## 5. Zależności

- **Repo:** odczyt `.danaco-index`. **Hub:** projekcja → POLA_SYNC → vault Hub (most). **LEX:** brak.

---

## 6. Powiązany etap / komponent

- Etapy: **orchestrator** (routing), **wszystkie** (przegląd). Komponent: `infra-group/danaco-rejestr`.
- Bramki: **7** (kompletność), wejście do routingu bieg bazowy/delta.

---

## 7. Uwagi metodyczne (learning)

**Routing BIEG BAZOWY vs DELTA z projekcji:** sekcje puste / brak grafu = nowa sprawa → **BIEG
BAZOWY**. Wypełnione sekcje + zdarzenie zapalające (delta) = sprawa w toku → **DELTA** (delegatura
delta, filtr relacyjny R6). Projekcja jest twardą przesłanką tej decyzji — nie zgaduj stanu, odczytaj go.

**Stan sekcji ≠ jakość treści:** `WYPELNIONA` mówi „coś zapisano", nie „przeszło bramki". Projekcja
to mapa **obecności**, kontrolę **jakości** robią bramki (DanacoGate) i przesianie orchestratora.

**Spójność z grafem:** jeśli projekcja pokazuje `ostatnia_walidacja != OK`, nie buduj na grafie —
najpierw `sprawa-waliduj` (integralność), bo argumentacja oparta na niespójnym grafie (sieroce
krawędzie, cykle `wynika_z`) jest wadliwa u podstaw.

---

## 8. Powiązania

- [`danaco-tool-sprawa-odczytaj`](danaco-tool-sprawa-odczytaj.md) · [`danaco-tool-sprawa-diff`](danaco-tool-sprawa-diff.md) · [`danaco-tool-sprawa-waliduj`](danaco-tool-sprawa-waliduj.md)
- Indeks: [`../_index.md`](../_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
