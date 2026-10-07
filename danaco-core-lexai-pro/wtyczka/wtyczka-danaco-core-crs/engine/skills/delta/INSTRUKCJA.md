---
name: delta-instrukcja
description: |
  Instrukcja operacyjna modułu zbiorczego Danaco Delta (Wznowienie i prowadzenie postępowania): re-run sprawy w toku — nowe zdarzenia, kaskada terminów, egzekucja, doręczenia, chronologia. Metoda — pipeline delegacji do komponentów danaco-* w kolejności ustalonej przez runner.py -> plan(); zapis do sekcji vault `chronologia`, `terminy`; zakazy i wynik operacyjny w treści. Pełny zakres roli i zespołu modułu — patrz SKILL.md tego samego katalogu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Instrukcja operacyjna — Danaco Delta (Wznowienie i prowadzenie postępowania)
<!-- GENEROWANE przez skrypty/generuj_etapy.py z MODULY_ZBIORCZE i rejestru agentów — nie edytuj ręcznie -->

## Kiedy uruchomić
Gdy sprawa wchodzi w fazę: re-run sprawy w toku — nowe zdarzenia, kaskada terminów, egzekucja, doręczenia, chronologia. To jedne z siedmiu „widocznych drzwi"
Case–Delta — wchodzisz raz, a moduł prowadzi przez właściwy zespół komponentów.

## Metoda — pipeline delegacji (kolejność z `runner.py` → `plan()`)
1. `/danaco-update` — Aktualizacja sprawy w toku.
2. `/danaco-event` — Wątek wpadkowy.
3. `/danaco-egzekucja` — egzekucja.
4. `/danaco-reach` — Etap wykonawczy i egzekucyjny.

Po każdym kroku deleguj ocenę: `orchestrator_deleguj(katalog_sprawy, sygnatura,
<komponent>, rygor)` → **DALEJ** albo **ZAWRÓĆ** (uzupełnij braki przed następnym krokiem).

## Zasilanie vault
Moduł zasila sekcje: `chronologia`, `terminy`. Zapis przez `sprawa_zapisz_sekcje`
w obrębie komponentu; sync-back do HUB nadpisuje wyłącznie `POLA_SYNC`.

## Zakazy
- Pomijanie kolejności komponentów z PLAN-u (`plan()` jest kontraktem C-1 modułu).
- Merytoryka w module poza delegacją — moduł to „drzwi", nie agent.
- Stanowisko prawne bez wcześniejszego `lex_*` (LEX_TRACE).
- Zakończenie bez zapisu sekcji do `.danaco-index` i wpisu do `.danaco-log`.

## Wymuszenie
- Każdy krok domknięty `orchestrator_deleguj` (DALEJ); całość — `orchestrator_etap`.
- Audyt jakości bramek właściwych dla komponentów (`gate_audyt`).

## Wynik
Komplet ustaleń modułu w `.danaco-index` (sekcje komponentów) + wpisy `.danaco-log`;
zasilone sekcje vault `chronologia`, `terminy`; raport DALEJ/ZAWRÓĆ per komponent dla prowadzącego.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
