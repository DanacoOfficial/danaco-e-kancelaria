---
name: danaco-tool-kontrakt
description: >-
  Narzędzie MCP — zwraca pełny kontrakt wybranego etapu pipeline: wymagane sekcje, progi
  ilościowe wg rygoru (rygor/szkic/audyt), obowiązujące reguły oraz twarde zakazy. Na wejściu
  przyjmuje samą nazwę etapu (case, akta, ratio, strategia, sad, redakcja lub alias silnika),
  na wyjściu zwraca strukturę z sekcjami, progami, regułami, zakazami i numerami bramek.
  Agent czyta kontrakt przed pracą etapu, by znać warunki przejścia bramki wyjścia.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-kontrakt — specyfikacja narzędzia

> Walidacja i uruchomienie **kontraktu etapu** — zwraca wymagane sekcje, progi (per
> rygor), reguły i zakazy obowiązujące agenta w danym etapie.

---

## 1. Tożsamość narzędzia

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-kontrakt` |
| **Alias rozpoznawczy** | `tool` |
| **Alias engine (underscore)** | `kontrakt_etap` *(rodzina `kontrakt_`)* |
| **Rodzina** | SPECJALISTYCZNE (infrastruktura kontraktowa; cross-etap) |
| **Tryb** | **RO** |
| **Powiązany etap / komponent** | wszystkie etapy · `contracts/danaco-contract-[etap].md` · komponent infra `danaco-orchestrator` |
| **Bramki** | brama wejścia każdego etapu (warunek startu) |

---

## 2. Cel i rola (metodyka)

Kontrakt to **prawo wewnętrzne etapu**: definiuje, co agent MUSI wyprodukować (wymagane
sekcje), na jakim poziomie (progi per rygor), wg jakich reguł i czego mu NIE WOLNO
(zakazy). Narzędzie zwraca pełny kontrakt etapu — agent czyta go **przed** pracą, by
znać warunki przejścia bramki wyjścia.

To realizacja inwariantu **1 kontrakt = 1 agent = 1 etap = 1 dokument z 2 delegaturami**:
delegaturą bazową (CZĘŚĆ I — nowa sprawa) i delegaturą delta (CZĘŚĆ II — sprawa w toku).
Narzędzie udostępnia treść kontraktu silnikowi/agentowi;
pełny dokument metodyczny leży w `contracts/`.

### Rygory

| Rygor | Znaczenie |
|---|---|
| `rygor` | pełny zakres analiz (produkcja) — wszystkie progi egzekwowane |
| `szkic` | obniżone progi (wstępna ocena) — z jawną adnotacją |
| `audyt` | progi + dodatkowe kontrole integralności |

---

## 3. Parametry wejściowe

| Nazwa | Typ | Wymag. | Opis |
|---|---|:--:|---|
| `etap` | `string` | **TAK** | Nazwa etapu: `case` \| `akta` \| `ratio` \| `strategia` \| `sad` \| `redakcja` (oraz aliasy engine: `DanacoCase`, `DanacoLex`, `DanacoRatio`, `DanacoFlow`, `DanacoContra`, `DanacoTrigger`, `DanacoStudio`, `DanacoGate`, `DanacoReach`, `DanacoDiagnostic`). |

**Format wejścia:** JSON / string.

> ⚠ **Rozbieżność nazewnicza (kanon↔engine).** Kanon docs używa nazw etapów
> `case/akta/ratio/strategia/sad/redakcja`; engine `kontrakt_etap` operuje na nazwach
> komponentowych (`DanacoCase`, `DanacoLex`…). Faza silnika zapewnia mapowanie
> etap→klucz kontraktu (patrz `_index.md`, nota o mapowaniu).

---

## 4. Format wyjścia (koperta)

```json
{ "ok": true, "wersja": "1.0", "ostrzezenia": [], "dane": {
  "etap": "ratio",
  "wymagane_sekcje": ["podstawy", "orzecznictwo", "subsumpcja", "argumentacja"],
  "progi": {"rygor": {"min_kotwic": 1, "min_orzeczen_per_teza": 1, "prowenancja": "1:1"}},
  "reguly": ["każdy cytat = wywołanie bazy LEX (bramka 3)",
             "kotwica 5-elementowa: norma/próg/fakt/dowód/skutek"],
  "zakazy": ["cytat bez pinpointu", "subsumpcja pod nieaktualne brzmienie normy"],
  "bramki": [3, 7, 8]
}}
```

Nieznany etap → `{"_brak": true, "etap": "...", "dostepne": [...]}` w `dane`.

---

## 5. Kody błędów

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `E_KONTRAKT_001` | Nieznany etap | użyj nazwy z listy `dostepne`. |
| `E_KONTRAKT_002` | Kontrakt etapu nie zdefiniowany w rejestrze | eskalacja — brak kontraktu blokuje start etapu. |

---

## 6. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| idempotentność | TAK |
| timeout | 5 000 ms |
| retry | NIE |
| efekty uboczne | brak (RO) |

---

## 7. Zależności

- **Repo:** rejestr kontraktów (generowany z YAML — nie edytować ręcznie po stronie silnika).
- **Narzędzia:** poprzedza `danaco-tool-etap-waliduj` (kontrakt = wzorzec walidacji).
- **Orchestrator:** czyta kontrakt przed delegacją etapu (`orchestrator-router`).

---

## 8. Reguły brzegowe i uwagi metodyczne (learning)

- **Kontrakt czyta się przed pracą, nie po.** Agent zna progi i zakazy zanim zacznie —
  inaczej trafi na bramkę wyjścia nieprzygotowany.
- **Zakazy są twarde.** „Cytat bez pinpointu" to nie ostrzeżenie, lecz FAIL bramki 3.
- **Rygor `szkic` wymaga adnotacji.** Obniżone progi muszą być jawne (POMINIĘTA-podobna
  transparentność) — nigdy ciche obniżenie.

> **Jak myśleć jak prawnik:** zanim wejdziesz na salę, znasz reguły dowodowe tej
> instancji. Kontrakt etapu to te reguły — co musisz wykazać, czym, i czego sąd nie
> przyjmie.

**Powiązania:** `../../contracts/_schema.md` · `../../contracts/danaco-contract-ratio.md`
*(i pozostałe per etap)* · `danaco-tool-etap-waliduj.md` ·
`../orchestrator/danaco-tool-orchestrator-router.md` *(jeśli obecny)*.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
