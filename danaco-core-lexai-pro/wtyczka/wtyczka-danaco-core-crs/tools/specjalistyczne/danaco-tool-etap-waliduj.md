---
name: danaco-tool-etap-waliduj
description: >-
  Narzędzie MCP — waliduje warunki wejścia i wyjścia etapu pipeline, konfrontując kontrakt
  etapu (progi z narzędzia kontrakt) z faktycznym stanem sprawy w .danaco-index. Na wejściu
  przyjmuje katalog i sygnaturę sprawy, nazwę etapu oraz rygor walidacji, na wyjściu zwraca
  werdykt PASS lub FAIL z listą progów niespełnionych i spełnionych, dla każdego podając parę
  wymagane kontra faktyczne. To egzekutor bramki wyjścia etapu w całym pipeline.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-etap-waliduj — specyfikacja narzędzia

> Walidacja warunków **wejścia/wyjścia etapu** — porównuje stan sprawy z kontraktem
> etapu i zwraca „wymagane vs faktyczne" dla każdego niespełnionego progu.

---

## 1. Tożsamość narzędzia

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-etap-waliduj` |
| **Alias rozpoznawczy** | `tool` |
| **Alias engine (underscore)** | `etap_waliduj` *(rodzina `etap_`)* |
| **Rodzina** | SPECJALISTYCZNE (walidator etapów; cross-etap) |
| **Tryb** | **RO** |
| **Powiązany etap / komponent** | wszystkie etapy · `contracts/danaco-contract-[etap].md` · komponent infra `danaco-gate` |
| **Bramki** | egzekutor bramki **wyjścia etapu** (warunek przejścia do następnego) |

---

## 2. Cel i rola (metodyka)

To **bramka mierzona liczbą**: bierze kontrakt etapu (progi z `danaco-tool-kontrakt`) i
konfrontuje go z **faktycznym stanem sprawy** w `.danaco-index`. Dla każdego
niespełnionego progu zwraca parę **wymagane vs faktyczne** — agent wie dokładnie, czego
brakuje do przejścia.

To realizacja **P2 (progi ilościowe egzekwowane)** — kontrakt deklaruje próg, walidator
go egzekwuje. Bez tego narzędzia etapy „przechodziłyby na słowo", co było źródłem dryfu
prozy w górę od kodu.

### Miejsce w pipeline

```
START etapu ──► [kontrakt: jakie progi?] ──► PRACA AGENTA ──► [etap-waliduj: spełnione?]
                  danaco-tool-kontrakt                          danaco-tool-etap-waliduj
                                                                      │
                                                        ┌─────────────┴─────────────┐
                                                     SPEŁNIONE                   NIESPEŁNIONE
                                                  → bramka wyjścia PASS        → lista luk → retry
                                                  → następny etap              → (3×FAIL → takeover R2)
```

---

## 3. Parametry wejściowe

| Nazwa | Typ | Wymag. | Opis |
|---|---|:--:|---|
| `katalog_sprawy` | `string (path)` | **TAK** | Ścieżka repo sprawy (`.danaco-rejestr`). |
| `sygnatura` | `string` | **TAK** | Sygnatura sprawy (klucz w index). |
| `etap` | `string` | **TAK** | Etap do walidacji (kanon: `case`…`redakcja`; engine: `DanacoCase`…). |
| `rygor` | `string` | nie | `rygor` (domyślnie) \| `szkic` \| `audyt`. |

**Format wejścia:** JSON.

---

## 4. Format wyjścia (koperta)

```json
{ "ok": true, "wersja": "1.0", "ostrzezenia": [], "dane": {
  "etap": "akta",
  "rygor": "rygor",
  "werdykt": "FAIL",
  "niespelnione": [
    {"prog": "min_z_pinpointem", "wymagane": 15, "faktyczne": 9, "luka": 6},
    {"prog": "min_sprzecznosci", "wymagane": 3, "faktyczne": 1, "luka": 2}
  ],
  "spelnione": [
    {"prog": "min_wczytanych", "wymagane": 30, "faktyczne": 34}
  ]
}}
```

`werdykt ∈ PASS | FAIL`; FAIL gdy lista `niespelnione` niepusta.

---

## 5. Kody błędów

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `E_ETAP_WALIDUJ_001` | Nieznany etap | użyj nazwy z listy etapów (jak `danaco-tool-kontrakt`). |
| `E_ETAP_WALIDUJ_002` | Brak sprawy / index nieczytelny | wymuszenie `danaco-tool-sprawa-init` / naprawa repo. |
| `E_ETAP_WALIDUJ_003` | Kontrakt etapu niezdefiniowany | eskalacja (brak wzorca walidacji). |

---

## 6. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| idempotentność | TAK |
| timeout | 8 000 ms |
| retry | NIE |
| efekty uboczne | brak (RO — czysta walidacja; ślad bramki rejestruje orchestrator) |

---

## 7. Zależności

- **Repo:** czyta `.danaco-index` (stan faktyczny per etap).
- **Narzędzia:** wzorzec progów z `danaco-tool-kontrakt`; wynik konsumuje
  `danaco-tool-gate-audyt` / orchestrator (bramka wyjścia).
- **Orchestrator:** FAIL → retry; 3×FAIL → `danaco-tool-orchestrator-takeover` (R2).

---

## 8. Reguły brzegowe i uwagi metodyczne (learning)

- **„Wymagane vs faktyczne" jest aktem oskarżenia luki.** Nie zwraca „FAIL" gołego —
  pokazuje dokładnie, ile brakuje, by agent wiedział co poprawić.
- **POMINIĘTA nie symuluje PASS.** Jeśli próg jest świadomie pominięty (np. korelacje
  bez portfolio-indeksu), walidator oznacza POMINIĘTA z adnotacją — nigdy cichy PASS.
- **Rygor `szkic` obniża progi jawnie.** Walidacja w trybie szkic zwraca obniżone progi
  z adnotacją — transparentność obowiązkowa.

> **Jak myśleć jak prawnik:** przejście etapu to nie deklaracja „zrobione", lecz
> wykazanie, że spełniono mierzalne warunki. Walidator jest sędzią tej kompletności —
> liczbą, nie wrażeniem.

**Powiązania:** `danaco-tool-kontrakt.md` · `../../contracts/danaco-contract-akta.md`
*(i pozostałe)* · `../../orchestrator/gate-system.md` ·
`../../learning/system-bramek-0-9.md` · `../../learning/regula-3-strike.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
