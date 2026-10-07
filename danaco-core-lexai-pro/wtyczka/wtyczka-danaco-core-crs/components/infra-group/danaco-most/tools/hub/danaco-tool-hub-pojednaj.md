---
name: danaco-tool-hub-pojednaj
description: >-
  Kontrakt API narzędzia hub_pojednaj — mechanizmu samonaprawy wywoływanego na starcie każdego
  cyklu pętli most-Hub (KROK 1, po hub-plan, przed hub-inbox-lista). Wykrywa rozbieżności między
  outbox a vault.json po nieudanym lub przerwanym sync i dosyła brakujące delty bez nadpisywania
  poprawnych wpisów. Opisuje parametry wejścia, format koperty wyjściowej, kody błędów
  E_HUBPOJEDNAJ_001-003 oraz regułę sync-back ograniczającą zapis wyłącznie do pól synchronizacji
  zgodnie z regułą MO-6.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-hub-pojednaj — specyfikacja API

---

## 0. Czym jest ten plik

Kontrakt API **pojednania vault** po nieudanym lub przerwanym `hub-sync-vault`. Narzędzie wykrywa
rozbieżności między outbox a vault (sprawy zakończone w outbox, ale niezapisane lub częściowo
zapisane w vault) i dosyła brakujące delty — bez nadpisywania poprawnych wpisów. Wywoływane na
początku każdego cyklu pętli (KROK 1) jako mechanizm samonaprawy.

---

## 1. Tożsamość

| Pole | Wartość |
|---|---|
| Nazwa kanoniczna | `danaco-tool-hub-pojednaj` |
| Alias engine | `hub_pojednaj` |
| Rodzina | `hub_` |
| Tryb | RW |
| Cel | Wykrycie i dosłanie delt nieudanego sync (outbox → vault); naprawa rozbieżności przed kolejnym cyklem drenażu. |
| Powiązany etap/komponent | KROK 1 pętli most-Hub (po `hub-plan`, przed `hub-inbox-lista`). Kanał 2. |
| Zależności | `_mcp_outbox`, `vault.json`; ścieżki z konfiguracji `hub-plan`. |

---

## 2. Parametry wejścia

| Nazwa | Typ | Wymagalność | Opis | Przykład |
|---|---|---|---|---|
| `katalog_outbox` | string (path) | opcjonalny | Ścieżka skrzynki wynikowej. Pusty = z konfiguracji `hub-plan`. | `"/srv/danaco/_mcp_outbox"` |
| `sciezka_vault` | string (path) | opcjonalny | Ścieżka do `vault.json`. Pusty = z konfiguracji `hub-plan`. | `"/srv/danaco/vault.json"` |
| `tryb_suchy` | bool | opcjonalny | `true` = tylko raport rozbieżności, bez zapisu. Domyślnie `false`. | `false` |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta envelope v1.0)

```json
{
  "ok": true, "wersja": "1.0",
  "dane": {
    "rozbieznosci_wykryte": 2,
    "dosłane": 2,
    "pominięte": 0,
    "sprawy": [
      {
        "job_id": "job-2026-06-29-001",
        "sygnatura": "I C 123/26",
        "akcja": "dosłano",
        "pola": ["etap", "artefakty", "zaktualizowano"]
      }
    ]
  },
  "ostrzezenia": []
}
```

| Pole `dane.*` | Typ | Opis |
|---|---|---|
| `rozbieznosci_wykryte` | int | Liczba spraw z rozbieżnością outbox↔vault. |
| `dosłane` | int | Liczba pomyślnie dosłanych delt. |
| `pominięte` | int | Liczba spraw pominiętych (brak rozbieżności lub `tryb_suchy`). |
| `sprawy` | array | Szczegóły per sprawa: `job_id`, `sygnatura`, `akcja` (`dosłano`/`pominięto`/`blad`), `pola`. |

**Błąd:** koperta `ok:false`.

---

## 4. Kody błędów

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `E_HUBPOJEDNAJ_001` | `VAULT_ZABLOKOWANY` — vault zajęty przez inny zapis (wyczerpano backoff). | Zaloguj; odłóż do następnego cyklu. NIE ponawiaj ręcznie w pętli. |
| `E_HUBPOJEDNAJ_002` | Outbox lub vault nieosiągalny (brak pliku / brak uprawnień). | Eskaluj do operatora; pętla Hub nie może działać bez tych zasobów. |
| `E_HUBPOJEDNAJ_003` | Uszkodzona struktura wpisu w outbox — nie można zwalidować delty. | Pomiń wpis; dodaj do raportu z flagą `blad`; kontynuuj pozostałe. |
| `KOD_BLAD_WEWNETRZNY` | Nieobsłużony wyjątek. | Retry ×1; przy kolejnym błędzie eskaluj. |

---

## 5. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| Idempotentność | TAK — wielokrotne wywołanie nie powiela danych; delta jest stosowana tylko gdy outbox i vault się różnią. |
| Timeout | 10 000 ms |
| Retry | TAK przy `KOD_BLAD_WEWNETRZNY` (max 1). NIE przy `E_HUBPOJEDNAJ_001` (zaplanuj następny cykl). |
| Efekty uboczne | Zapis brakujących delt do `vault.json` (wyłącznie pola sync — nigdy dane wejściowe operatora). |

---

## 6. Reguła sync-back (ograniczenie zapisu)

`hub-pojednaj` nadpisuje **wyłącznie pola sync**: `etap`, `audyt_gate`, `bramy`, `lex_trace_ok`,
`artefakty`, `terminy`, `inbox`, `brief`, `sync_zrodlo`, `zaktualizowano`. Pola wejściowe operatora
(`sygnatura`, `strony`, `opis`, `zlecajacy`, dane klienta) są **nienaruszalne** — zgodnie z regułą
MO-6 kontraktu `danaco-most`.

---

## 7. Powiązania

- Poprzednik w pętli: [`danaco-tool-hub-plan.md`](../../../../../tools/hub/danaco-tool-hub-plan.md)
- Następnik w pętli: `danaco-tool-hub-inbox` (lista zleceń do drenażu)
- Sync vault (pełny): `danaco-tool-hub-sync` (KROK po `hub-outbox-zapisz`)
- Most (kontrakt wywołania): [`../../contract.md`](../../contract.md)
- SKILL komponentu: [`../../SKILL.md`](../../SKILL.md)

---

## 8. Uwagi metodyczne

`hub-pojednaj` to **mechanizm samonaprawy**: gdy poprzedni cykl zakończył się awarią w fazie sync,
vault może zawierać niekompletne dane mimo że wynik jest w outbox. Wywołanie na początku każdego
cyklu gwarantuje, że rozbieżności są naprawiane zanim kolejne zlecenia zostaną przetworzone.

`VAULT_ZABLOKOWANY` po wyczerpaniu backoff — to sygnał przeciążenia, nie błąd programistyczny.
Nie ponawiaj w pętli; zaplanuj kolejny cykl po odlokowaniu zasobu.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../../../LICENSE). Kontakt: support@danaco-core.pl*
