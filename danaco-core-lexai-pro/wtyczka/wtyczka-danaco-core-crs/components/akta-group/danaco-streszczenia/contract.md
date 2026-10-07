---
name: danaco-streszczenia-contract
description: >-
  Kontrakt wywołania komponentu danaco-streszczenia — sporządza zwięzłe,
  indeksowalne streszczenie każdego dokumentu akt w module
  danaco-mod-streszczenia (M2, po M1, przed M3) etapu danaco-akta, stanowiące
  paliwo twardego warunku powrotu do akt (filtr relacyjny R6) w delegaturze
  delta. Komponent nowy, bez bramek własnych; zależny od TBD-01 (docelowe
  narzędzie streszczeń dla każdego dokumentu), obecnie tryb zastępczy. Agent
  wykonujący: danaco-agent-akta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — `danaco-streszczenia`

> Kontrakt wywołania komponentu (alias `contract`). Pełna metodyka: [`SKILL.md`](SKILL.md).
> Znacznik decyzji narzędzia: [`TBD.md`](TBD.md). Kontrakt dualny agenta etapu: [`../../../contracts/danaco-contract-akta.md`](../../../contracts/danaco-contract-akta.md).

## Identyfikator kanonalny

`danaco-streszczenia`

## Rola

Streszczenia per-dokument zapisywane do `danaco-index` (warstwa poznawcza) —
paliwo twardego warunku powrotu do akt (filtr relacyjny R6) w delegaturze delta.

## Etap i moduł

Etap: `danaco-akta` · Moduł: `danaco-mod-streszczenia` (M2 — po M1, przed M3).

## Warunek aktywacji (bieg bazowy / delta)

```
bazowy : ZAWSZE — streszczenie każdego dokumentu z katalogu (M1).
delta  : ZAWSZE — streszczenie każdego NOWEGO dokumentu + aktualizacja powiązań
         relacyjnych + re-test twardego warunku (R6) na zaktualizowanym pokryciu.
```

## Kontrakt I/O

**Wejście:**
```
index_dokumentow[] (READ, danaco-tools, M1) + treść wyekstrahowana (M1)
```

**Wyjście:**
```
danaco-index.streszczenia[]  (WRITE — warstwa poznawcza, NIE danaco-agent-vault):
  {id_dok, temat, tresc_kl[], klasyfikacja, cytaty[{verbatim, pinpoint}],
   powiazania[], status: nowy|przetworzony|delta}
vault.akta.streszczenia[] (kopia robocza dla M3/M4 jako wejście cytatów)
```

## Narzędzia (kontrakt wywołania)

`[danaco-streszczenia — narzędzie per-dokument: ⚠ TBD-01]` (docelowe) ·
tryb zastępczy: `danaco-tool-pdf-tekst` / `danaco-tool-pdf-analiza` (ekstrakcja) ·
`danaco-tool-sprawa-zapisz` (zapis do `danaco-index`) ·
`danaco-tool-etap-waliduj` (kompletność: każdy dokument ma streszczenie).

## Bramki per-modułowe

| Bramka | Status | Uwaga |
|---|---|---|
| — | brak | Moduł zasilający. Brak streszczeń sygnalizowany jako TBD-01 w `danaco-log` (NIE symuluje PASS). Kompletność walidowana `etap-waliduj`. |

## Zależności

```
WCZEŚNIEJ: danaco-tools (M1) → index_dokumentow[] + treść
PO        : danaco-diagnostic (M3/M4) ← cytaty (kandydaci W2/M4)
            delegatura DELTA (KROK 0) ← danaco-index.streszczenia[] (filtr relacyjny R6)
            Hub ← danaco-index.streszczenia[] (warstwa poznawcza, format TBD-06)
ZALEŻNOŚĆ TBD: TBD-06 (JSON Schema danaco-index) ← TBD-01 (pole streszczeń)
```

## Błędy (kody i obsługa)

| Kod | Przyczyna | Obsługa |
|---|---|---|
| `E_STRESZCZ_TBD01` | Narzędzie docelowe per-dokument niegotowe | Tryb zastępczy (ekstrakcja + ręczne streszczenie) + adnotacja TBD-01 w `danaco-log` |
| `E_STRESZCZ_BRAK_TEKST` | Dokument bez warstwy tekstowej (nieodczytany) | Oznacz „wymaga OCR", NIE zmyślaj streszczenia |
| `E_STRESZCZ_CYTAT_BEZ_PIN` | Cytat dosłowny bez pinpointu | Odrzucenie cytatu (kandydat W2/M4 musi mieć pinpoint) |
| `E_STRESZCZ_LUKA` | Dokument w katalogu bez streszczenia | Luka (nie pominięcie) → `etap-waliduj` FAIL kompletności |

## Zasady specyficzne

- Zapis do `danaco-index`, NIE do `danaco-agent-vault`.
- Cytaty zawsze verbatim z pinpointem (kandydaci na fakt W2 / twierdzenie M4).
- Klasyfikacja jednoznaczna; powiązania relacyjne wypełnione (paliwo R6).
- Streszczenie ≠ analiza — rejestruj wiernie, nie oceniaj sporności.

## Zakazy

- Streszczenie zmyślone dla dokumentu nieodczytanego.
- Cytat dosłowny bez pinpointu.
- Zapis do `danaco-agent-vault` zamiast `danaco-index`.
- Zakończenie M2 bez zapisu sekcji per dokument.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
