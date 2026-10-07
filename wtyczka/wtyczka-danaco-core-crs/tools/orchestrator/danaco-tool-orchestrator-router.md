---
name: danaco-tool-orchestrator-router
description: >-
  Kontrakt API narzędzia orchestrator_router (RO): klasyfikuje stan wejścia sprawy — wariant 1a (brak akt i brak sprawy), 1b (akta na wejściu, brak sprawy) lub 1c (sprawa w toku, delta zdarzeń). Nie zna trójdzielnej klasyfikacji ścieżek (bazowa/delta/etap) ani pól sekwencja i parametry_agenta — to fikcja dawnej wersji dokumentu. Wejście: katalog_sprawy, sygnatura. Wyjście: wariant, pipeline (DanacoEntry/DanacoDissect), opis, akta, rekomendacja, opcjonalnie delta_zdarzen. Brak kontroli hash.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-orchestrator-router — specyfikacja API

---

## 0. Czym jest ten plik

Warstwa **kontraktu API** narzędzia — dokładny, kodem zweryfikowany opis parametrów wejścia,
formatu koperty wyjścia i błędów `orchestrator_router` (`danaco_orchestrator.orchestrator.router_wejscia`).

> **Poprawka wobec wcześniejszej wersji:** ten dokument opisywał wcześniej fikcyjny kontrakt
> (pole ścieżki o trzech wartościach: bazowa, delta, etap; `status: OK|INIT_WYMAGANY|STOP_INTEGRALNOSC`;
> pola `sekwencja`, `parametry_agenta`; kontrola hash przed routingiem) — żaden z tych elementów
> nie istnieje w `router_wejscia()`. Poniżej jest wyłącznie realne zachowanie silnika.

---

## 1. Tożsamość

| Pole | Wartość |
|---|---|
| Nazwa kanoniczna | `danaco-tool-orchestrator-router` |
| Alias engine | `orchestrator_router` → `danaco_orchestrator.orchestrator.router_wejscia` |
| Rodzina | `orchestrator_` |
| Tryb | RO |
| Cel | Klasyfikacja stanu wejścia sprawy (czy są akta, czy sprawa już ma rejestr) i wskazanie pipeline do uruchomienia. |
| Powiązany etap/komponent | Orchestrator — pierwsze wywołanie przed uruchomieniem toku; poprzedza `case`. |
| Zależności | repo VPS (`.danaco-index` — sprawdzenie istnienia, odczyt `zaktualizowano`/diff), katalog sprawy (lista plików akt). |

---

## 2. Parametry wejścia

| Nazwa | Typ | Wymagalność | Opis | Przykład |
|---|---|---|---|---|
| `katalog_sprawy` | string (path) | **wymagany** | Ścieżka katalogu repo sprawy. | `"/srv/danaco/sprawy/II_K_1329-24"` |
| `sygnatura` | string | **wymagany** | Sygnatura akt — identyfikuje sprawę w indeksie. | `"II K 1329/24"` |

**Format wejścia:** JSON. Nieistniejący `katalog_sprawy` NIE jest błędem — brak rejestru i brak
plików akt daje po prostu wariant `1a` (nowa sprawa bez akt).

---

## 3. Format wyjścia (koperta envelope v1.0)

Silnik rozróżnia **trzy warianty** wg dwóch pytań: czy sprawa ma już rejestr (`.danaco-index`)
i czy w katalogu sprawy leżą pliki akt.

**Wariant `1c` — sprawa w toku (rejestr istnieje):**
```json
{
  "ok": true, "wersja": "1.0",
  "dane": {
    "wariant": "1c",
    "pipeline": "DanacoDissect",
    "opis": "sprawa w toku — re-analiza delty (nowe dokumenty/fakty)",
    "akta": ["pozew.pdf", "odpowiedz.pdf"],
    "delta_zdarzen": 3,
    "rekomendacja": "wczytaj nowe dokumenty, policz roznice, aktualizuj sekcje"
  },
  "ostrzezenia": []
}
```

**Wariant `1b` — akta na wejściu, brak rejestru:** jak wyżej, ale `wariant:"1b"`, brak pola
`delta_zdarzen`, `rekomendacja:"DanacoWszczecie -> DanacoDiagnostic -> DanacoLex -> Ratio||Flow -> Contra -> Trigger -> Sedzia -> Studio -> Gate"`.

**Wariant `1a` — nowa sprawa bez akt:** `wariant:"1a"`, `pipeline:"DanacoEntry"`, `akta:[]`,
`rekomendacja:"DanacoWszczecie (wywiad operatora) -> STOP, czekaj na akta"`.

| Pole `dane.*` | Typ | Opis |
|---|---|---|
| `wariant` | enum `1a\|1b\|1c` | Rozpoznany wariant wejścia. |
| `pipeline` | enum `DanacoEntry\|DanacoDissect` | Scenariusz do uruchomienia. |
| `opis` | string | Krótki opis wariantu po polsku. |
| `akta` | string[] | Lista nazw plików akt wykrytych w katalogu sprawy (pusta dla `1a`). |
| `delta_zdarzen` | int | TYLKO dla `1c` — liczba zdarzeń w logu od ostatniej aktualizacji. |
| `rekomendacja` | string | Kolejny krok/sekwencja komponentów, w prostym tekście. |

**Błąd:** `{ "ok": false, "wersja": "1.0", "blad": { "kod", "opis", "szczegoly" } }`.

---

## 4. Kody błędów

Narzędzie nie ma dedykowanych kodów — klasyfikacja nie rzuca wyjątków w normalnym użyciu
(nieistniejący katalog/rejestr to wariant `1a`, nie błąd):

| Kod | Opis | Zachowanie agenta/orchestratora |
|---|---|---|
| `BLAD_WEWNETRZNY` | `.danaco-index` istnieje, ale jest uszkodzony/nieparsowalny podczas odczytu delty | eskaluj do operatora, sprawdź integralność pliku ręcznie |

---

## 5. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| Idempotentność | TAK (RO — czysty odczyt + klasyfikacja, brak efektów ubocznych). |
| Timeout | 5 000 ms |
| Retry | TAK przy `BLAD_WEWNETRZNY` (max 1, bez backoff). |
| Efekty uboczne | Brak (router nie inicjuje agentów, nie pisze do vault/log). |

---

## 6. Powiązania

- Silnik: [`../../danaco_orchestrator/orchestrator.py`](../../../engine/danaco-lexai-pro/danaco_orchestrator/orchestrator.py) (`router_wejscia`)
- Narzędzia wspierające: [`../sprawa/danaco-tool-sprawa-projekcja.md`](../sprawa/danaco-tool-sprawa-projekcja.md), `danaco-tool-sprawa-diff`, `danaco-tool-hash`
- Następnik łańcucha: `danaco-tool-orchestrator-log` (START agenta)
- Indeks API: [`../_index.md`](../_index.md)

---

## 7. Uwagi metodyczne

Router jest **dyspozytorem, nie wykonawcą**. Jego wartość prawnicza to determinizm: ta sama
sprawa w tym samym stanie zawsze trafia w ten sam wariant — `1a` dla nowej sprawy bez akt,
`1b` dla akt na wejściu bez rejestru, `1c` dla sprawy w toku. Rozpoznanie opiera się wyłącznie
na dwóch, tanich do sprawdzenia faktach: czy `.danaco-index` istnieje i czy katalog sprawy
zawiera pliki akt — bez żadnej kontroli integralności (hash) na tym etapie; jeśli integralność
akt ma znaczenie w danym przepływie, sprawdź ją osobno (`danaco-tool-hash`), router tego nie robi.

## 8. Rozbieżności ze SPEC

- Brak — ten dokument opisuje wyłącznie zweryfikowane, realne zachowanie `router_wejscia()`.
  Wcześniejsza wersja opisywała fikcyjny model (trójdzielna klasyfikacja ścieżek bazowa/delta/etap,
  sekwencja, parametry_agenta, kontrola hash) niemający odpowiednika w kodzie; usunięto go w całości
  zamiast oznaczać jako „model logiczny".

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
