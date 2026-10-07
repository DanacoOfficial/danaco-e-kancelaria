---
name: danaco-compas-contract
description: >-
  Kontrakt wywołania komponentu danaco-compas — silnik COVERAGE w module
  danaco-mod-ocr (M1) etapu danaco-akta. Mierzy kompletność i spójność zbioru
  akt, zwracając metryki pokrycia (progi P2: min. 30 wczytanych, 15 z pinpointem,
  5 kluczowych, 3 sprzeczności) i listę niespójności jako pomiar dla bramki 2
  (dostarcza pomiarów) i bramki 7 (integralność indeksu) — sam nie orzeka
  PASS/FAIL, werdykt nadaje gate-audyt. Agent wykonujący: danaco-agent-akta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — `danaco-compas`

> Kontrakt wywołania komponentu (alias `contract`). Pełna metodyka: [`SKILL.md`](SKILL.md).
> Kontrakt dualny agenta etapu: [`../../../contracts/danaco-contract-akta.md`](../../../contracts/danaco-contract-akta.md).

## Identyfikator kanonalny

`danaco-compas`

## Rola

Silnik COVERAGE — pomiar kompletności i spójności akt; dostarcza metryk P2 i listy
niespójności egzekwowanych przez bramkę 2. Pomiar, nie werdykt.

## Etap i moduł

Etap: `danaco-akta` · Moduł: `danaco-mod-ocr` (M1 — po OCR/ekstrakcji).
Wykorzystywany też w teście trójstanowym powrotu do akt (delta, R6).

## Warunek aktywacji (bieg bazowy / delta)

```
bazowy : ZAWSZE — po wczytaniu technicznym (M1), na pełnym zbiorze.
delta  : WARUNKOWY — pomiar na zbiorze rozszerzonym o nowe dokumenty
         (domknięcie/otwarcie luki) + test twardego warunku powrotu do akt.
```

## Kontrakt I/O

**Wejście:**
```
index_dokumentow[] (READ, z danaco-tools): [{id, hash, klasyfikacja, streszczenie?}]
progi (opcjonalne, domyślne = P2): {min_wczytanych:30, min_z_pinpointem:15,
                                    min_kluczowych:5, min_sprzecznosci:3}
```

**Wyjście:**
```
coverage{wczytanych, z_pinpointem, kluczowych, pinpointy_faktyczne}
niespojnosci[]{dokument_a, dokument_b, opis, typ}
luki[]  (fakty bez dowodu / dowody bez faktu / dokument wzmiankowany nieobecny)
werdykt_progow: PASS|FAIL  (sygnał dla gate-audyt, NIE bramka ostateczna)
```

## Narzędzia (kontrakt wywołania)

`danaco-tool-compas` (pomiar) · czytane wejście z `danaco-tool-hash` (integralność).

## Bramki per-modułowe

| Bramka | Rola COMPAS | POMINIĘTA |
|---|---|---|
| 2 (pokrycie + pinpoint) | COMPAS **dostarcza pomiar** (progi P2); werdykt nadaje `gate-audyt` | NIE (KRYTYCZNA) |
| 7 (spójność grafu/indeksu) | Sygnalizuje niespójność indeksu z vault (alert integralności) | Wysoka — adnotacja w `danaco-log` |

## Zależności

```
WCZEŚNIEJ: danaco-tools (M1) → index_dokumentow[] z hashami
PO        : danaco-tool-gate-audyt (bramka 2) ← coverage
            danaco-diagnostic (M4) ← niespojnosci[] (sygnał przemilczeń)
            danaco-proof (M6) ← luki[] (mapa dowodowa)
```

## Błędy (kody i obsługa)

| Kod | Przyczyna | Obsługa |
|---|---|---|
| `E_COMPAS_001` | Pusty zbiór dokumentów (akta niewczytane) | FAIL → wymuszenie OCR/ekstrakcji (M1) |
| `E_COMPAS_002` | Dokumenty bez hasha (brak integralności) | Odmowa pomiaru → wymuszenie `danaco-tool-hash` |
| `E_COMPAS_003` | Niespójność indeksu z `danaco-vault` | Alert integralności → bramka 7 |

## Zasady specyficzne

- COVERAGE = pomiar, nie ocena merytoryczna; PASS/FAIL nadaje bramka 2.
- Progi domyślne = P2; można zaostrzyć, NIE poluzować poniżej P2.
- Każda niespójność = kandydat na sprzeczność silnika P1 (M4).
- Pomiar wyłącznie na zbiorze zahashowanym.

## Zakazy

- Symulowanie PASS przy niespełnionych progach P2.
- Pomiar na dokumentach bez hasha.
- Ukrywanie luki kompletności.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
