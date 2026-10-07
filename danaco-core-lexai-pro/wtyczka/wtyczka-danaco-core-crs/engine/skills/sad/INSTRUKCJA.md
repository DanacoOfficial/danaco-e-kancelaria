---
name: sad-instrukcja
description: |
  Instrukcja operacyjna modułu zbiorczego Danaco Sad (Próbny sąd (red team linii wiodącej)): adwersaryjna weryfikacja osi pisma w pętli PETL×3 — werdykt BRONI SIĘ / UPADA / DO PRZEBUDOWY. Metoda — pipeline delegacji do komponentów danaco-* w kolejności ustalonej przez runner.py -> plan(); zapis do sekcji vault `werdykt_sedziego`; zakazy i wynik operacyjny w treści. Pełny zakres roli i zespołu modułu — patrz SKILL.md tego samego katalogu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Instrukcja operacyjna — Danaco Sad (Próbny sąd (red team linii wiodącej))
<!-- GENEROWANE przez skrypty/generuj_etapy.py z MODULY_ZBIORCZE i rejestru agentów — nie edytuj ręcznie -->

## Kiedy uruchomić
Gdy sprawa wchodzi w fazę: adwersaryjna weryfikacja osi pisma w pętli PETL×3 — werdykt BRONI SIĘ / UPADA / DO PRZEBUDOWY. To jedne z siedmiu „widocznych drzwi"
Case–Delta — wchodzisz raz, a moduł prowadzi przez właściwy zespół komponentów.

## Metoda — pipeline delegacji (kolejność z `runner.py` → `plan()`)
1. `/danaco-sedzia` — Próbny sąd — obalenie wiodącej linii.

Po każdym kroku deleguj ocenę: `orchestrator_deleguj(katalog_sprawy, sygnatura,
<komponent>, rygor)` → **DALEJ** albo **ZAWRÓĆ** (uzupełnij braki przed następnym krokiem).

## Zasilanie vault
Moduł zasila sekcje: `werdykt_sedziego`. Zapis przez `sprawa_zapisz_sekcje`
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
zasilone sekcje vault `werdykt_sedziego`; raport DALEJ/ZAWRÓĆ per komponent dla prowadzącego.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
