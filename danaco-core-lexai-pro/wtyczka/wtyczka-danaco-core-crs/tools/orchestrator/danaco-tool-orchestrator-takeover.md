---
name: danaco-tool-orchestrator-takeover
description: >-
  Kontrakt dokumentujący mechanizm eskalacji po odrzuceniu werdyktu próbnego sądu — NIE jest to osobne narzędzie MCP (orchestrator_takeover nie istnieje). Realny mechanizm żyje w orchestrator_petla: licznik prób przebudowy osi (limit domyślnie 3); pod limitem zwraca ZAWROC z instrukcją przebudowy od strategia; po przekroczeniu zatrzymuje tok, wymaga decyzji operatora przez orchestrator_checkpoint(WERDYKT_SEDZIEGO). Brak: chirurgicznego przejęcia ogniska, świeżych wywołań LEX, stanów STAN_2/STAN_3 — to fikcja wcześniejszej wersji.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-orchestrator-takeover — specyfikacja API

---

## 0. Czym jest ten plik

Ten dokument nosi nazwę kanoniczną `danaco-tool-orchestrator-takeover`, ale **żaden MCP tool
o tej nazwie ani jego alias `orchestrator_takeover`/`orchestrator_deleguj`-jako-takeover nie
istnieje**. To, co faktycznie dzieje się po odrzuceniu wiodącej linii przez próbny sąd
(werdykt `UPADA`/`DO_PRZEBUDOWY`), jest wbudowane w `orchestrator_petla`
(`danaco_orchestrator.orchestrator.pipeline`): licznik prób przebudowy osi, eskalacja do
`strategia`, a po wyczerpaniu limitu — twardy stop i checkpoint operatora. Poniżej jest opis
TEGO mechanizmu, nie fikcyjnego „chirurgicznego przejęcia" z wcześniejszej wersji dokumentu.

---

## 1. Tożsamość

| Pole | Wartość |
|---|---|
| Nazwa kanoniczna (historyczna) | `danaco-tool-orchestrator-takeover` — brak odpowiadającego narzędzia MCP |
| Realny mechanizm | Wewnątrz `orchestrator_petla` → `danaco_orchestrator.orchestrator.pipeline()`, gałąź `zawroc_do_stratega` |
| Rodzina | `orchestrator_` (współdzielone z `orchestrator_petla`) |
| Tryb | Nie dotyczy — to nie jest osobno wywoływalne narzędzie. |
| Cel | Po odrzuceniu osi przez próbny sąd: zawrócenie do `strategia` (przebudowa), z licznikiem prób; po przekroczeniu limitu — twardy stop, decyzja operatora. |
| Powiązany etap/komponent | Pętla `sad` ↔ `strategia` (`DanacoTrigger`/`DanacoSedzia`). |
| Zależności | `danaco-tool-orchestrator-checkpoint` (punkt `WERDYKT_SEDZIEGO`, po wyczerpaniu limitu), repo VPS (licznik `proby_przebudowy` w sekcji `orkiestracja`). |

---

## 2. Jak faktycznie działa (nie ma osobnych „parametrów wejścia")

Nie wywołujesz tego mechanizmu bezpośrednio z jawnymi parametrami — uruchamia się on
automatycznie WEWNĄTRZ `orchestrator_petla(katalog_sprawy, sygnatura, sekwencja=None,
rygor="rygor")`, gdy krok pętli zwróci `zawroc_do_stratega` (czyli: próbny sąd ocenił
bieżącą oś jako `UPADA` lub `DO_PRZEBUDOWY`). Silnik sam czyta i inkrementuje licznik prób
z sekcji `orkiestracja.proby_przebudowy` — nie ma parametrów `etap`/`ognisko`/`proby_agenta`/
`wywolanie` do przekazania przez wywołującego, bo to nie jest osobne narzędzie.

**Wcześniejsza wersja tego dokumentu opisywała fikcyjny model:** parametry
`etap`/`ognisko`/`proby_agenta`/`wywolanie`, „chirurgiczne przejęcie ogniska" przez
orchestratora ze świeżymi wywołaniami `lex-szukaj`/`lex-wiernosc`, stany `STAN_2`/`STAN_3`.
Żaden z tych elementów nie istnieje w kodzie — orchestrator NIGDY nie pisze treści za agenta;
jedyne, co robi, to liczy próby i decyduje: zawrócić do `strategia`, czy zatrzymać tok.

---

## 3. Format wyjścia realnego mechanizmu (fragment odpowiedzi `orchestrator_petla`)

**Pod limitem prób (domyślnie 3) — zawrócenie do `strategia`:**
```json
{
  "kroki": ["... poprzednie kroki pętli ..."],
  "zatrzymano_na": "DanacoSedzia",
  "werdykt": "UPADA",
  "zawroc_do": "DanacoTrigger",
  "proby_przebudowy": 2,
  "limit_prob_przebudowy": 3,
  "sekwencja_pozostala": ["DanacoTrigger", "DanacoSedzia", "DanacoStudio"],
  "instrukcja": "próbny sąd: UPADA — przebuduj oś od DanacoTrigger (synteza→sędzia), potem wznów: orchestrator_petla(sekwencja=sekwencja_pozostala)",
  "decyzja_koncowa": "ZAWROC",
  "stan_petli": "ZAWRACA_DO_STRATEGA"
}
```

**Po przekroczeniu limitu — twardy stop, wymaga operatora:**
```json
{
  "kroki": ["..."],
  "zatrzymano_na": "DanacoSedzia",
  "werdykt": "UPADA",
  "proby_przebudowy": 3,
  "limit_prob_przebudowy": 3,
  "instrukcja": "limit automatycznych przebudów osi wyczerpany — operator decyduje: orchestrator_checkpoint(..., 'WERDYKT_SEDZIEGO', decyzja=...)",
  "decyzja_koncowa": "ZAWROC",
  "stan_petli": "LIMIT_PROB_PRZEBUDOWY"
}
```

| Pole | Typ | Opis |
|---|---|---|
| `werdykt` | string | Werdykt próbnego sądu, który wywołał eskalację (`UPADA`/`DO_PRZEBUDOWY`). |
| `zawroc_do` | string | TYLKO pod limitem — komponent, od którego wznowić (`DanacoTrigger`/strategia). |
| `proby_przebudowy` / `limit_prob_przebudowy` | int | Licznik i limit (domyślnie 3, konfigurowalny przez `progi.ITERACJA_STRATEG_SEDZIA`). |
| `sekwencja_pozostala` | string[] | TYLKO pod limitem — do podania w kolejnym `orchestrator_petla(sekwencja=...)`. |
| `instrukcja` | string | Co zrobić dalej, w prostym tekście. |
| `decyzja_koncowa` | `"ZAWROC"` | Zawsze `ZAWROC` w obu przypadkach — różni je `stan_petli`. |
| `stan_petli` | `"ZAWRACA_DO_STRATEGA"` \| `"LIMIT_PROB_PRZEBUDOWY"` | Które z dwóch zachowań zaszło. |

**Błąd:** identyczny jak `orchestrator_petla` (koperta `ok:false`) — brak dedykowanych kodów dla
tego konkretnego mechanizmu.

---

## 4. Kody błędów

Ten mechanizm nie ma własnych kodów błędu — dziedziczy je z `orchestrator_petla`:

| Kod | Opis | Zachowanie |
|---|---|---|
| `BRAK_UPRAWNIEN_ZAPISU` | RW bez kontekstu zapisu. | Eskaluj — wymagany scope `danaco.write`. |
| `BLAD_WEWNETRZNY` | Nieobsłużony wyjątek silnika. | Powtórz raz. |

---

## 5. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| Idempotentność | Ten sam stan sprawy → to samo zachowanie (zawrócenie albo stop), ale każde wywołanie `orchestrator_petla` inkrementuje licznik `proby_przebudowy` gdy trafi tę gałąź — nie jest to więc czyste RO. |
| Timeout | Dziedziczy timeout `orchestrator_petla` (pełna pętla wielu komponentów). |
| Retry | Nie dotyczy tego konkretnego mechanizmu — to sama pętla decyduje o zawróceniu, nie coś do ponawiania z zewnątrz. |
| Efekty uboczne | Zapis licznika `proby_przebudowy` do sekcji `orkiestracja`; checkpoint (`_checkpoint`) z `eskalacja.kod` = `ZAWROC_DO_STRATEGA` lub `CZEKA_NA_OPERATORA`; wpis `PETLA_ZAWRACA_DO_STRATEGA`/`PETLA_LIMIT_PROB_PRZEBUDOWY` do `.danaco-log`. |

---

## 6. Powiązania

- Silnik: [`../../danaco_orchestrator/orchestrator.py`](../../../engine/danaco-lexai-pro/danaco_orchestrator/orchestrator.py) (`pipeline`, gałąź `zawroc_do_stratega`, `_proby_przebudowy`/`_limit_prob_przebudowy`)
- Po wyczerpaniu limitu: [`./danaco-tool-orchestrator-checkpoint.md`](danaco-tool-orchestrator-checkpoint.md) (`WERDYKT_SEDZIEGO`)
- Indeks API: [`../_index.md`](../_index.md)

---

## 7. Uwagi metodyczne

To NIE jest chirurgiczne przejęcie treści przez orchestratora — orchestrator nigdy nie pisze
fragmentu za agenta. Mechanizm jest znacznie skromniejszy: licznik prób z twardym limitem
(domyślnie 3), który chroni przed nieskończoną pętlą automatycznych przebudów osi. Pod
limitem tok **wraca do agenta strategii** z jawną instrukcją, od czego wznowić — próbny sąd
mógł się mylić raz czy dwa, ale po trzeciej porażce decyzja przechodzi do człowieka
(`orchestrator_checkpoint`, punkt `WERDYKT_SEDZIEGO`). To odzwierciedla tę samą zasadę co
inne twarde stopy w systemie: automatyzacja iteruje do rozsądnej granicy, potem oddaje stery.

## 8. Rozbieżności ze SPEC

- Brak dedykowanej funkcji engine — potwierdzone i zachowane jako fakt, nie luka do wypełnienia
  fikcyjnym kontraktem. Wcześniejsza wersja tego dokumentu opisywała „chirurgiczne przejęcie
  ogniska" ze świeżą prowenancją LEX i stanami `STAN_2`/`STAN_3` — żaden z tych elementów nie
  ma odpowiednika w kodzie. Realny mechanizm to znacznie prostsza para stanów pętli
  (`ZAWRACA_DO_STRATEGA` / `LIMIT_PROB_PRZEBUDOWY`), opisana w §3 powyżej.
- Parametry `proby_agenta`/`wywolanie` w realnym engine wyprowadzane z `.danaco-log` + `danaco-agent-vault` (nie przekazywane jawnie).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
