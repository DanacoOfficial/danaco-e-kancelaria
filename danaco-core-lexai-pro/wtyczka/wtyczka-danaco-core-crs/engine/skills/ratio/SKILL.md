---
name: ratio
description: |
  MODUŁ Danaco Ratio (Prawo i subsumpcja) — widoczne drzwi spinające komponenty danaco-* w jeden pipeline delegacji, którym orchestrator zarządza wprost (bez warstwy pośredniej). Zakres: podstawy prawne z prowenancją, orzecznictwo, kontrola konstytucyjno-konwencyjna oraz subsumpcja i argumentacja. Komponenty: Sonda dostępności prawa z bazy LEX (krok niezależny) (Custos accessus); Praca z prawem — nawigacja LEX i prowenancja (Inquisitor iuris). Uruchom: danaco ratio.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---
<!-- GENEROWANE przez skrypty/generuj_etapy.py z MODULY_ZBIORCZE i rejestru agentów — nie edytuj ręcznie -->

# Danaco Ratio — Prawo i subsumpcja (moduł zbiorczy „widocznych drzwi")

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

**Danaco Ratio** to jedne z **siedmiu drzwi Case–Delta** — prowadzi sprawę przez
właściwy zespół komponentów `danaco-*` w stałej kolejności, bez konieczności
osobnej znajomości wszystkich 33 komponentów. Zakres modułu: podstawy prawne z prowenancją, orzecznictwo, kontrola konstytucyjno-konwencyjna oraz subsumpcja i argumentacja.

**Komponenty za drzwiami** (kolejność delegacji z `runner.py` → `plan()`):
`/danaco-sentinel` · `/danaco-lex` · `/danaco-orzecznictwo` · `/danaco-zgodnosc` · `/danaco-subsumpcja` · `/danaco-flow`.

**Zespół modułu:** Sonda dostępności prawa z bazy LEX (krok niezależny) (Custos accessus); Praca z prawem — nawigacja LEX i prowenancja (Inquisitor iuris); linie orzecznicze (Lector iudicii); kontrola konst.-konwencyjna (Custos constitutionis); Subsumpcja klasyczna — kotwica 5-elementowa i PVP (Subsumptor evidens); Argumentacja nieoczywista (Subsumptor inveniens).

**Przejmuje rolę dawnych, skasowanych skilli `etap-*`:** `etap-prawo`, `etap-subsumpcja`.

## Zakres kompetencyjny etapu

Ten skill obejmuje cały etap: opisuje komponenty (moduły) wgrane do etapu,
ich skille składowe i metodykę prawniczą każdego z nich, tak by agent etapu poznał
cały etap z jednego miejsca — bez wchodzenia osobno w 33 komponenty. Każdy
krok poniżej podaje, **co robi** dany moduł (synteza jego metody prawniczej) i odsyła
do jego pełnego skilla `/danaco-sentinel`–stylu (`skills/danaco-*/SKILL.md`) po szczegóły.
Kolejność kroków wynika z kontraktu złożonego etapu (`runner.py` → `plan()`); ocenę
jakości po każdym kroku rozstrzyga Orchestrator (`orchestrator_deleguj` → DALEJ/ZAWRÓĆ) —
bramki 0–9, próbny sąd i Gate/Sentinel należą do Orchestratora, nie do tego etapu.

## Kolejność wykonania (obowiązkowa)

### Krok 1. Sonda dostępności prawa z bazy LEX (krok niezależny) (Custos accessus) — `danaco-sentinel`
**Co robi:** Sonda go/no-go PRZED pracą prawną, nie bramka sama w sobie: weryfikuje dostępność i spójność bazy Danaco LEX (LEX_TRACE) na dzień zdarzenia. Werdykt GO/NO-GO eskaluje do checkpointu prowadzącego przy NO-GO; zasila bramkę 1, nie posiada własnej bramki 0–9 (mechanizm odrębny od DanacoGate).
Wykonaj pełną metodę skilla **`/danaco-sentinel`** (`skills/danaco-sentinel/SKILL.md`).
Bramki audytu: 3 · artefakt **Raport Sentinel (KONTYNUUJ / DEGRADED / STOP)**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoSentinel", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 2. Praca z prawem — nawigacja LEX i prowenancja (Inquisitor iuris) — `danaco-lex`
**Co robi:** Rdzeń antyhalucynacyjny: KAŻDA podstawa prawna pochodzi z bazy Danaco LEX, nigdy z pamięci. Pakiet prawny (`lex_pakiet`) daje brzmienie + orzecznictwo + komentarz + linie; każde wywołanie zostawia ślad prowenancji (LEX_TRACE). Cytat bez poprzedzającego wywołania jest wykrywany i blokowany (bramka 3); luka w bazie jest odnotowywana wprost, nie uzupełniana z pamięci (bramka 8).
Wykonaj pełną metodę skilla **`/danaco-lex`** (`skills/danaco-lex/SKILL.md`).
Bramki audytu: 3, 8 · artefakt **Dokument operacyjny LEX**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoLex", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 3. linie orzecznicze (Lector iudicii) — `danaco-orzecznictwo`
**Co robi:** Linie orzecznicze i rozbieżności judykatury: hierarchia wagi (uchwały SN z mocą zasad prawnych > orzeczenia SN > apelacyjne > pozostałe), ocena aktualności i kontrola wierności cytatu (`lex_wiernosc_cytatu`), by powołać orzeczenia bezpieczne i wiernie cytowane. Ustala, co sądy RZECZYWIŚCIE orzekają.
Wykonaj pełną metodę skilla **`/danaco-orzecznictwo`** (`skills/danaco-orzecznictwo/SKILL.md`).
Bramki audytu: 3, 8 · artefakt **Analiza prawna**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoOrzecznictwo", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 4. kontrola konst.-konwencyjna (Custos constitutionis) — `danaco-zgodnosc`
**Co robi:** Kontrola konstytucyjno-konwencyjna: wskazanie wzorca (np. art. 2, 32, 45, 64 Konstytucji; art. 6 EKPC, art. 1 Prot. nr 1), test proporcjonalności i ścieżka procesowa (pytanie prawne, skarga konstytucyjna, skarga do ETPC). Argument o niezgodności postawiony niestarannie kompromituje całe pismo — stąd metoda.
Wykonaj pełną metodę skilla **`/danaco-zgodnosc`** (`skills/danaco-zgodnosc/SKILL.md`).
Bramki audytu: 7 · artefakt **Analiza prawna**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoZgodnosc", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 5. Subsumpcja klasyczna — kotwica 5-elementowa i PVP (Subsumptor evidens) — `danaco-subsumpcja`
**Co robi:** Subsumpcja klasyczna — rdzeń rozumowania: kotwica PIĘCIOELEMENTOWA (norma → próg/przesłanka → fakt → dowód → skutek) jako test kompletności; brak choćby jednego elementu czyni subsumpcję niekompletną. Dobiera normy bazowe (≥5) i dodatkowe/wyjątki (≥3), wytycza warianty A/B/C i kandydatów na wiodącą linię.
Wykonaj pełną metodę skilla **`/danaco-subsumpcja`** (`skills/danaco-subsumpcja/SKILL.md`).
Bramki audytu: 2, 7, 8 · artefakt **Raport subsumpcyjny klasyczny (PVP A/B/C)**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoSubsumpcja", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

### Krok 6. Argumentacja nieoczywista (Subsumptor inveniens) — `danaco-flow`
**Co robi:** Argumentacja nieoczywista — warstwa twórcza wzmacniająca subsumpcję klasyczną: ukryty lex specialis, klauzule generalne, synteza międzygałęziowa, wykładnia konstytucyjna i konwencyjna, zasady prawa. Argument musi być prawniczo poprawny i zakotwiczony w źródle — efektowny lecz pusty jest blokowany.
Wykonaj pełną metodę skilla **`/danaco-flow`** (`skills/danaco-flow/SKILL.md`).
Bramki audytu: 7, 8 · artefakt **Raport subsumpcyjny kreatywny**.
Po wykonaniu: `orchestrator_deleguj(katalog_sprawy, sygnatura, "DanacoFlow", rygor)` → **DALEJ** albo **ZAWRÓĆ** z listą braków „wymagane wobec faktyczne” — braki uzupełnij PRZED kolejnym krokiem.

## Zasilanie vault (sekcje pisane przez moduł)

Moduł zasila sekcje vault: **`lex`, `subsumpcje`** (sync-back nadpisuje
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
  uruchamia preset zbiorczy `ratio` (parametr `parametry.modul = "ratio"`,
  `komponenty` = lista z PLAN-u).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
