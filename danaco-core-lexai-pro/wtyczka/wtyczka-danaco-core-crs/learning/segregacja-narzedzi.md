---
name: segregacja-narzedzi
description: >-
  Dokument opisuje segregację narzędzi danaco-tool-* według roli i etapu:
  rodziny wyłączne dla orchestratora (router, armata, checkpoint, takeover,
  log), rodzina studio wyłącznie dla redakcji z wyjątkiem takeover, tryb RO/RW
  oraz dwutrybowe narzędzie gate-audyt (na poziomie modułu u agenta vs
  finałowy re-audyt 0–9 u orchestratora). Zawiera tabelę przypisań, mapę
  bramek wg modułu, regułę statusu POMINIĘTA i listę kontrolną przed
  uruchomieniem narzędzia.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning cross-etapowy — Segregacja narzędzi: orchestrator vs agent

> Dokument metodyczny dla **orchestratora i wszystkich agentów**. Uczy, **które
> narzędzie wolno uruchomić której roli i na którym etapie** — oraz dlaczego pewne
> rodziny narzędzi są zamknięte (`danaco-tool-studio-*` wyłącznie redakcja) i czym
> różni się audyt bramki per-moduł od finałowego. Segregacja narzędzi to operacyjna
> twarz segregacji uprawnień z [`architektura-agentowa.md`](architektura-agentowa.md).

---

## 1. Dlaczego narzędzia są segregowane — zasada „kompetencja = uprawnienie"

W kancelarii aplikant nie ma dostępu do pieczęci kancelarii ani do systemu wysyłki
pism do sądu — nie dlatego, że jest niegodny zaufania, lecz dlatego, że **te czynności
należą do innej roli i niosą inną odpowiedzialność**. Tak samo tu: dostęp do narzędzia
jest pochodną roli i etapu. Narzędzie eksportujące, narzędzie redakcyjne, narzędzie
audytu finałowego — każde jest „pieczęcią" przypisaną do konkretnej kompetencji.

> **Teza:** Kto ma uprawnienie do narzędzia, ma też odpowiedzialność za skutek jego
> użycia. Segregacja narzędzi = segregacja odpowiedzialności zawodowej (art. 355 § 2 KC —
> należyta staranność profesjonalisty).

---

## 2. Mapa rodzin narzędzi (kanon `danaco-tool-*`)

Pełny katalog: [`../tools/_index.md`](../tools/_index.md). Tu — przypisanie rodzin
do ról i etapów (kto wolno uruchomić).

| Rodzina | Podkatalog | Kto uruchamia | Etap / kontekst |
|---|---|---|---|
| `danaco-tool-lex-*` | `tools/lex/` | agent | ratio, redakcja (RO — odczyt bazy LEX) |
| `danaco-tool-sprawa-*` | `tools/sprawa/` | agent (zapis do swojego vault), orchestrator (init, projekcja, diff) | wszystkie |
| `danaco-tool-pdf-*` / `-ocr-*` | `tools/pdf-ocr/` | agent | akta (ekstrakcja dokumentów) |
| `danaco-tool-styl-*` | `tools/styl/` | agent | redakcja (warstwa językowa) |
| `danaco-tool-studio-*` | `tools/studio/` | **WYŁĄCZNIE redakcja** (agent) + orchestrator przy takeover | redakcja |
| `danaco-tool-orchestrator-*` | `tools/orchestrator/` | **WYŁĄCZNIE orchestrator** | sterowanie/eksport |
| `danaco-tool-gate-audyt` | `tools/orchestrator/` | agent (per-moduł) **i** orchestrator (finał) | dwa tryby — sekcja 5 |
| `danaco-tool-hub-*` | `tools/hub/` | orchestrator / warstwa Hub | I/O z operatorem |
| specjalistyczne (`compas`, `sentinel`, `sedzia-*`, `prognoza`, `ugoda`, `terminy`, `doreczenia`) | `tools/specjalistyczne/` | agent właściwego etapu | per komponent |

### 2.1 Tryb RO / RW (kontrakt dostępu)

```
Token statyczny (Bearer)        → pełny dostęp RO + RW
OAuth scope danaco.read         → WYŁĄCZNIE narzędzia RO
OAuth scope danaco.write        → narzędzia RW (kontekst envelope._DOSTEP_RW)
Narzędzie RW bez uprawnień      → koperta błędu BRAK_UPRAWNIEN_ZAPISU
```

Reguła praktyczna: narzędzia czytające bazę (LEX, odczyt vault, projekcja, diff) są RO;
narzędzia zmieniające stan sprawy (`sprawa-init`, `sprawa-zapisz`, log, eksport) są RW.

---

## 3. Narzędzia WYŁĄCZNIE orchestratora

Rodzina `danaco-tool-orchestrator-*` jest **zamknięta dla agentów**. To narzędzia
sterowania całością — gdyby agent mógł je uruchomić, naruszyłby zasadę „agent nie
arbitruje i nie eksportuje".

| Narzędzie | Funkcja | Dlaczego tylko orchestrator |
|---|---|---|
| `danaco-tool-orchestrator-router` | wybór ścieżki bazowa/delta/etap, routing etapów | routing = decyzja kierownicza, nie wykonawcza |
| `danaco-tool-orchestrator-armata` | kalkulacja siły linii **S = 0.4·min(ogniwa) + 0.6·EV** (geom-EV, P8) | ocena siły = arbitraż, nie tworzenie linii |
| `danaco-tool-orchestrator-checkpoint` | eskalacja STOP konsultacyjny → Danaco Chat → operator | tylko orchestrator komunikuje się z operatorem w bramkach |
| `danaco-tool-orchestrator-takeover` | przejęcie etapu po 3×FAIL (R2, chirurgiczne) z dossier 3 prób | przejęcie roli agenta = wyłączna kompetencja orchestratora |
| `danaco-tool-orchestrator-log` | append do `danaco-log` (nieusuwalny) | jeden właściciel dziennika = orchestrator |

> **Kontrprzykład.** Agent strategii chce sam policzyć siłę swojej linii formułą S,
> żeby „udowodnić", że jest dobra. **ZAKAZ** — `danaco-tool-orchestrator-armata` liczy
> S w pętli PETL po stronie orchestratora (trzecia, niezależna pozycja). Agent liczący
> własną siłę = bias autorstwa, którego cała architektura ma unikać.

---

## 4. `danaco-tool-studio-*` — WYŁĄCZNIE redakcja

Rodzina `studio` to narzędzia **produkcji ostatecznej warstwy pisma**: synteza analizy
do formatu artefaktu, złożenie draftu, render. SPEC stanowi jednoznacznie:
`studio/ → danaco-tool-studio-* (WYŁĄCZNIE redakcja)`.

| Narzędzie | Funkcja |
|---|---|
| `danaco-tool-studio-analiza` | synteza warstwy analitycznej pisma (z przesianego dorobku) |
| `danaco-tool-studio-artefakt` | złożenie artefaktu (karta/mapa/analiza/memorandum/draft) |
| `danaco-tool-studio-render` | render do postaci finalnej (szablon A–G / A–D) |
| `danaco-tool-docx-pdf` | konwersja szablonu DOCX → PDF (KANAŁ 1) |

### 4.1 Dlaczego studio jest zamknięte poza redakcją

Gdyby agent ratio czy strategii mógł użyć `studio-render`, **renderowałby pismo na
podstawie nieukończonej analizy** — z pominięciem mikroredakcji, finałowego re-audytu
bramek i mostu argumentacyjnego. Powstałby PDF „prawie gotowy", który operator mógłby
omyłkowo potraktować jak produkt finalny. Studio domyka łańcuch **dopiero w redakcji**,
po przejściu strategia ⇄ sad, bo dopiero wtedy treść jest dojrzała do utrwalenia.

> **Zasada czystości brandowej.** PDF brandowy powstaje wyłącznie z treści, która
> przeszła pełny pipeline i finał Gate. Studio uruchomione wcześniej złamałoby tę
> zasadę — dlatego jest fizycznie odcięte od wcześniejszych etapów.

### 4.2 Wyjątek: takeover redakcji

Jedyny przypadek, gdy orchestrator dotyka `studio`, to **takeover chirurgiczny etapu
redakcji** (3×FAIL agenta redakcji). Wtedy orchestrator uzupełnia feralny element
przez właściwe narzędzie studio — ale nadal chirurgicznie (tylko wadliwy fragment),
z adnotacją STAN 2. To nie wyłom w regule „studio = redakcja", lecz jej rozszerzenie:
orchestrator **wchodzi w buty agenta redakcji**, więc działa w jego przestrzeni narzędzi.

---

## 5. `danaco-tool-gate-audyt` — per-moduł vs finał

To **jedno narzędzie w dwóch trybach**, rozróżnianych po tym, **kto i kiedy** je
uruchamia. Rozróżnienie jest kluczowe metodycznie.

```
╔═══════════════════════════════════════════════════════════════════════════════╗
║ TRYB PER-MODUŁOWY (przyrostowy)                                               ║
║   Kto:    AGENT, w trakcie własnej pracy                                      ║
║   Kiedy:  po każdym module etapu (fail-fast)                                  ║
║   Zakres: PODZBIÓR bramek właściwy dla danego modułu                          ║
║   Cel:    złapać błąd NAJWCZEŚNIEJ — zanim spropaguje się dalej w pipeline    ║
╠═══════════════════════════════════════════════════════════════════════════════╣
║ TRYB FINAŁOWY (pełny re-audyt)                                                ║
║   Kto:    ORCHESTRATOR, po M5 redakcji, przed eksportem                       ║
║   Kiedy:  RAZ — jedyne miejsce pełnego re-audytu 0–9                          ║
║   Zakres: WSZYSTKIE bramki 0–9 razem                                          ║
║   Cel:    siatka bezpieczeństwa — wychwycić niespójności na STYKU etapów      ║
╚═══════════════════════════════════════════════════════════════════════════════╝
```

### 5.1 Dlaczego dwa tryby, a nie jeden audyt na końcu

Gdyby wszystkie bramki uruchamiać dopiero na finale, błąd z etapu case (np. zły reżim
procesowy) ujawniłby się dopiero po przejściu całego pipeline — kosztownie, z cofaniem
całego łańcucha. Bramki **przyrostowe (per-moduł)** łapią błąd najwcześniej (fail-fast).
Finał jest **siatką bezpieczeństwa**: re-audytuje wszystko razem, bo na styku etapów
powstają niespójności niewidoczne lokalnie — np. cytat zgodny w ratio, ale niespójny
z brzmieniem przepisanym do pisma w redakcji (rozjazd bramki 8).

### 5.2 Przyporządkowanie bramek per moduł (skrót — pełna tabela w `system-bramek-0-9.md`)

```
case      M2:0   M3:1   M4:7
akta      M3:2,7 M4:7   M5:1   M6:2
ratio     M1:3   M2:3,8 M3:7   M4:2,7,8   M5:7,8
strategia M1:7   M3:7,9 M4:9
sad       per-iteracja: 9   M2:7
redakcja  M1:0,4 M2:6   M3:5   M4:1,2   M5:4,6,8   FINAŁ: 0–9 (orchestrator)
```

> **Wzorzec rozumowania.** Agent pyta po każdym module: „które ryzyko zawodowe powstało
> w tym module i czy odpowiednia bramka je sprawdziła?". Nie czeka na finał z błędem,
> który mógł złapać natychmiast. Finał nie jest substytutem czujności agenta — jest
> ostatnią linią obrony.

---

## 6. Reguła POMINIĘTA dla narzędzi audytu (P2 — progi egzekwowane, nie udawane)

Narzędzie `gate-audyt` na bramce **bez danych** NIE zwraca PASS. Zwraca status
**POMINIĘTA** z obligatoryjną adnotacją przyczyny. To zasada uczciwości: brak danych
to nie sukces, lecz **jawna luka**. Symulowanie PASS = ukrycie luki, najpodstępniejszy
rodzaj wady. Szczegóły protokołu POMINIĘTA — [`system-bramek-0-9.md`](system-bramek-0-9.md) §4.

---

## 7. Mentalna lista kontrolna przed uruchomieniem narzędzia

```
  [ ] Czy moja rola (orchestrator/agent) ma dostęp do tej rodziny?   → tabela §2
  [ ] Czy to mój etap? (np. studio tylko w redakcji)
  [ ] Czy narzędzie RW, a ja mam scope danaco.write?
  [ ] gate-audyt: per-moduł (ja agent) czy finał (orchestrator)?     → §5
  [ ] orchestrator-*: czy na pewno jestem orchestratorem?            → §3
  [ ] Czy wynik audytu = POMINIĘTA został zaadnotowany?              → §6
```

---

## Powiązania

- Poprzednio: [`architektura-agentowa.md`](architektura-agentowa.md) (segregacja uprawnień)
- Dalej: [`dwie-sciezki-wywolania.md`](dwie-sciezki-wywolania.md) →
  [`regula-3-strike.md`](regula-3-strike.md) →
  [`system-bramek-0-9.md`](system-bramek-0-9.md)
- Katalog narzędzi: [`../tools/_index.md`](../tools/_index.md)
- Kontrakt: [`../contracts/danaco-contract-orchestrator.md`](../contracts/danaco-contract-orchestrator.md) (SEKCJA 2 bramki)
- Indeks learning: [`_index.md`](_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
