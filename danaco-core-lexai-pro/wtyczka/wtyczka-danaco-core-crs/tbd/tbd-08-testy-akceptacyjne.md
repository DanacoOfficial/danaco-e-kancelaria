---
name: tbd-08-testy-akceptacyjne
description: >-
  Kontrakt decyzyjny priorytetu krytycznego definiujący kryteria testów akceptacyjnych jako trójkę Input→oczekiwany vault→oczekiwane bramki dla sześciu kontraktów agentów (bazowa i delta, min. pięć przypadków na delegaturę) oraz kontraktu orchestratora (routing, PETL×3, bramki). Wymaga testowania obu gałęzi warunku powrotu do akt R6, walidacji ExpectedVault schematem z TBD-06, zawiera macierz pokrycia dla każdego etapu oraz warunek zamknięcia: zielone testy blokujących kontraktów i CI z regresją.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# TBD-08 — Kryteria testów akceptacyjnych per kontrakt/delegatura (KRYTYCZNY)

> **Priorytet: KRYTYCZNY.** Warstwa `contracts/`. **Blokuje certyfikację
> kontraktów przed produkcją.** System ma 6 kontraktów agentów × 2 delegatury +
> kontrakt orchestratora = wiele zestawów zachowań bez formalnych kryteriów
> akceptacji. Bez nich nie da się: (a) zweryfikować poprawności kontraktów przed
> wdrożeniem, (b) prowadzić testów regresyjnych, (c) zweryfikować delegatury delta
> (najkrytyczniejsza ścieżka).

---

## Problem

Kontrakt opisuje, co agent ma zrobić. Test akceptacyjny dowodzi, że **robi to
naprawdę** — i że nadal robi po każdej zmianie systemu. Brak kryteriów testowych
oznacza, że jedyną „walidacją" jest lektura kontraktu przez człowieka. To nie
skaluje się i nie wychwytuje regresji. Najbardziej narażona jest **delegatura
delta**: to ścieżka warunkowa (UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY/WYCOFANIE +
twardy warunek powrotu do akt R6), w której łatwo o cichy błąd decyzji.

---

## Metodyka — test akceptacyjny jako dowód zgodności z kontraktem

Test akceptacyjny = trójka **{Input → oczekiwane wyjście vault → oczekiwany stan
bramek}**. To prawnicza dyscyplina dowodu: nie „wydaje się, że działa", lecz
„wykazano, że dla wejścia X wynik to dokładnie Y, a bramki to Z". Każdy przypadek
musi być **deterministyczny i powtarzalny** — wyjście vault walidowane schematem z
TBD-06.

```
   TC = { Input, ExpectedVault, ExpectedGates }
        │            │                │
        │            │                └─ PASS/FAIL/POMINIĘTA per bramka
        │            └─ walidowane JSON Schema (TBD-06)
        └─ kompletne / brzegowe / błędne dane
```

> **Reguła:** delegatura delta wymaga testu **obu gałęzi** twardego warunku
> powrotu do akt (R6): TRUE i FALSE. Test tylko jednej gałęzi nie certyfikuje
> decyzji binarnej.

---

## Scope

### Per kontrakt agenta (6 × 2 delegatury = 12 zestawów) — min. 5 TC/delegatura

```
  KONTRAKT: danaco-contract-[etap]   DELEGATURA: bazowa | delta

  TC-[etap]-BAZOWA-01 Przypadek normalny — kompletne dane wejściowe
      Input: [...] ; Expected vault: {...} ; Bramki: [PASS/POMINIĘTA]
  TC-[etap]-BAZOWA-02 Przypadek brzegowy — brakujące dane wejściowe
  TC-[etap]-BAZOWA-03 Przypadek FAIL bramki — co się dzieje
  TC-[etap]-DELTA-01  UTRZYMAJ — zapalnik nie dotyka sekcji
  TC-[etap]-DELTA-02  KORYGUJ — konkretna sekcja zmieniona
  TC-[etap]-DELTA-03  UZUPEŁNIJ — additive
  TC-[etap]-DELTA-04  Twardy warunek powrotu do akt — test binarny TRUE
  TC-[etap]-DELTA-05  Twardy warunek powrotu do akt — test binarny FALSE
```

### Per kontrakt orchestratora (`danaco-contract-orchestrator`)

```
  SEKCJA 1 (BAZOWA):
    TC-ORCH-BAZOWA-01 Routing ŚCIEŻKA 1 (nowa sprawa)
    TC-ORCH-BAZOWA-02 Routing ŚCIEŻKA 2 (sprawa w toku → PETL×3)
    TC-ORCH-BAZOWA-03 Propagacja porażki TWARDA

  SEKCJA 3 (PETL×3 — SAD):
    TC-ORCH-PETL-01   PASS w iteracji 1
    TC-ORCH-PETL-02   FAIL×1 → wzmocnienie → PASS w iteracji 2
    TC-ORCH-PETL-03   FAIL×3 → WARIANT A (linia zapasowa)
    TC-ORCH-PETL-04   FAIL×3 → WARIANT B (PRZEPUŚĆ z checkpoint)
    TC-ORCH-PETL-05   FAIL×3 → WARIANT C (STOP KONSULTACYJNY)

  SEKCJA 2 (GATE):
    TC-ORCH-GATE-01   Bramka KRYTYCZNA FAIL → blokada eksportu
    TC-ORCH-GATE-02   Bramka POMINIĘTA → adnotacja bez blokady
    TC-ORCH-GATE-03   Finał ZABLOKOWANE → brak PDF
```

---

## Macierz pokrycia (ASCII)

```
   etap     │ BAZOWA-01 │ BAZOWA-02 │ BAZOWA-03 │ DELTA-01..03 │ DELTA-04/05 (R6)
   ─────────┼───────────┼───────────┼───────────┼──────────────┼─────────────────
   case     │    ✓      │    ✓      │    ✓      │     ✓        │   TRUE / FALSE
   akta     │    ✓      │    ✓      │    ✓      │     ✓        │   TRUE / FALSE  ← KROK 0 (TBD-01)
   ratio    │    ✓      │    ✓      │    ✓      │     ✓        │   TRUE / FALSE
   strategia│    ✓      │    ✓      │    ✓      │     ✓        │   TRUE / FALSE
   sad      │    ✓      │    ✓      │    ✓      │     ✓        │   TRUE / FALSE
   redakcja │    ✓      │    ✓      │    ✓      │     ✓        │   TRUE / FALSE  ← DanacoGate 0–9
   ─────────┴───────────┴───────────┴───────────┴──────────────┴─────────────────
   orchestrator: BAZOWA×3 + PETL×5 + GATE×3 (krytyczna ścieżka)
```

---

## Format pliku testowego

- Jeden plik YAML / JSON per kontrakt per delegatura w `tests/contracts/`.
- Kompatybilny z frameworkiem testowym wybranym przez dewelopera.
- `ExpectedVault` walidowane schematem z TBD-06.

### Szkic ilustracyjny (YAML — TC delta akta UZUPEŁNIJ)

```yaml
id: TC-akta-DELTA-03
kontrakt: danaco-contract-akta
delegatura: delta
opis: "Nowy dokument — fakt nieobecny w streszczeniach → UZUPEŁNIJ (additive)"
input:
  zapalnik: { typ: nowe_pismo, dokument_hash: "sha256:..." }
  stan_index: { streszczenia: [ ... ] }   # KROK 0 czyta streszczenia (TBD-01)
expected_vault:
  tryb_delty: UZUPELNIJ
  delta_akta: { dodano_dokument: true, nadpisano: false }
expected_gates:
  bramka_1: PASS
  bramka_2: PASS
```

---

## Priorytety

**BLOKUJĄCE produkcję:**

```
  danaco-contract-orchestrator (PETL×3 — sekcja 3)   ← krytyczna ścieżka SAD
  danaco-contract-case (bazowa + delta)              ← inicjacja repozytorium
  danaco-contract-redakcja (bazowa)                  ← pismo + DanacoGate 0–9
```

**WYSOKIE:** pozostałe kontrakty agentów (bazowa + delta).

---

## Lista kontrolna implementacji

- [ ] ≥5 TC per delegatura dla każdego z 6 kontraktów agentów.
- [ ] Obie gałęzie R6 (TRUE/FALSE) testowane per etap.
- [ ] Orchestrator: BAZOWA×3 + PETL×5 + GATE×3 kompletne.
- [ ] `ExpectedVault` walidowane schematem TBD-06.
- [ ] Kontrakty BLOKUJĄCE pokryte w 100%.
- [ ] CI: testy regresyjne uruchamiane przy każdej zmianie kontraktu.
- [ ] Wyniki zatwierdzone przez architekta systemu.

---

## Pułapki

- **Test tylko gałęzi TRUE** twardego warunku R6 — nie certyfikuje decyzji
  binarnej; FALSE musi być osobnym TC.
- **ExpectedVault bez walidacji schematem** — test przechodzi mimo że wyjście
  złamałoby KANAŁ 2. Zawsze walidować przez TBD-06.
- **Brak testu POMINIĘTA** — system, który nie testuje legalnego `POMINIĘTA`,
  może mylić je z FAIL i blokować eksport bez powodu.
- **Pominięcie PETL WARIANT C (STOP KONSULTACYJNY)** — najrzadsza, najgroźniejsza
  ścieżka; musi mieć własny TC.

---

## Warunek zamknięcia TBD

> Kompletne przypadki testowe dla kontraktów BLOKUJĄCYCH; testy wykonane na
> środowisku testowym i zielone; wyniki zatwierdzone przez architekta systemu;
> CI pipeline uruchamia testy regresyjne dla każdego kontraktu przy każdej zmianie.

---

## Powiązania

- Kontrakty: [`../contracts/`](../contracts/), [`../contracts/_schema.md`](../contracts/_schema.md)
- Orchestrator: [`../contracts/danaco-contract-orchestrator.md`](../contracts/danaco-contract-orchestrator.md)
- Schemat wyjścia (walidacja): [`tbd-06-vault-json-schema.md`](tbd-06-vault-json-schema.md)
- Dekompozycja dual: [`tbd-05-kontrakty-dualne.md`](tbd-05-kontrakty-dualne.md)
- Streszczenia (KROK 0 delty akta): [`tbd-01-streszczenia-impl.md`](tbd-01-streszczenia-impl.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
