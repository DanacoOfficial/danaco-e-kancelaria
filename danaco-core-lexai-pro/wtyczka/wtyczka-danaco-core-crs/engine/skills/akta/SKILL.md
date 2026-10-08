---
name: akta
description: |
  MODUŁ Danaco Akta (Analiza akt i dowodu) — widoczne drzwi spinające komponenty danaco-* w jeden pipeline delegacji, którym orchestrator zarządza wprost (bez warstwy pośredniej). Zakres: diagnostyka akt, mapa dowodów, ciężar i luki dowodowe. Komponenty: Narzędzia dokumentowe (OCR/PDF/skład); wczytanie techniczne (OCR) i pomiar pokrycia akt; Diagnostyka akt i rekonstrukcja stanu faktycznego; ciężar i luki dowodowe; streszczenia dla każdego dokumentu akt sprawy. Uruchom: danaco akta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---
<!-- GENEROWANE przez skrypty/generuj_etapy.py z MODULY_ZBIORCZE i rejestru agentów — nie edytuj ręcznie -->

# Danaco Akta — Analiza akt i dowodu (moduł zbiorczy „widocznych drzwi")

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

**Danaco Akta** to jedne z **siedmiu drzwi Case–Delta** — prowadzi sprawę przez
właściwy zespół komponentów `danaco-*` w stałej kolejności, bez konieczności
osobnej znajomości wszystkich 33 komponentów. Zakres modułu: diagnostyka akt, mapa dowodów, ciężar i luki dowodowe.

**Komponenty za drzwiami** (kolejność delegacji z `runner.py` → `plan()`):
`/danaco-tools` · `/danaco-compas` · `/danaco-diagnostic` · `/danaco-proof` · `/danaco-streszczenia`.

**Zespół modułu:** Narzędzia dokumentowe (OCR/PDF/skład) (Faber documenti); wczytanie techniczne (OCR) i pomiar pokrycia akt (Mensor actorum); Diagnostyka akt i rekonstrukcja stanu faktycznego (Anatomista actorum); ciężar i luki dowodowe (Onus probandi); streszczenia dla każdego dokumentu akt sprawy (Epitomator).

**Przejmuje rolę dawnych, skasowanych skilli `etap-*`:** `etap-diagnostyka`.

## Zakres kompetencyjny etapu

Ten skill obejmuje cały etap: opisuje komponenty (moduły) wgrane do etapu,
ich skille składowe i metodykę prawniczą każdego z nich, tak by agent etapu poznał
cały etap z jednego miejsca — bez wchodzenia osobno w 33 komponenty. Każdy
krok poniżej podaje, **co robi** dany moduł (synteza jego metody prawniczej) i odsyła
do jego pełnego skilla `/danaco-tools`–stylu (`skills/danaco-*/SKILL.md`) po szczegóły.
Kolejność kroków wynika z kontraktu złożonego etapu (`runner.py` → `plan()`); ocenę
jakości po każdym kroku rozstrzyga Orchestrator (`orchestrator_deleguj` → DALEJ/ZAWRÓĆ) —
bramki 0–9, próbny sąd i Gate/Sentinel należą do Orchestratora, nie do tego etapu.

## Kolejność wykonania (obowiązkowa)

### Krok 1. Narzędzia dokumentowe (OCR/PDF/skład) (Faber documenti) — `danaco-tools`
**Co robi:** Zasób wykonawczy, nie analityczny: doprowadza surowy materiał akt (PDF, skany, obrazy) do postaci nadającej się do analizy — ekstrakcja tekstu i tabel, OCR, hash, porównanie wersji, oraz skład DOCX→PDF przy finalizacji pisma. Dostarcza materiał, nie ustala faktów; bez bramek własnych.
Wykonaj pełną metodę skilla **`/danaco-tools`** (`skills/danaco-tools/SKILL.md`).
Bramki audytu: —.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoTools", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 2. wczytanie techniczne (OCR) i pomiar pokrycia akt (Mensor actorum) — `danaco-compas`
**Co robi:** Silnik pokrycia: mierzy kompletność i spójność zbioru akt wg progów P2 (min. 30 wczytanych dokumentów, 15 z pinpointem, 5 kluczowych, 3 sprzeczności) i zwraca listę niespójności — sam nie orzeka PASS/FAIL, dostarcza pomiar dla bramki 2 (pokrycie dowodowe) i bramki 7 (integralność indeksu).
Wykonaj pełną metodę skilla **`/danaco-compas`** (`skills/danaco-compas/SKILL.md`).
Bramki audytu: 2 · artefakt **Analiza prawna**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoCompas", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 3. Diagnostyka akt i rekonstrukcja stanu faktycznego (Anatomista actorum) — `danaco-diagnostic`
**Co robi:** Diagnostyka akt i rekonstrukcja stanu faktycznego: normalizacja dokumentów (struktura PDF, OCR, tabele) → ekstrakcja faktów z PRZYPISANIEM dowodowym (pinpoint „D-12”, „k. 45”; fakt bez dowodu = blokada, bramka 2), identyfikacja podmiotów, oś czasu jako dowód, korelacje krossdok i mapa dowodowa. Równolegle dekomponuje narrację przeciwnika w sześciu wymiarach.
Wykonaj pełną metodę skilla **`/danaco-diagnostic`** (`skills/danaco-diagnostic/SKILL.md`).
Bramki audytu: 2, 7 · artefakt **Mapa sprawy + Karta kontrolna + Raport dekonstrukcyjny**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoDiagnostic", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 4. ciężar i luki dowodowe (Onus probandi) — `danaco-proof`
**Co robi:** Analiza dowodowa: rozkład ciężaru dowodu (art. 6 KC, art. 232 KPC) — powód dowodzi faktów prawotwórczych, pozwany tamujących i niweczących. Rozpoznaje fakty bezsporne/notoryjne i domniemania (odwracają ciężar), mapuje tezy do dowodów, wykrywa luki dowodowe i formułuje wnioski dowodowe domykające luki.
Wykonaj pełną metodę skilla **`/danaco-proof`** (`skills/danaco-proof/SKILL.md`).
Bramki audytu: 2 · artefakt **Analiza prawna**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoProof", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 5. streszczenia dla każdego dokumentu akt sprawy (Epitomator) — `danaco-streszczenia`
**Co robi:** Sporządza zwięzłe, indeksowalne streszczenie każdego dokumentu akt — paliwo dla twardego warunku powrotu do akt (filtr relacyjny R6) używanego później w module delta. Bez bramek własnych; obecnie w trybie zastępczym do czasu docelowego narzędzia streszczeń (TBD-01).
Wykonaj pełną metodę skilla **`/danaco-streszczenia`** (`skills/danaco-streszczenia/SKILL.md`).
Bramki audytu: 2 · artefakt **Analiza prawna**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoStreszczenia", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

## Zasilanie vault (sekcje pisane przez moduł)

Moduł zasila sekcje vault: **`dowody`** (sync-back nadpisuje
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
  uruchamia preset zbiorczy `akta` (parametr `parametry.modul = "akta"`,
  `komponenty` = lista z PLAN-u).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
