---
name: delta
description: |
  MODUŁ Danaco Delta (Wznowienie i prowadzenie postępowania) — widoczne drzwi spinające komponenty danaco-* w jeden pipeline delegacji, którym orchestrator zarządza wprost (bez warstwy pośredniej). Zakres: re-run sprawy w toku — nowe zdarzenia, kaskada terminów, egzekucja, doręczenia, chronologia. Komponenty: Aktualizacja sprawy w toku (Vigil); Wątek wpadkowy (Incidens); egzekucja (Executor realis); Etap wykonawczy i egzekucyjny (Executor). Uruchom: danaco delta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---
<!-- GENEROWANE przez skrypty/generuj_etapy.py z MODULY_ZBIORCZE i rejestru agentów — nie edytuj ręcznie -->

# Danaco Delta — Wznowienie i prowadzenie postępowania (moduł zbiorczy „widocznych drzwi")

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

**Danaco Delta** to jedne z **siedmiu drzwi Case–Delta** — prowadzi sprawę przez
właściwy zespół komponentów `danaco-*` w stałej kolejności, bez konieczności
osobnej znajomości wszystkich 33 komponentów. Zakres modułu: re-run sprawy w toku — nowe zdarzenia, kaskada terminów, egzekucja, doręczenia, chronologia.

**Komponenty za drzwiami** (kolejność delegacji z `runner.py` → `plan()`):
`/danaco-update` · `/danaco-event` · `/danaco-egzekucja` · `/danaco-reach`.

**Zespół modułu:** Aktualizacja sprawy w toku (Vigil); Wątek wpadkowy (Incidens); egzekucja (Executor realis); Etap wykonawczy i egzekucyjny (Executor).

**Przejmuje rolę dawnych, skasowanych skilli `etap-*`:** `etap-egzekucja`.

## Zakres kompetencyjny etapu

Ten skill obejmuje cały etap: opisuje komponenty (moduły) wgrane do etapu,
ich skille składowe i metodykę prawniczą każdego z nich, tak by agent etapu poznał
cały etap z jednego miejsca — bez wchodzenia osobno w 33 komponenty. Każdy
krok poniżej podaje, **co robi** dany moduł (synteza jego metody prawniczej) i odsyła
do jego pełnego skilla `/danaco-update`–stylu (`skills/danaco-*/SKILL.md`) po szczegóły.
Kolejność kroków wynika z kontraktu złożonego etapu (`runner.py` → `plan()`); ocenę
jakości po każdym kroku rozstrzyga Orchestrator (`orchestrator_deleguj` → DALEJ/ZAWRÓĆ) —
bramki 0–9, próbny sąd i Gate/Sentinel należą do Orchestratora, nie do tego etapu.

## Kolejność wykonania (obowiązkowa)

### Krok 1. Aktualizacja sprawy w toku (Vigil) — `danaco-update`
**Co robi:** Aktualizacja sprawy w toku i reakcja na stagnację z dziennika, nie z domysłu: delta + analiza temporalna `.danaco-log` wykrywa brak czynności w istotnym oknie. Rekomenduje czynność równoległą (ponaglenie, wniosek dowodowy, zabezpieczenie, zażalenie) z OBLICZONYM terminem i podstawą prawną — gotową do wykonania.
Wykonaj pełną metodę skilla **`/danaco-update`** (`skills/danaco-update/SKILL.md`).
Bramki audytu: —.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoUpdate", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 2. Wątek wpadkowy (Incidens) — `danaco-event`
**Co robi:** Wątek wpadkowy (zażaleniowy, skargowy, wnioskowy, egzekucyjny) prowadzony jako podsprawa: dziedziczy kontekst sprawy głównej (odczyt grafu tylko-do-odczytu), ale ma własny izolowany strumień i rejestr — zapis wątku nie zanieczyszcza projekcji sprawy głównej. Kieruje do właściwej kompetencji wg charakteru wątku.
Wykonaj pełną metodę skilla **`/danaco-event`** (`skills/danaco-event/SKILL.md`).
Bramki audytu: —.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoEvent", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 3. egzekucja (Executor realis) — `danaco-egzekucja`
**Co robi:** Czynności egzekucyjne: ustalenie/uzyskanie tytułu wykonawczego (tytuł egzekucyjny + klauzula wykonalności, art. 776 KPC — bez niego egzekucja niedopuszczalna), dobór sposobu egzekucji do realnego majątku dłużnika, wniosek do komornika, skarga na czynności komornika (art. 767 KPC) i kalkulacja opłat (bramki 0, 1).
Wykonaj pełną metodę skilla **`/danaco-egzekucja`** (`skills/danaco-egzekucja/SKILL.md`).
Bramki audytu: 0, 1 · artefakt **Analiza prawna**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoEgzekucja", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 4. Etap wykonawczy i egzekucyjny (Executor) — `danaco-reach`
**Co robi:** Etap wykonawczy po korzystnym rozstrzygnięciu — cel ostateczny to zaspokojenie, nie wyrok: klauzula wykonalności (art. 776 KPC), wszczęcie egzekucji, reakcja na czynności komornika (skarga, art. 767 KPC) i rozliczenie kosztów egzekucji (bramki 0, 1).
Wykonaj pełną metodę skilla **`/danaco-reach`** (`skills/danaco-reach/SKILL.md`).
Bramki audytu: 0, 1 · artefakt **Pisma egzekucyjne + Analiza prawna**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoReach", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

## Zasilanie vault (sekcje pisane przez moduł)

Moduł zasila sekcje vault: **`chronologia`, `terminy`** (sync-back nadpisuje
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
  uruchamia preset zbiorczy `delta` (parametr `parametry.modul = "delta"`,
  `komponenty` = lista z PLAN-u).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
