---
name: danaco-tool-hub-podejmij
description: >-
  Kontrakt API narzędzia MCP hub_podejmij (RW, rodzina hub_) — podjęcie zlecenia z inbox z dzierżawą wykonawczą (lease) chroniącą przed równoległym wykonaniem przez dwa przebiegi. Wejście: wymagany job_id, opcjonalne katalog_inbox oraz lease_s (domyślnie 15 minut). Wyjście: status W_TOKU, termin lease_do, pid przebiegu i flaga przejete (przy przejęciu po wygasłym leasie). Żywy lease innego procesu to odmowa wykonania, nie błąd; dla presetu pismo dodatkowo blokuje cofnięty brief.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-hub-podejmij — specyfikacja API

---

## 0. Czym jest ten plik

Kontrakt API podjęcia zlecenia z **lease** (dzierżawą wykonawczą). Zapobiega podwójnemu wykonaniu tego samego
zlecenia przez dwa przebiegi. Tu: parametry, koperta, błędy, kontrakt I/O.

---

## 1. Tożsamość

| Pole | Wartość |
|---|---|
| Nazwa kanoniczna | `danaco-tool-hub-podejmij` |
| Alias engine | `hub_podejmij` |
| Rodzina | `hub_` |
| Tryb | RW |
| Cel | Podjęcie zlecenia: zapis `status=W_TOKU`, `lease_do`, `pid`. Żywy lease innego przebiegu = odmowa; wygasły = przejęcie. |
| Powiązany etap/komponent | Pętla most-Hub, po `hub-inbox`. Kanał 2. |
| Zależności | skrzynka `_mcp_inbox`, `DANACO_LEASE_S`, stan briefu (preset `pismo`). |

---

## 2. Parametry wejścia

| Nazwa | Typ | Wymagalność | Opis | Przykład |
|---|---|---|---|---|
| `job_id` | string | **wymagany** | Identyfikator zlecenia (z `hub-inbox`). | `"job-2026-06-29-001"` |
| `katalog_inbox` | string (path) | opcjonalny | Ścieżka skrzynki. Pusty = z konfiguracji. | `"/srv/danaco/_mcp_inbox"` |
| `lease_s` | float | opcjonalny | Czas dzierżawy (s). `0`/brak = domyślny (15 min / `DANACO_LEASE_S`). | `900` |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta envelope v1.0)

```json
{
  "ok": true, "wersja": "1.0",
  "dane": {
    "job_id": "job-2026-06-29-001",
    "status": "W_TOKU",
    "lease_do": "2026-06-29T14:18:00Z",
    "pid": 48213,
    "przejete": false
  },
  "ostrzezenia": []
}
```

| Pole `dane.*` | Typ | Opis |
|---|---|---|
| `status` | const `W_TOKU` | Zlecenie podjęte. |
| `lease_do` | ISO-8601 | Wygaśnięcie dzierżawy (= teraz + `lease_s`). |
| `pid` | int | PID przebiegu trzymającego lease. |
| `przejete` | bool | `true` = przejęto po wygasłym lease innego przebiegu. |

**Błąd:** koperta `ok:false`.

---

## 4. Kody błędów

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `E_HUBPODEJMIJ_001` | `LEASE_AKTYWNY` — żywy lease innego przebiegu. | Odmowa; nie wykonuj zlecenia (inny przebieg pracuje). Spróbuj inne zlecenie. |
| `E_HUBPODEJMIJ_002` | `BRIEF_NIEAKTUALNY` — preset `pismo`, brief cofnięty późniejszymi zapisami. | Odmowa; najpierw regeneracja briefu (preset `pismo` od nowa). Pismo nie powstaje z cofniętego briefu. |
| `E_HUBPODEJMIJ_003` | `job_id` nie istnieje / zdjęte z NOWE. | Odśwież `hub-inbox`; nie podejmuj zniknionego zlecenia. |
| `KOD_BRAK_UPRAWNIEN_ZAPISU` | RW bez kontekstu zapisu. | Eskaluj. |

---

## 5. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| Idempotentność | TAK na poziomie skutku — presety MUSZĄ być idempotentne (powtórka po awarii bezpieczna). |
| Timeout | 5 000 ms |
| Retry | NIE przy `E_HUBPODEJMIJ_001/002` (to świadome odmowy); retry ×1 przy `KOD_BLAD_WEWNETRZNY`. |
| Efekty uboczne | Zapis lease na pliku zlecenia (`status=W_TOKU`, `lease_do`, `pid`). |

---

## 6. Powiązania

- Poprzednik: [`danaco-tool-hub-inbox.md`](danaco-tool-hub-inbox.md)
- Następnik: wykonanie narzędzi wg presetu → [`danaco-tool-hub-outbox.md`](danaco-tool-hub-outbox.md) / [`danaco-tool-hub-zakoncz.md`](danaco-tool-hub-zakoncz.md)
- Checkpoint briefu: [`danaco-tool-hub-brief.md`](danaco-tool-hub-brief.md)
- Indeks API: [`../_index.md`](../_index.md)

---

## 7. Uwagi metodyczne

Lease to **dzierżawa wykonawcza**: gwarantuje, że jedno zlecenie wykonuje w danym momencie tylko jeden przebieg.
Żywy lease innego przebiegu to nie błąd do obejścia — to sygnał „ktoś już pracuje, nie dubluj". Wygasły lease jest
przejmowany (`przejete=true`) — odporność na awarię. `BRIEF_NIEAKTUALNY` to twarda bariera: pismo procesowe nigdy
nie powstaje z briefu, którego podstawa zmieniła się po jego zatwierdzeniu.

## 8. Rozbieżności ze SPEC

- Brak. Engine `hub_podejmij(job_id, katalog_inbox="", lease_s=0.0)` zgodne ze SPEC (linia 3400).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
