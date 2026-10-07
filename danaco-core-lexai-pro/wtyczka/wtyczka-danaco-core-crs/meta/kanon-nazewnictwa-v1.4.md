---
name: kanon-nazewnictwa-v1.4
description: >-
  Kanon nazewnictwa repozytorium Danaco Core CRS: definiuje pięć schematów
  slugów z aliasami rozpoznawczymi (skill, agent, contract, tool, mod),
  regułę unifikacji kontraktów v3 (kontrakt→contract), rozstrzygnięte
  kolizje etap–komponent (danaco-case→danaco-wszczecie,
  danaco-ratio→danaco-subsumpcja), konwencję plików (SKILL.md, agent.md,
  danaco-mod-*), namespace modułów wg etapu, grupowanie narzędzi
  danaco-tool-* oraz procedurę weryfikacji unikalności nowego elementu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kanon Nazewnictwa — v1.4 + v3 (obowiązujący)

> Jednolity system nazw repozytorium Danaco Core CRS. Kanon jest **prawem
> twardym**: każda nazwa pliku, komponentu, agenta, kontraktu, modułu i narzędzia
> musi być zgodna z poniższymi schematami. Cel: każda nazwa niesie informację o
> **typie elementu** (alias rozpoznawczy) i jest **unikalna** w całej domenie.

---

## 0. Dlaczego kanon jest twardy

Repozytorium nie jest magazynem plików — jest **mapą domeny**. Na każdej nazwie
ciąży zasada unikalności: jedna nazwa = dokładnie jeden element systemu. Bez
twardego kanonu pojawiają się trzy patologie:

1. **Kolizje** — dwa elementy o tej samej nazwie (np. etap `danaco-case` i
   komponent `danaco-case`) → niejednoznaczność routingu i odwołań.
2. **Nieczytelność typu** — z nazwy nie wiadomo, czy to skill, agent, kontrakt,
   narzędzie czy moduł → deweloper musi otwierać plik, by zrozumieć jego rolę.
3. **Dryf** — różne pliki nazywają to samo różnie → utrata spójności krzyżowej.

Kanon eliminuje wszystkie trzy: **alias rozpoznawczy** koduje typ w nazwie,
a **weryfikacja unikalności** wyklucza kolizje.

---

## 1. Schematy nazw z aliasami rozpoznawczymi

| Schemat | Alias rozpoznawczy | Zastosowanie |
|---|---|---|
| `danaco-[nazwa]` | `skill` | Etapy, skille/komponenty, artefakty, infrastruktura |
| `danaco-agent-[etap]` | `agent` | Agenci operacyjni (jeden per etap, bez dublowania) |
| `danaco-contract-[nazwa]` | `contract` | Kontrakty etapów i orchestratora (wszystkie) |
| `danaco-tool-[nazwa]` | `tool` | Narzędzia MCP (kanoniczne call-names) |
| `danaco-mod-[nazwa]` | `mod` | Moduły operacyjne etapów |

**Reguła czytania aliasu:** deweloper identyfikuje typ elementu po prefiksie nazwy
bez czytania treści. `danaco-agent-ratio` to agent; `danaco-contract-ratio` to
kontrakt; `danaco-mod-subsumpcja` to moduł; `danaco-tool-lex-szukaj` to narzędzie.

---

## 2. Zmiana v3 — unifikacja kontraktów

> **Zmiana v3:** `danaco-kontrakt-*` → `danaco-contract-*`

Powód: ujednolicenie do jednego aliasu `contract`. Polskie „kontrakt” i angielskie
„contract” współistniały — to dryf. v3 ustala jeden schemat. Dotyczy **wszystkich**
plików kontraktowych w `contracts/`:

| Przed v3 | Po v3 (obowiązujące) |
|---|---|
| `danaco-kontrakt-orchestrator.md` | `danaco-contract-orchestrator.md` |
| `danaco-kontrakt-case.md` | `danaco-contract-case.md` |
| `danaco-kontrakt-akta.md` | `danaco-contract-akta.md` |
| `danaco-kontrakt-ratio.md` | `danaco-contract-ratio.md` |
| `danaco-kontrakt-strategia.md` | `danaco-contract-strategia.md` |
| `danaco-kontrakt-sad.md` | `danaco-contract-sad.md` |
| `danaco-kontrakt-redakcja.md` | `danaco-contract-redakcja.md` |
| `danaco-kontrakt-delta.md` | *archiwizowany* → logika przeniesiona do `danaco-contract-orchestrator.md` |

---

## 3. Reguła konwencji plików

| Plik | Alias | Typ elementu |
|---|---|---|
| `SKILL.md` | `skill` | Skill wywoływany przez LLM (jeden per etap/komponent) |
| `danaco-contract-[etap].md` | `contract` | Kontrakt dualny (2 delegatury: bazowa + delta) |
| `danaco-contract-orchestrator.md` | `contract` | Kontrakt master orchestratora (wielosekcyjny) |
| `agent.md` | `agent` | Definicja agenta (rola, uprawnienia, vault) |
| `danaco-mod-[nazwa].md` | `mod` | Moduł operacyjny etapu |
| `contract.md` (w `components/`) | `contract` | Kontrakt wywołania komponentu |
| `[temat]-overview.md` | — | Wstęp learning per etap |
| `TBD.md` | — | Znacznik elementu wymagającego decyzji przed produkcją |

**Reguła brzegowa — `SKILL.md` vs `agent.md`:** w katalogu etapu współistnieją oba.
`SKILL.md` = punkt wywołania skilla etapu przez LLM. `agent.md` = definicja agenta
operacyjnego (jego rola, uprawnienia zapisu, vault). Nie dublują się — skill jest
interfejsem, agent jest wykonawcą.

---

## 4. Konflikty rozwiązane w v1.4

Dwie kolizje etap↔komponent rozwiązano przez zmianę nazwy komponentu (etap zachowuje
nazwę bazową, bo jest węzłem pipeline):

| Poprzednia nazwa | Nowa nazwa | Powód |
|---|---|---|
| `danaco-case` (komponent) | `danaco-wszczecie` | Kolizja z etapem `danaco-case` |
| `danaco-ratio` (komponent) | `danaco-subsumpcja` | Kolizja z etapem `danaco-ratio` |

**Zasada rozstrzygania kolizji:** gdy etap i komponent walczą o nazwę, **etap
wygrywa** (jest jednostką pipeline i routingu), komponent dostaje nazwę opisową
oddającą jego funkcję (`wszczecie` = inicjacja sprawy; `subsumpcja` = rdzeń pracy
ratio).

---

## 5. Weryfikacja unikalności nazw kanonicznych

| Element | Slug kanoniczny | Alias | Kolizje | Status |
|---|---|---|---|---|
| Etap case | `danaco-case` | skill | brak (komponent → `danaco-wszczecie`) | ✓ |
| Etap akta | `danaco-akta` | skill | brak | ✓ |
| Etap ratio | `danaco-ratio` | skill | brak (komponent → `danaco-subsumpcja`) | ✓ |
| Etap strategia | `danaco-strategia` | skill | brak | ✓ |
| Etap sad | `danaco-sad` | skill | brak | ✓ |
| Etap redakcja | `danaco-redakcja` | skill | brak | ✓ |
| Etap delta | `danaco-delta` | skill | brak | ✓ |
| Komponent wszczęcie | `danaco-wszczecie` | skill | — | ✓ |
| Komponent subsumpcja | `danaco-subsumpcja` | skill | — | ✓ |
| Kontrakt orchestratora | `danaco-contract-orchestrator` | contract | — | ✓ NOWY |
| Kontrakt agenta case | `danaco-contract-case` | contract | — | ✓ |
| Agent case | `danaco-agent-case` | agent | — | ✓ |
| Tool lex | `danaco-tool-lex-szukaj` | tool | — | ✓ |
| Moduł subsumpcja | `danaco-mod-subsumpcja` | mod | — | ✓ |

**Metoda weryfikacji unikalności** (procedura przy dodawaniu nowego elementu):

```
KROK 1: Ustal alias (skill / agent / contract / tool / mod).
KROK 2: Zbuduj slug wg schematu aliasu.
KROK 3: Przeszukaj registry komponentów + drzewo katalogów na kolizję sluga.
KROK 4: IF kolizja z etapem → zmień nazwę elementu nie-etapowego (zasada §4).
        IF kolizja w obrębie tego samego aliasu → element już istnieje (nie dubluj).
KROK 5: Zapisz w meta/mapa-pokrycia-37.md (komponent) lub właściwym indeksie.
```

---

## 6. Konwencja modułów i ich namespace

Moduły (`danaco-mod-[nazwa]`) żyją **w obrębie etapu** (`stages/[etap]/modules/`).
Nazwa modułu jest unikalna **globalnie** (nie tylko w etapie), by uniknąć
dwuznaczności w odwołaniach krzyżowych. Przykłady namespace:

| Etap | Moduły (slug) |
|---|---|
| case | `danaco-mod-inicjacja`, `-wlasciwosc`, `-terminy-koszty`, `-korelacje` |
| akta | `danaco-mod-ocr`, `-streszczenia`, `-rekonstrukcja`, `-dekompozycja`, `-harmonogram`, `-mapa-dowodowa` |
| ratio | `danaco-mod-sentinel`, `-podstawy`, `-orzecznictwo-ratio`, `-zgodnosc`, `-subsumpcja`, `-argumentacja` |
| strategia | `danaco-mod-contra`, `-armata`, `-trigger`, `-prognoza`, `-ugoda` |
| sad | `danaco-mod-atak-analiza`, `-atak-teza` |
| redakcja | `danaco-mod-brief`, `-jezyk`, `-zarzuty`, `-zabezpieczenie`, `-pismo`, `-doreczenia` |
| delta (warunkowe) | `danaco-mod-delta-egzekucja`, `-klauzula`, `-terminy`, `-ugoda`, `-zabezpieczenie`, `-incydent` |

**Reguła brzegowa:** moduł `orzecznictwo` w ratio nosi suffix `-ratio`
(`danaco-mod-orzecznictwo-ratio`), by odróżnić go od komponentu
`danaco-orzecznictwo`. Podobnie moduł delta nosi prefiks `delta-`, by oddzielić
moduły warunkowe od modułów re-runu.

---

## 7. Konwencja narzędzi (`danaco-tool-*`)

Narzędzia grupowane są po domenie funkcjonalnej w `tools/`:

| Grupa katalogu | Wzorzec sluga | Przykład |
|---|---|---|
| `lex/` | `danaco-tool-lex-*` | `danaco-tool-lex-szukaj` |
| `sprawa/` | `danaco-tool-sprawa-*` | `danaco-tool-sprawa-diff` |
| `pdf-ocr/` | `danaco-tool-pdf-*`, `danaco-tool-ocr-*` | `danaco-tool-ocr-pdf` |
| `styl/` | `danaco-tool-styl-*` | `danaco-tool-styl-waliduj` |
| `studio/` | `danaco-tool-studio-*` | `danaco-tool-studio-render` (WYŁĄCZNIE redakcja) |
| `orchestrator/` | `danaco-tool-orchestrator-*` | `danaco-tool-orchestrator-armata` |
| `hub/` | `danaco-tool-hub-*` | `danaco-tool-hub-pulpit` |
| `specjalistyczne/` | indywidualne | `danaco-tool-compas`, `danaco-tool-sentinel` |

**Mapowanie call-name:** slug kanoniczny `danaco-tool-*` mapuje się na rzeczywisty
call-name MCP w osobnej dokumentacji (`tools/_index.md`). Slug jest stabilny;
call-name może się różnić technicznie.

---

## 8. Reguły brzegowe i pułapki kanonu

| Pułapka | Reguła |
|---|---|
| Mieszanie `kontrakt`/`contract` | Tylko `contract` (v3). Każde `kontrakt-` to dług do naprawy. |
| `danaco-most` vs „most argumentacyjny” | `danaco-most` = infra HUB (skill). „most argumentacyjny” = pojęcie metodyki, NIE plik. |
| `danaco-case` komponent | NIE istnieje — to `danaco-wszczecie` (v1.4). |
| `danaco-ratio` komponent | NIE istnieje — to `danaco-subsumpcja` (v1.4). |
| Dublowanie agenta | Zabronione: 1 agent = 1 etap. Brak `danaco-agent-case-2`. |
| Skill bez aliasu typu | Każdy nowy element MUSI mieć alias — bez aliasu nie wchodzi do repo. |
| Wielkość liter w slugu | Slug zawsze małymi literami, separator `-` (kebab-case). |

---

## 9. Powiązania

- Mapa komponentów (zastosowanie kanonu) → [`mapa-pokrycia-37.md`](mapa-pokrycia-37.md)
- Słownik (definicje aliasów) → [`glossary.md`](glossary.md)
- Dekompozycja etapów → [`dekompozycja-etapow-v7.md`](dekompozycja-etapow-v7.md)
- Drzewo repo i filozofia → [`../README.md`](../README.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
