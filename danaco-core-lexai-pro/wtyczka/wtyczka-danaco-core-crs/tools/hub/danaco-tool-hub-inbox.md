---
name: danaco-tool-hub-inbox
description: >-
  Specyfikacja API narzędzia MCP danaco-tool-hub-inbox (alias hub_inbox_lista, tryb RO), zwracającego listę zleceń operatora ze skrzynki _mcp_inbox o statusie NOWE oraz W_TOKU z wygasłym lease, czyli przejmowalnych po awarii. Opisuje parametr opcjonalny katalog_inbox, format koperty envelope v1.0 z tablicą zleceń (id, case_folder, sygnatura, preset, parametry, status), kody błędów E_HUBINBOX_001-002 oraz zasadę: drenaż skrzynki zawsze zaczyna się od hub_pojednaj, dopiero potem od tego narzędzia.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-hub-inbox — specyfikacja API

---

## 0. Czym jest ten plik

Kontrakt API listowania zleceń operatora ze skrzynki `_mcp_inbox`. Zwraca zlecenia `NOWE` oraz `W_TOKU` z
**wygasłym lease** (przejmowalne po awarii). Tu: parametry, koperta, błędy, kontrakt I/O.

---

## 1. Tożsamość

| Pole | Wartość |
|---|---|
| Nazwa kanoniczna | `danaco-tool-hub-inbox` |
| Alias engine | `hub_inbox_lista` |
| Rodzina | `hub_` |
| Tryb | RO |
| Cel | Lista zleceń operatora (status `NOWE` + `W_TOKU` z wygasłym lease) z pełnymi payloadami. |
| Powiązany etap/komponent | Pętla most-Hub, po `hub_plan` i `hub_pojednaj`. Kanał 2. |
| Zależności | skrzynka `_mcp_inbox` (ścieżka z `hub_plan`). |

---

## 2. Parametry wejścia

| Nazwa | Typ | Wymagalność | Opis | Przykład |
|---|---|---|---|---|
| `katalog_inbox` | string (path) | opcjonalny | Ścieżka skrzynki wejściowej. Pusty = ścieżka z konfiguracji (`hub_plan`). | `"/srv/danaco/_mcp_inbox"` |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta envelope v1.0)

```json
{
  "ok": true, "wersja": "1.0",
  "dane": [
    {
      "id": "job-2026-06-29-001",
      "case_folder": "II_K_1329-24",
      "sygnatura": "II K 1329/24",
      "preset": "analiza",
      "parametry": { "zakres": "pelny" },
      "status": "NOWE"
    }
  ],
  "ostrzezenia": []
}
```

> Engine zwraca **listę** payloadów (nie obiekt). W kopercie envelope jest ona w polu `dane` jako tablica.

| Pole elementu | Typ | Opis |
|---|---|---|
| `id` | string | Identyfikator zlecenia (do `hub_podejmij`/`hub_zakoncz`). |
| `case_folder` | string | Kanoniczny folder sprawy. |
| `sygnatura` | string | Sygnatura akt. |
| `preset` | string | Preset do wykonania (`audyt\|terminy\|pismo\|analiza\|akcept_brief\|etap\|metadane\|aktualizacja\|wokanda`). |
| `parametry` | object | Parametry zlecenia. |
| `status` | enum `NOWE\|W_TOKU` | W_TOKU pojawia się tylko z wygasłym lease (przejmowalne). |

**Błąd:** koperta `ok:false`.

---

## 4. Kody błędów

| Kod | Opis | Zachowanie |
|---|---|---|
| `E_HUBINBOX_001` | `katalog_inbox` nie istnieje i brak w konfiguracji. | STOP; uruchom `hub_plan`; eskaluj. |
| `E_HUBINBOX_002` | Zlecenie z nieparsowalnym payloadem. | Pomiń element + ostrzeżenie; nie przerywaj listy. |
| `KOD_BLAD_WEWNETRZNY` | Nieobsłużony wyjątek. | Retry ×1. |

---

## 5. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| Idempotentność | TAK (RO — listowanie nie zmienia stanu). |
| Timeout | 5 000 ms |
| Retry | TAK przy `KOD_BLAD_WEWNETRZNY` (max 1). |
| Efekty uboczne | Brak. |

---

## 6. Powiązania

- Poprzednik: [`danaco-tool-hub-plan.md`](danaco-tool-hub-plan.md) (+ `hub_pojednaj` na początku drenażu)
- Następnik: [`danaco-tool-hub-podejmij.md`](danaco-tool-hub-podejmij.md)
- Indeks API: [`../_index.md`](../_index.md)

---

## 7. Uwagi metodyczne

Drenaż skrzynki ZAWSZE zaczynaj od `hub_pojednaj` (dosyłka zaległych delt vault), dopiero potem `hub-inbox`.
Lista celowo obejmuje `W_TOKU` z **wygasłym** lease — to mechanizm odporności na awarie: jeśli poprzedni przebieg
padł w połowie zlecenia, jego lease wygaśnie i zlecenie wróci jako przejmowalne, zamiast zawisnąć na zawsze.

## 8. Rozbieżności ze SPEC

- Brak. Engine `hub_inbox_lista(katalog_inbox="")` zgodne ze SPEC (linia 3399). Typ zwracany engine = `list` (tablica w `dane`).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
