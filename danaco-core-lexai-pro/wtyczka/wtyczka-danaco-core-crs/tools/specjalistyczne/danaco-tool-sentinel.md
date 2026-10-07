---
name: danaco-tool-sentinel
description: >-
  Narzędzie MCP — sonda dostępności i aktualności bazy normatywnej LEX wykonywana przed
  pracą normatywną etapu ratio (mechanizm go/no-go). Na wejściu przyjmuje opcjonalną datę
  zapalnika zdarzenia procesowego, na wyjściu zwraca wynik GO lub NO-GO, stan spójności bazy
  oraz gate aktualności z listą norm wymagających weryfikacji brzmienia na dzień zdarzenia i
  norm uchylonych. Chroni przed subsumpcją pod nieaktualne brzmienie normy (tempus regit actum).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-sentinel — specyfikacja narzędzia

> Sonda **LEX** — diagnoza dostępności i aktualności bazy normatywnej (**go/no-go**)
> przed pracą normatywną ratio. Nosi regułę **R1 SENTINEL-TEMPORALNY** i **R9
> WALIDACJA-PROCESOWA**.

---

## 1. Tożsamość narzędzia

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-sentinel` |
| **Alias rozpoznawczy** | `tool` |
| **Alias engine (underscore)** | `lex_stan` (+ `lex_aktualnosc`) — sonda dostępności i gate aktualności na dzień zdarzenia |
| **Rodzina** | SPECJALISTYCZNE (silnik diagnostyczny etapu **ratio**, M0) |
| **Tryb** | **RO** |
| **Powiązany etap / komponent** | **ratio** · `danaco-mod-sentinel` (M0) · komponent `danaco-sentinel` (ratio-group) |
| **Bramki** | Sprzężona z **1** (DEADLINE-GATE); sama NIE jest bramką 0–9 (osobny mechanizm go/no-go) |

---

## 2. Cel i rola (metodyka)

Sentinel jest **bezpiecznikiem przed dwiema klasami błędów krytycznych**:

1. praca na **niedostępnej / niespójnej** bazie LEX (halucynacja normy);
2. subsumpcja pod **nieaktualne brzmienie** normy (naruszenie zasady
   *tempus regit actum*).

Działa **przed** kompletacją norm (ratio M1) — go/no-go. NO-GO → checkpoint operatora
(`danaco-tool-orchestrator-checkpoint`), wstrzymanie pipeline; GO → kontynuacja.

### Podstawa prawna rozumowania temporalnego (R1)

- **Art. XXVI–XXVII Przepisów wprowadzających KC** — intertemporalność: do stosunków
  sprzed wejścia w życie ustawy stosuje się prawo dotychczasowe.
- **Tempus regit actum** — czynność ocenia się wg prawa z chwili jej dokonania;
  norma uchylona po dacie zdarzenia, lecz obowiązująca w dacie zdarzenia, **wciąż jest
  właściwa** dla subsumpcji tego zdarzenia.
- **Terminy prekluzyjne / przedawnienia** — norma regulująca termin musi być aktualna
  na dzień zdarzenia; błąd tu = pismo z normą po terminie (najgroźniejsza klasa, R1).

---

## 3. Parametry wejściowe

| Nazwa | Typ | Wymag. | Opis |
|---|---|:--:|---|
| `data_zapalnika` | `string (ISO-8601)` | nie | Data zdarzenia procesowego (dla gate aktualności R9). Brak → sama sonda dostępności bazy. |

**Format wejścia:** JSON / string (sama data).

---

## 4. Format wyjścia (koperta)

```json
{ "ok": true, "wersja": "1.0", "ostrzezenia": [], "dane": {
  "wynik": "GO",
  "baza": {"dostepna": true, "spojnosc": "OK", "manifest_wersja": "lex-2025.06"},
  "gate_aktualnosci": {
    "status": "OK",
    "normy_do_weryfikacji": [],
    "uchylone": []
  }
}}
```

- `wynik ∈ GO | NO-GO`
- `baza.spojnosc ∈ OK | NIESPOJNA`
- `gate_aktualnosci.status ∈ OK | AKTUALIZACJA | TEMPORALNY_FAIL`
- `normy_do_weryfikacji` — normy z `data_weryfikacji < data_zapalnika` (do potwierdzenia
  brzmienia na dzień zdarzenia)
- `uchylone` — normy uchylone po dacie weryfikacji (przekazanie do oceny R1)

---

## 5. Kody błędów

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `E_SENTINEL_001` | Baza LEX niedostępna | **NO-GO** — eskalacja `orchestrator-checkpoint`, wstrzymanie pipeline. |
| `E_SENTINEL_002` | Baza niespójna (manifest/diff) | **NO-GO** — alert integralności bazy. |
| `E_SENTINEL_003` | Norma terminu prekluzyjnego nieaktualna | **bramka 1 KRYTYCZNA FAIL** — zapobiega piśmie z normą po terminie. |

---

## 6. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| idempotentność | TAK |
| timeout | 10 000 ms |
| retry | TAK (max 2, backoff 1 s) — sonda dostępności bywa przejściowo NO-GO |
| efekty uboczne | brak (RO) |

---

## 7. Zależności

- **LEX:** rdzeń — `lex.db` (manifest, aktualność); rozpakowanie `_zapewnij_lex_db` przy starcie silnika.
- **Repo:** `data_zapalnika` z `vault.case` (data zdarzenia / zapalnik delta).
- **Orchestrator:** NO-GO → `danaco-tool-orchestrator-checkpoint`.

---

## 8. Reguły brzegowe i uwagi metodyczne (learning)

- **Gate aktualności aktywny tylko z `data_zapalnika`.** Bez daty sentinel sprawdza
  wyłącznie dostępność/spójność — nie temporalność.
- **NO-GO blokuje, nie symuluje.** Nigdy nie kontynuuj pracy normatywnej po NO-GO bez
  decyzji operatora — to złamałoby R9.
- **Uchylona ≠ niewłaściwa.** Norma uchylona po dacie zdarzenia może być wciąż
  właściwą podstawą (tempus regit actum) — sentinel ją oznacza, ratio rozstrzyga.

> **Jak myśleć jak prawnik:** zanim zacytujesz przepis, zapytaj *„czy ten przepis
> obowiązywał w tym brzmieniu w dniu zdarzenia?"*. Sentinel to ten odruch w kodzie.

**Powiązania:** `../../stages/ratio/modules/danaco-mod-sentinel.md` ·
`../../stages/ratio/learning/sentinel-i-lex-trace.md` ·
`../../stages/ratio/learning/metryki-temporalne.md` · `../lex/danaco-tool-lex-trace.md` ·
`../lex/danaco-tool-lex-szukaj.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
