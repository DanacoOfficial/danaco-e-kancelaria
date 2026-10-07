---
name: redakcja
description: |
  MODUŁ Danaco Redakcja (Redakcja i kontrola pisma) — widoczne drzwi spinające komponenty danaco-* w jeden pipeline delegacji, którym orchestrator zarządza wprost (bez warstwy pośredniej). Zakres: redakcja pisma we wzorcu sądowym, linter stylu, zarzuty zaskarżeniowe, zabezpieczenie roszczenia, doręczenia. Komponenty: Generowanie artefaktów i pisma; linter językowy / styl ekspercki; zarzuty zaskarżeniowe; zabezpieczenie roszczenia; doręczenia i e-składanie. Uruchom: danaco redakcja.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---
<!-- GENEROWANE przez skrypty/generuj_etapy.py z MODULY_ZBIORCZE i rejestru agentów — nie edytuj ręcznie -->

# Danaco Redakcja — Redakcja i kontrola pisma (moduł zbiorczy „widocznych drzwi")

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

**Danaco Redakcja** to jedne z **siedmiu drzwi Case–Delta** — prowadzi sprawę przez
właściwy zespół komponentów `danaco-*` w stałej kolejności, bez konieczności
osobnej znajomości wszystkich 33 komponentów. Zakres modułu: redakcja pisma we wzorcu sądowym, linter stylu, zarzuty zaskarżeniowe, zabezpieczenie roszczenia, doręczenia.

**Komponenty za drzwiami** (kolejność delegacji z `runner.py` → `plan()`):
`/danaco-studio` · `/danaco-styl` · `/danaco-zarzuty` · `/danaco-zabezpieczenie` · `/danaco-doreczenia`.

**Zespół modułu:** Generowanie artefaktów i pisma (Redactor plenus); linter językowy / styl ekspercki (Stilista); zarzuty zaskarżeniowe (Faber querelarum); zabezpieczenie roszczenia (Tutor pignoris); doręczenia i e-składanie (Apparitor).

**Przejmuje rolę dawnych, skasowanych skilli `etap-*`:** `etap-redakcja`.

## Zakres kompetencyjny etapu

Ten skill obejmuje cały etap: opisuje komponenty (moduły) wgrane do etapu,
ich skille składowe i metodykę prawniczą każdego z nich, tak by agent etapu poznał
cały etap z jednego miejsca — bez wchodzenia osobno w 33 komponenty. Każdy
krok poniżej podaje, **co robi** dany moduł (synteza jego metody prawniczej) i odsyła
do jego pełnego skilla `/danaco-studio`–stylu (`skills/danaco-*/SKILL.md`) po szczegóły.
Kolejność kroków wynika z kontraktu złożonego etapu (`runner.py` → `plan()`); ocenę
jakości po każdym kroku rozstrzyga Orchestrator (`orchestrator_deleguj` → DALEJ/ZAWRÓĆ) —
bramki 0–9, próbny sąd i Gate/Sentinel należą do Orchestratora, nie do tego etapu.

## Kolejność wykonania (obowiązkowa)

### Krok 1. Generowanie artefaktów i pisma (Redactor plenus) — `danaco-studio`
**Co robi:** Wytwórstwo dokumentów: pakiet brandowany (mapa sprawy, karta kontrolna, analiza prawna 14-sekcyjna, memorandum) oraz pismo procesowe we wzorcu A–J + Bibliografia (dwa szablony operatora: obszerne/krótkie wg klasy profilu) z utrwalonych szablonów. Brief pisma (11 elementów) to punkt kontrolny prowadzącego (`orchestrator_checkpoint`) — akceptacja przed redakcją (bramki 4, 6, 8).
Wykonaj pełną metodę skilla **`/danaco-studio`** (`skills/danaco-studio/SKILL.md`).
Bramki audytu: 4, 6, 8 · artefakt **Pakiet brandowany + Brief (11 elementów) + Pismo A–I**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoStudio", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 2. linter językowy / styl ekspercki (Stilista) — `danaco-styl`
**Co robi:** Język ekspercki pisma: ton stanowczy (eliminacja hedgingu „wydaje się”, „być może”), most argumentacyjny teza→norma→autorytet→skutek, pełny pinpoint cytatu, brak pustych konkluzji. Pismo to stanowisko, nie sprawozdanie; progi jakości rosną z rygorem (bramka 6).
Wykonaj pełną metodę skilla **`/danaco-styl`** (`skills/danaco-styl/SKILL.md`).
Bramki audytu: 6 · artefakt **Raport lintu językowego (Gate 6)**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoStyl", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 3. zarzuty zaskarżeniowe (Faber querelarum) — `danaco-zarzuty`
**Co robi:** Zarzuty zaskarżeniowe (apelacja, zażalenie, skarga kasacyjna) jako konstrukcja procesowa, nie wyraz żalu: każdy zarzut = zaskarżone rozstrzygnięcie + naruszony przepis w PRAWIDŁOWYM formacie + wpływ uchybienia na wynik. Hierarchia i granice zaskarżenia; źle skonstruowany zarzut jest procesowo bezsilny (bramka 5).
Wykonaj pełną metodę skilla **`/danaco-zarzuty`** (`skills/danaco-zarzuty/SKILL.md`).
Bramki audytu: 5 · artefakt **Analiza prawna**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoZarzuty", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 4. zabezpieczenie roszczenia (Tutor pignoris) — `danaco-zabezpieczenie`
**Co robi:** Zabezpieczenie roszczenia: dwie konieczne przesłanki — uprawdopodobnienie roszczenia ORAZ interes prawny (art. 730[1] § 1 KPC), dobór sposobu, opłata i termin, redakcja wniosku z poszanowaniem zakazu zaspokojenia roszczenia. Instrument o dużej sile, udzielany szybko — stąd przesłanek nie traktuje się formalnie (bramki 1, 2).
Wykonaj pełną metodę skilla **`/danaco-zabezpieczenie`** (`skills/danaco-zabezpieczenie/SKILL.md`).
Bramki audytu: 1, 2 · artefakt **Analiza prawna**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoZabezpieczenie", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 5. doręczenia i e-składanie (Apparitor) — `danaco-doreczenia`
**Co robi:** Doręczenia i e-składanie — warstwa wyjściowa do świata w granicach kontroli człowieka: przygotowanie pisma do kanału (e-Doręczenia, Portal Informacyjny, EPU) z checklistą oraz rejestr doręczeń wiązany z terminami (od doręczenia biegną terminy). GRANICA: kwalifikowany podpis i samo złożenie pozostają czynnością człowieka (bramka 1).
Wykonaj pełną metodę skilla **`/danaco-doreczenia`** (`skills/danaco-doreczenia/SKILL.md`).
Bramki audytu: 1 · artefakt **Analiza prawna**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoDoreczenia", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

## Zasilanie vault (sekcje pisane przez moduł)

Moduł zasila sekcje vault: **`artefakty`, `gate_raport`, `briefing`** (sync-back nadpisuje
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
  uruchamia preset zbiorczy `redakcja` (parametr `parametry.modul = "redakcja"`,
  `komponenty` = lista z PLAN-u).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
