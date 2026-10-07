---
name: tbd-05-kontrakty-dualne
description: >-
  Kontrakt decyzyjny priorytetu niskiego pilnujący jednolitej dekompozycji siedmiu kontraktów dual danaco-contract-[etap] wg zasady 1:1:1 (jeden kontrakt, agent, etap), każdy z częścią I bazową i częścią II delta o pięciu trybach: UTRZYMAJ, KORYGUJ, UZUPEŁNIJ, DODATKOWY, WYCOFANIE (R5), oraz twardym warunkiem powrotu do akt (R6). Zawiera tabelę statusu kontraktów (sad jako jedyny PRODUKCYJNY, pozostałe pięć SZKIELET) i warunek zamknięcia: zgodność ze schematem i powiązanie z testami TBD-08.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# TBD-05 — Kontrakty dual-delegatura `danaco-contract-[etap]`

> **Priorytet: NISKI.** Element cross. Domknięcie pełnej dekompozycji kontraktów
> dualnych (CZĘŚĆ I bazowa + CZĘŚĆ II delta) wg zasady **1:1:1** (1 kontrakt = 1 agent
> = 1 etap). Szkielety kontraktów już istnieją w [`../contracts/`](../contracts/);
> ten TBD pilnuje ich **pełnej, jednolitej dekompozycji** po zatwierdzeniu zakresu.

---

## Problem

Architektura wymaga, by każdy etap miał **jeden kontrakt** z dwiema delegaturami:

- **CZĘŚĆ I — bazowa** (nowa sprawa): sekcje tworzone od zera.
- **CZĘŚĆ II — delta** (sprawa w toku): odczyt najpierw, potem zapis; wynik delty
  jeden z pięciu trybów: **UTRZYMAJ / KORYGUJ / UZUPEŁNIJ / DODATKOWY /
  WYCOFANIE** (WYCOFANIE = R5, piąty tryb).

Kontrakty mają szkielety, ale pełna dekompozycja (wszystkie sekcje, wszystkie
bramki, wszystkie warunki delty wypełnione jednolitym wzorcem) wymaga
**zatwierdzenia zakresu** — inaczej grozi rozjazd między etapami (różny poziom
szczegółu, różny słownik, niespójne warunki delty).

---

## Metodyka — dlaczego jeden kontrakt, dwie delegatury

Rozdzielenie biegu bazowego i delty na osobne kontrakty prowadziłoby do **dryfu**: dwie
definicje tego samego etapu rozjeżdżają się w czasie. Zasada 1:1:1 trzyma
**jedno źródło prawdy o etapie**. Delta nie jest „innym etapem" — to ten sam
etap uruchomiony na istniejącym stanie, z dodatkowym filtrem relacyjnym
(R6 — twardy warunek powrotu do akt, v2 + filtr relacyjny).

```
   danaco-contract-[etap]
   ├── CZĘŚĆ I  (bazowa) ── nowa sprawa, sekcje od zera
   └── CZĘŚĆ II (delta)  ── zapalnik OTWARTY → ocena → tryb:
                            UTRZYMAJ | KORYGUJ | UZUPEŁNIJ | DODATKOWY | WYCOFANIE(R5)
                            + twardy warunek powrotu do akt (R6, if/then, NIE uznaniowy)
```

> **Pułapka:** zapalnik delty jest **OTWARTY** (nieenumeratywny) — klasy A–E to
> przykłady, nie taksonomia. Kontrakt musi to odzwierciedlać: nie zamykać delty w
> sztywnej liście wyzwalaczy, lecz definiować **ocenę** + twardy warunek decyzyjny.

---

## Wymagania

- 7 kontraktów (6 agentów etapowych + 1 orchestrator) — pełna dekompozycja dual.
- Jednolity szablon obu delegatur (te same nagłówki sekcji, ten sam słownik).
- 5 trybów delty obecnych i rozróżnionych (w tym WYCOFANIE = R5).
- Twardy warunek powrotu do akt (R6) jako if/then, nie uznaniowy.
- Zgodność z [`../contracts/_schema.md`](../contracts/_schema.md).
- Każdy kontrakt mapuje swoje bramki wg pipeline (case 0·1·7, akta 1·2·7, ratio
  3·7·8, strategia 7·9, sad 7·9, redakcja 1·2·4·5·6·8).

---

## Scope

```
DOTYCZY:  contracts/danaco-contract-{case,akta,ratio,strategia,sad,redakcja,orchestrator}.md
ZAKRES:   pełne wypełnienie CZĘŚĆ I + CZĘŚĆ II wg jednolitego szablonu
WARUNEK:  po zatwierdzeniu pełnej dekompozycji etapów (v7)
POZA ZAKRESEM: testy kontraktów (to TBD-08), schemat vault (TBD-06)
```

---

## Format docelowy

- Każdy `danaco-contract-[etap].md` z kompletnymi CZĘŚĆ I / CZĘŚĆ II.
- Spójny z `_schema.md` szablonem.
- Cross-link do testów akceptacyjnych (TBD-08).

---

## Status kontraktów (stan bieżący — aktualizować po każdej zmianie)

| Kontrakt | CZĘŚĆ I (bazowa) | CZĘŚĆ II (delta) | 5 trybów delty | R6 if/then | Bramki delta | Status |
|---|---|---|---|---|---|---|
| `danaco-contract-case.md` | szkielet | szkielet | do wypełnienia | do wypełnienia | do wypełnienia | SZKIELET |
| `danaco-contract-akta.md` | szkielet | szkielet | do wypełnienia | do wypełnienia | do wypełnienia | SZKIELET |
| `danaco-contract-ratio.md` | szkielet | szkielet | do wypełnienia | do wypełnienia | do wypełnienia | SZKIELET |
| `danaco-contract-strategia.md` | szkielet | szkielet | do wypełnienia | do wypełnienia | do wypełnienia | SZKIELET |
| **`danaco-contract-sad.md`** | **PEŁNY** | **PEŁNY** (§§9–14) | **PEŁNE** (§13, 5+klasa C) | **TAK** (§10a — if/then) | **TAK** (§14) | **PRODUKCYJNY** |
| `danaco-contract-redakcja.md` | szkielet | szkielet | do wypełnienia | do wypełnienia | do wypełnienia | SZKIELET |
| `danaco-contract-orchestrator.md` | pełny | pełny | n/d (orchestrator) | n/d | n/d | PRODUKCYJNY |

> Kontrakt sad jako pierwszy uzyskał pełną dwudelegaturową dekompozycję (30.06.2026).
> Pozostałe 5 kontraktów agentów etapowych wymaga wypełnienia wg wzorca sad + _schema.md.

## Lista kontrolna domknięcia

- [ ] 7 kontraktów ma obie delegatury w pełni rozpisane.
- [ ] Te same nagłówki sekcji i słownik we wszystkich.
- [ ] 5 trybów delty obecnych; WYCOFANIE oznaczone jako R5.
- [ ] R6 (twardy warunek powrotu) jako if/then we wszystkich, gdzie właściwy.
- [ ] Bramki per etap zgodne z pipeline SPEC.
- [ ] Każdy kontrakt linkuje do swojego zestawu testów (TBD-08).
- [x] `danaco-contract-sad.md` — obie delegatury pełne, 5 trybów delty, R6 if/then, bramki delta (30.06.2026).

---

## Warunek zamknięcia TBD

> Pełna dekompozycja 7 kontraktów dual zatwierdzona; jednolitość szablonu
> zweryfikowana cross-check; zgodność z `_schema.md`. Powiązanie z testami
> akceptacyjnymi (TBD-08) ustanowione. Akceptacja: architekt systemu.

---

## Powiązania

- Kontrakty: [`../contracts/`](../contracts/), [`../contracts/_schema.md`](../contracts/_schema.md)
- Testy: [`tbd-08-testy-akceptacyjne.md`](tbd-08-testy-akceptacyjne.md)
- Orchestrator: [`../contracts/danaco-contract-orchestrator.md`](../contracts/danaco-contract-orchestrator.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
