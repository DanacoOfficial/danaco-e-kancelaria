---
name: case
description: |
  MODUŁ Danaco Case (Wszczęcie i ramowanie sprawy) — widoczne drzwi spinające komponenty danaco-* w jeden pipeline delegacji, którym orchestrator zarządza wprost (bez warstwy pośredniej). Zakres: przyjęcie i ramowanie — reżim, rola, forum, terminy materialne, koszty, powiązania portfela. Komponenty: Wszczęcie i ramowanie sprawy; właściwość i forum; terminy/przedawnienie; kosztorys/WPS; powiązania, res iudicata, litispendencja i kontekst portfela spraw. Uruchom: danaco case.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---
<!-- GENEROWANE przez skrypty/generuj_etapy.py z MODULY_ZBIORCZE i rejestru agentów — nie edytuj ręcznie -->

# Danaco Case — Wszczęcie i ramowanie sprawy (moduł zbiorczy „widocznych drzwi")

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

**Danaco Case** to jedne z **siedmiu drzwi Case–Delta** — prowadzi sprawę przez
właściwy zespół komponentów `danaco-*` w stałej kolejności, bez konieczności
osobnej znajomości wszystkich 33 komponentów. Zakres modułu: przyjęcie i ramowanie — reżim, rola, forum, terminy materialne, koszty, powiązania portfela.

**Komponenty za drzwiami** (kolejność delegacji z `runner.py` → `plan()`):
`/danaco-wszczecie` · `/danaco-forum` · `/danaco-terminy` · `/danaco-koszty` · `/danaco-korelacje`.

**Zespół modułu:** Wszczęcie i ramowanie sprawy (Referens causae); właściwość i forum (Index fori); terminy/przedawnienie (Custos temporis); kosztorys/WPS (Computator sumptuum); powiązania, res iudicata, litispendencja i kontekst portfela spraw (Nexus causarum).

**Przejmuje rolę dawnych, skasowanych skilli `etap-*`:** `etap-wejscie`.

## Zakres kompetencyjny etapu

Ten skill obejmuje cały etap: opisuje komponenty (moduły) wgrane do etapu,
ich skille składowe i metodykę prawniczą każdego z nich, tak by agent etapu poznał
cały etap z jednego miejsca — bez wchodzenia osobno w 33 komponenty. Każdy
krok poniżej podaje, **co robi** dany moduł (synteza jego metody prawniczej) i odsyła
do jego pełnego skilla `/danaco-wszczecie`–stylu (`skills/danaco-*/SKILL.md`) po szczegóły.
Kolejność kroków wynika z kontraktu złożonego etapu (`runner.py` → `plan()`); ocenę
jakości po każdym kroku rozstrzyga Orchestrator (`orchestrator_deleguj` → DALEJ/ZAWRÓĆ) —
bramki 0–9, próbny sąd i Gate/Sentinel należą do Orchestratora, nie do tego etapu.

## Kolejność wykonania (obowiązkowa)

### Krok 1. Wszczęcie i ramowanie sprawy (Referens causae) — `danaco-wszczecie`
**Co robi:** Wszczęcie i ramowanie sprawy — pierwsza decyzja strategiczna, nie formalność. Ustala reżim procesowy i rolę (aktywna/pasywna; reżimu nie zakłada domyślnie — wymusza potwierdzenie), cel i tryb, WPS, właściwość/forum oraz terminy i przedawnienie liczone względem daty bieżącej. Zakłada rejestr (`sprawa_init`) i metrykę — jedno źródło prawdy sprawy. Artefakt: Case Header (bramki 0, 1).
Wykonaj pełną metodę skilla **`/danaco-wszczecie`** (`skills/danaco-wszczecie/SKILL.md`).
Bramki audytu: 0, 1 · artefakt **Case Header**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoWszczecie", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 2. właściwość i forum (Index fori) — `danaco-forum`
**Co robi:** Ustala drogę sądową: reżim procesowy, właściwość rzeczową i miejscową, tryb postępowania oraz klasyfikację pisma wszczynającego. Zabezpiecza fundament proceduralny całego pipeline'u — `zdarzenie.data` (R1) pod bramką 0 (KRYTYCZNA): brak tej daty to automatyczny FAIL bramki, nie ostrzeżenie.
Wykonaj pełną metodę skilla **`/danaco-forum`** (`skills/danaco-forum/SKILL.md`).
Bramki audytu: 0 · artefakt **Analiza prawna**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoForum", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 3. terminy/przedawnienie (Custos temporis) — `danaco-terminy`
**Co robi:** Analiza temporalna i intertemporalna: OBLICZA termin (konkretna data + liczba dni), nie deklaruje. Trzy rodzaje terminów (ustawowe, sądowe, zawite/prekluzyjne), reguły końca terminu, przedawnienie i prawo właściwe w czasie. Zarzut przedawnienia stawia wyłącznie po ustaleniu, że termin RZECZYWIŚCIE upłynął (bramka 1).
Wykonaj pełną metodę skilla **`/danaco-terminy`** (`skills/danaco-terminy/SKILL.md`).
Bramki audytu: 1 · artefakt **Analiza prawna**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoTerminy", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 4. kosztorys/WPS (Computator sumptuum) — `danaco-koszty`
**Co robi:** Kalkulacja kosztów postępowania jako element strategii: WPS, opłaty sądowe (stała/stosunkowa/tymczasowa), wynagrodzenie pełnomocnika obu stron i wydatki, ryzyko kosztowe (art. 98 KPC — odpowiedzialność za wynik) oraz przesłanki zwolnienia od kosztów. Reżim: UKSC (cywilny), wpis w PPSA (sądowoadministracyjny).
Wykonaj pełną metodę skilla **`/danaco-koszty`** (`skills/danaco-koszty/SKILL.md`).
Bramki audytu: 1 · artefakt **Analiza prawna**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoKoszty", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 5. powiązania, res iudicata, litispendencja i kontekst portfela spraw (Nexus causarum) — `danaco-korelacje`
**Co robi:** Ostatni krok etapu Case: osąd o powiązaniach sprawy z portfelem (wzmacniają czy osłabiają linię wiodącą), obligatoryjne badanie blokad formalnych (res iudicata, litispendencja, art. 386 § 6 KPC) i sygnalizacja wzorca cross-portfolio (bramka 7, częściowo `POMINIĘTA` bez indeksu portfela).
Wykonaj pełną metodę skilla **`/danaco-korelacje`** (`skills/danaco-korelacje/SKILL.md`).
Bramki audytu: 7 · artefakt **Analiza prawna**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoKorelacje", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

## Zasilanie vault (sekcje pisane przez moduł)

Moduł zasila sekcje vault: **`koszty`** (sync-back nadpisuje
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
  uruchamia preset zbiorczy `case` (parametr `parametry.modul = "case"`,
  `komponenty` = lista z PLAN-u).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
