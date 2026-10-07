---
name: sad
description: |
  MODUŁ Danaco Sad (Próbny sąd (red team linii wiodącej)) — widoczne drzwi spinające komponenty danaco-* w jeden pipeline delegacji, którym orchestrator zarządza wprost (bez warstwy pośredniej). Zakres: adwersaryjna weryfikacja osi pisma w pętli PETL×3 — werdykt BRONI SIĘ / UPADA / DO PRZEBUDOWY. Komponenty: Próbny sąd — obalenie wiodącej linii (Iudex probationis). Uruchom: danaco sad. Zasila sekcje vault: werdykt_sedziego.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---
<!-- GENEROWANE przez skrypty/generuj_etapy.py z MODULY_ZBIORCZE i rejestru agentów — nie edytuj ręcznie -->

# Danaco Sad — Próbny sąd (red team linii wiodącej) (moduł zbiorczy „widocznych drzwi")

> ### ⚠ Granice (przeczytaj najpierw)
> - **Tylko narzędzia `danaco-core`** (`lex_*`, `sprawa_*`, `studio_*`, `gate_*`,
>   `orchestrator_*`, …). **Zakaz** narzędzi systemu/powłoki: PowerShell, Bash,
>   terminala, Windows-MCP, Desktop Commander, menedżera procesów. **Nigdy** nie
>   listuj ani nie zabijaj procesów i nie diagnozuj środowiska.
> - To są **„widoczne drzwi"** — moduł nie robi merytoryki sam: prowadzi przez
>   komponenty `danaco-*` w stałej kolejności (PLAN z `runner.py`) i deleguje
>   ocenę jakości do orkiestratora. Decyzje merytoryczne pozostają u prowadzącego.
> - **Moduł pracuje na sprawie**: wymaga katalogu sprawy z rejestrem. SKILL główny,
>   jedyny punkt wejścia (`SKILL.md` w katalogu głównym wtyczki), już to zweryfikował
>   i — gdy rejestru brakowało — wywołał `sprawa_init` PRZED delegacją do tego
>   modułu; moduł tego sam nie robi.

## Cel i zakres modułu

**Danaco Sad** to jedne z **siedmiu drzwi Case–Delta** — prowadzi sprawę przez
właściwy zespół komponentów `danaco-*` w stałej kolejności, bez konieczności
osobnej znajomości wszystkich 33 komponentów. Zakres modułu: adwersaryjna weryfikacja osi pisma w pętli PETL×3 — werdykt BRONI SIĘ / UPADA / DO PRZEBUDOWY.

**Komponenty za drzwiami** (kolejność delegacji z `runner.py` → `plan()`):
`/danaco-sedzia`.

**Zespół modułu:** Próbny sąd — obalenie wiodącej linii (Iudex probationis).

**Nie przejmuje roli żadnego skasowanego skilla `etap-*`.**

## Zakres kompetencyjny etapu

Ten skill obejmuje cały etap: opisuje komponenty (moduły) wgrane do etapu,
ich skille składowe i metodykę prawniczą każdego z nich, tak by agent etapu poznał
cały etap z jednego miejsca — bez wchodzenia osobno w 33 komponenty. Każdy
krok poniżej podaje, **co robi** dany moduł (synteza jego metody prawniczej) i odsyła
do jego pełnego skilla `/danaco-sedzia`–stylu (`skills/danaco-*/SKILL.md`) po szczegóły.
Kolejność kroków wynika z kontraktu złożonego etapu (`runner.py` → `plan()`); ocenę
jakości po każdym kroku rozstrzyga Orchestrator (`orchestrator_deleguj` → DALEJ/ZAWRÓĆ) —
bramki 0–9, próbny sąd i Gate/Sentinel należą do Orchestratora, nie do tego etapu.

## Kolejność wykonania (obowiązkowa)

### Krok 1. Próbny sąd — obalenie wiodącej linii (Iudex probationis) — `danaco-sedzia`
**Co robi:** Próbny sąd wiodącej linii (instrument Orchestratora — bramka 9, PO Triggerze, PRZED Studiem): niezależny agent ma JĄ OBALIĆ jednym najlepszym ciosem i orzecznictwem obalającym. Werdykt BRONI SIĘ / UPADA / DO PRZEBUDOWY — nie liczba. W docelowej architekturze należy do Orchestratora, nie do agenta etapu.
Wykonaj pełną metodę skilla **`/danaco-sedzia`** (`skills/danaco-sedzia/SKILL.md`).
Bramki audytu: 7, 9 · artefakt **Werdykt próbnego sądu**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoSedzia", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

## Zasilanie vault (sekcje pisane przez moduł)

Moduł zasila sekcje vault: **`werdykt_sedziego`** (sync-back nadpisuje
wyłącznie `POLA_SYNC`). Zapis przez `sprawa_zapisz_sekcje` w obrębie komponentu;
projekcja do pulpitu i sync-back do HUB idą most→`POLA_SYNC`, nie z modułu.

## Domknięcie modułu (obowiązkowe)

1. **Walidacja całości kodem:** po przejściu wszystkich kroków `orchestrator_etap`
   (lub seria `orchestrator_deleguj`) zwraca `{kroki, zatrzymano_na, decyzja_koncowa}`.
   `ZAWRÓĆ`/`CZEKA` wskazuje komponent i braki — wróć do właściwego kroku, uzupełnij,
   powtórz walidację.
2. **Artefakt modułu:** komplet ustaleń w `.danaco-index` (sekcje komponentów) +
   wpisy `.danaco-log`; dokument zbiorczy przez `studio_artefakt`/`studio_analiza_prawna`,
   gdy moduł kończy się materiałem dla prowadzącego.
3. **Raport dla operatora:** zwięźle — co ustalono per komponent, decyzje
   DALEJ/ZAWRÓĆ, otwarte braki, zasilone sekcje vault.

## Zasady wspólne

- Decyzje merytoryczne (wybór wariantu strategii, akceptacja briefu) pozostają po
  stronie prowadzącego.
- Prowenancja: każde stanowisko prawne poprzedzone wywołaniem `lex_*` (LEX_TRACE).
- Pełen tok wszystkich drzwi opisuje ŚCIEŻKA 1 (nowa sprawa) w SKILL-u głównym,
  jedynym punkcie wejścia (`SKILL.md` w katalogu głównym wtyczki) — nie osobny
  skill. Z aplikacji DanacoHUB ten moduł
  uruchamia preset zbiorczy `sad` (parametr `parametry.modul = "sad"`,
  `komponenty` = lista z PLAN-u).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
