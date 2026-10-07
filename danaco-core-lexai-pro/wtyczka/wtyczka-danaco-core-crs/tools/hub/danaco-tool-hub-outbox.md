---
name: danaco-tool-hub-outbox
description: >-
  Specyfikacja API narzędzia MCP danaco-tool-hub-outbox (alias hub_outbox_zapisz, tryb RW), realizującego atomowy zapis wyniku zlecenia do skrzynki _mcp_outbox jako eksport KANAŁU 2, komplementarnego wobec KANAŁU 1 (PDF operatora). Opisuje parametry job_id, katalog_outbox i wynik o wymaganym kształcie ze statusem OK/BLAD/CZEKA_NA_OPERATORA, format koperty envelope v1.0, kody błędów E_HUBOUTBOX_001-003 (nieznany status, brak skrzynki, przerwany zapis) i inwariant: zły status jest zawsze odrzucany.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-hub-outbox — specyfikacja API

---

## 0. Czym jest ten plik

Kontrakt API zapisu odpowiedzi na zlecenie do `_mcp_outbox` (atomowo). To eksport **KANAŁU 2** (Hub) — Hub czyta
wynik i pokazuje go operatorowi. Tu: parametry, koperta, błędy, kontrakt I/O. **Inwariant:** kształt `wynik`
musi mieć dozwolony `status`, inaczej odrzucenie.

---

## 1. Tożsamość

| Pole | Wartość |
|---|---|
| Nazwa kanoniczna | `danaco-tool-hub-outbox` |
| Alias engine | `hub_outbox_zapisz` |
| Rodzina | `hub_` |
| Tryb | RW |
| Cel | Atomowy zapis wyniku zlecenia do `_mcp_outbox` (KANAŁ 2). |
| Powiązany etap/komponent | Pętla most-Hub, po wykonaniu presetu. Kanał 2 (komplement KANAŁU 1 — PDF operatora). |
| Zależności | skrzynka `_mcp_outbox`. |

---

## 2. Parametry wejścia

| Nazwa | Typ | Wymagalność | Opis | Przykład |
|---|---|---|---|---|
| `job_id` | string | **wymagany** | Identyfikator zlecenia. | `"job-2026-06-29-001"` |
| `katalog_outbox` | string (path) | opcjonalny | Ścieżka skrzynki wyjściowej. Pusty = z konfiguracji. | `"/srv/danaco/_mcp_outbox"` |
| `wynik` | object | **wymagany** | Wynik zlecenia o WYMAGANYM kształcie (patrz niżej). | `{...}` |

**Wymagany kształt `wynik`:**
```json
{
  "status": "OK | BLAD | CZEKA_NA_OPERATORA",
  "werdykt": "string (opcjonalnie)",
  "etap": "string (opcjonalnie)",
  "artefakty": ["lista (opcjonalnie)"],
  "log": ["lista (opcjonalnie)"]
}
```
Inny `status` niż {`OK`,`BLAD`,`CZEKA_NA_OPERATORA`} → odrzucenie (`NIEZNANY_STATUS_WYNIKU`).

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta envelope v1.0)

```json
{
  "ok": true, "wersja": "1.0",
  "dane": {
    "zapisano": true,
    "job_id": "job-2026-06-29-001",
    "sciezka": "/srv/danaco/_mcp_outbox/job-2026-06-29-001.json",
    "status_wyniku": "OK"
  },
  "ostrzezenia": []
}
```

| Pole `dane.*` | Typ | Opis |
|---|---|---|
| `zapisano` | bool | Potwierdzenie atomowego zapisu. |
| `sciezka` | string | Ścieżka pliku wyniku. |
| `status_wyniku` | enum | Zwalidowany status z `wynik`. |

**Błąd:** koperta `ok:false`.

---

## 4. Kody błędów

| Kod | Opis | Zachowanie |
|---|---|---|
| `E_HUBOUTBOX_001` | `NIEZNANY_STATUS_WYNIKU` — `wynik.status` spoza {OK, BLAD, CZEKA_NA_OPERATORA}. | Odrzuć; popraw kształt wyniku. Wynik nie trafi do operatora z niepoprawnym statusem. |
| `E_HUBOUTBOX_002` | `katalog_outbox` niedostępny i brak w konfiguracji. | STOP; `hub_plan`; eskaluj — wynik nie może zostać dostarczony. |
| `E_HUBOUTBOX_003` | Zapis nieatomowy przerwany (awaria dysku). | Retry; wynik nigdy nie ginie — finalizacja przez `hub_zakoncz`/`hub_pojednaj`. |
| `KOD_BRAK_UPRAWNIEN_ZAPISU` | RW bez kontekstu zapisu. | Eskaluj. |

---

## 5. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| Idempotentność | TAK (atomowy zapis pod `job_id` — powtórka nadpisuje ten sam plik wyniku). |
| Timeout | 8 000 ms |
| Retry | TAK przy `E_HUBOUTBOX_003`/`KOD_BLAD_WEWNETRZNY` (max 2, backoff); NIE przy `E_HUBOUTBOX_001`. |
| Efekty uboczne | Atomowy zapis pliku wyniku w `_mcp_outbox`. |

---

## 6. Powiązania

- Poprzednik: [`danaco-tool-hub-podejmij.md`](danaco-tool-hub-podejmij.md) (+ wykonanie presetu)
- Następnik/finalizacja: [`danaco-tool-hub-zakoncz.md`](danaco-tool-hub-zakoncz.md) (wymusza kolejność outbox→inbox→sync)
- Indeks API: [`../_index.md`](../_index.md)

---

## 7. Uwagi metodyczne

`hub-outbox` jest eksportem **KANAŁU 2** — równoległym do KANAŁU 1 (PDF dla operatora). Atomowość zapisu jest
kluczowa: wynik albo trafia w całości, albo wcale — Hub nigdy nie zobaczy połowicznego payloadu. Walidacja
`status` chroni operatora przed niejednoznacznym wynikiem: `CZEKA_NA_OPERATORA` to legalny status (np. po
checkpoincie), ale dowolny status spoza zbioru jest odrzucany, bo Hub nie wiedziałby jak go pokazać.

## 8. Rozbieżności ze SPEC

- Brak. Engine `hub_outbox_zapisz(katalog_outbox="", job_id="", wynik=None)` zgodne ze SPEC (linia 3401).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
