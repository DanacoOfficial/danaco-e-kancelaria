---
name: strategia
description: |
  MODUŁ Danaco Strategia (Strategia, kontra, prognoza i ugoda) — widoczne drzwi spinające komponenty danaco-* w jeden pipeline delegacji, którym orchestrator zarządza wprost (bez warstwy pośredniej). Zakres: kontrargumentacja i analiza przeciwnika, synteza wiodącej linii, prognoza/BATNA, kosztorys i widełki ugodowe. Komponenty: Kontrargumentacja — czerwony zespół (Advocatus diaboli); Pogłębiona analiza stanowiska przeciwnego (Explorator). Uruchom: danaco strategia.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---
<!-- GENEROWANE przez skrypty/generuj_etapy.py z MODULY_ZBIORCZE i rejestru agentów — nie edytuj ręcznie -->

# Danaco Strategia — Strategia, kontra, prognoza i ugoda (moduł zbiorczy „widocznych drzwi")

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

**Danaco Strategia** to jedne z **siedmiu drzwi Case–Delta** — prowadzi sprawę przez
właściwy zespół komponentów `danaco-*` w stałej kolejności, bez konieczności
osobnej znajomości wszystkich 33 komponentów. Zakres modułu: kontrargumentacja i analiza przeciwnika, synteza wiodącej linii, prognoza/BATNA, kosztorys i widełki ugodowe.

**Komponenty za drzwiami** (kolejność delegacji z `runner.py` → `plan()`):
`/danaco-contra` · `/danaco-armata` · `/danaco-trigger` · `/danaco-prognoza` · `/danaco-ugoda`.

**Zespół modułu:** Kontrargumentacja — czerwony zespół (Advocatus diaboli); Pogłębiona analiza stanowiska przeciwnego (Explorator); Synteza strategiczna i selekcja armaty (Strategos); scoring/BATNA (Augur litis); widełki ugodowe / spór vs ugoda (Negotiator).

**Przejmuje rolę dawnych, skasowanych skilli `etap-*`:** `etap-kontra`, `etap-strategia`.

## Zakres kompetencyjny etapu

Ten skill obejmuje cały etap: opisuje komponenty (moduły) wgrane do etapu,
ich skille składowe i metodykę prawniczą każdego z nich, tak by agent etapu poznał
cały etap z jednego miejsca — bez wchodzenia osobno w 33 komponenty. Każdy
krok poniżej podaje, **co robi** dany moduł (synteza jego metody prawniczej) i odsyła
do jego pełnego skilla `/danaco-contra`–stylu (`skills/danaco-*/SKILL.md`) po szczegóły.
Kolejność kroków wynika z kontraktu złożonego etapu (`runner.py` → `plan()`); ocenę
jakości po każdym kroku rozstrzyga Orchestrator (`orchestrator_deleguj` → DALEJ/ZAWRÓĆ) —
bramki 0–9, próbny sąd i Gate/Sentinel należą do Orchestratora, nie do tego etapu.

## Kolejność wykonania (obowiązkowa)

### Krok 1. Kontrargumentacja — czerwony zespół (Advocatus diaboli) — `danaco-contra`
**Co robi:** Kontrargumentacja w trybie czerwonego zespołu: macierz ≥6 kontrargumentów przeciwnika w sześciu wymiarach ataku, z ripostą i oceną ryzyka dla każdego, naniesiona na graf sprawy. Cel obronny — uprzedzić atak ripostą w piśmie i wzmocnić najsłabsze punkty, zanim staną się celem (bramka 7).
Wykonaj pełną metodę skilla **`/danaco-contra`** (`skills/danaco-contra/SKILL.md`).
Bramki audytu: 7 · artefakt **Macierz kontrargumentów**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoContra", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 2. Pogłębiona analiza stanowiska przeciwnego (Explorator) — `danaco-armata`
**Co robi:** Pogłębione, ofensywne podważenie stanowiska przeciwnika (dwa równoległe przebiegi: konstrukcja własnej linii + dekompozycja narracji przeciwnika w grafie), zakończone argumentacją OBALAJĄCĄ jego najsilniejszą linię, odporną na powracające zarzuty. Uruchamiana selektywnie przez Orchestrator (`orchestrator_armata`) tam, gdzie nie wystarczy odeprzeć — trzeba obalić.
Wykonaj pełną metodę skilla **`/danaco-armata`** (`skills/danaco-armata/SKILL.md`).
Bramki audytu: —.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoArmata", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 3. Synteza strategiczna i selekcja armaty (Strategos) — `danaco-trigger`
**Co robi:** Synteza strategiczna: konwergencja ustaleń diagnostyki, prawa, subsumpcji i kontrargumentacji w JEDNĄ decyzję — wybór wiodącej linii (najsilniejszy łańcuch grafu od faktu do skutku), plan pism w cyklu sprawy, ocena szans. Pozostałe warianty stają się rezerwą argumentacyjną (bramki 7, 9).
Wykonaj pełną metodę skilla **`/danaco-trigger`** (`skills/danaco-trigger/SKILL.md`).
Bramki audytu: 7, 9 · artefakt **Synteza strategiczna**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoTrigger", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 4. scoring/BATNA (Augur litis) — `danaco-prognoza`
**Co robi:** Prognoza procesowa, ryzyko i BATNA — rachunek, nie wróżba: szanse z siły wiodącej linii i ryzyk z kontrargumentacji, trzy scenariusze (optymistyczny / bazowy / pesymistyczny) i próg ugodowy. Nie obiecuje wyniku; szacuje z materiału sprawy, opatrzonego prowenancją (bramka 9).
Wykonaj pełną metodę skilla **`/danaco-prognoza`** (`skills/danaco-prognoza/SKILL.md`).
Bramki audytu: 9 · artefakt **Analiza prawna**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoPrognoza", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 5. widełki ugodowe / spór vs ugoda (Negotiator) — `danaco-ugoda`
**Co robi:** Analiza ugodowa jako porównanie wartości oczekiwanych: z prognozy ilościowej (`prognoza_ilosciowa`: EV sporu, P(wygranej), rozkład) i WPS wyznacza widełki (próg odejścia, równowaga, kotwica) i ocenia ofertę PRZYJMIJ/NEGOCJUJ/ODRZUĆ. Bez wartości oczekiwanej jawnie odmawia rekomendacji.
Wykonaj pełną metodę skilla **`/danaco-ugoda`** (`skills/danaco-ugoda/SKILL.md`).
Bramki audytu: — · artefakt **Analiza prawna**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoUgoda", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

## Zasilanie vault (sekcje pisane przez moduł)

Moduł zasila sekcje vault: **`ryzyko`, `briefing`, `prognoza_scenariusze`, `ugoda`** (sync-back nadpisuje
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
  uruchamia preset zbiorczy `strategia` (parametr `parametry.modul = "strategia"`,
  `komponenty` = lista z PLAN-u).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
