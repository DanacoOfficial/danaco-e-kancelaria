---
name: danaco-tool-hub-plan
description: >-
  Kontrakt API narzędzia MCP hub_plan (RO, rodzina hub_) — pierwszy krok pętli obsługi skrzynki Hub. Wejście: opcjonalny preset (audyt, terminy, pismo, analiza, akcept_brief, etap, metadane, aktualizacja, wokanda); pusty zwraca listę presetów. Wyjście: rozwiązane ścieżki inbox/outbox/vault/sprawy, sekwencja narzędzi, procedura pętli, punkt kontrolny i domyślny czas dzierżawy lease_s. Abstrahuje od wariantu konfiguracji (jeden katalog Hub albo rozłączne ścieżki), zwraca jednolitą mapę obiegu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-hub-plan — specyfikacja API

---

## 0. Czym jest ten plik

Kontrakt API pobrania **planu zadań i konfiguracji obiegu** z Hub. To pierwsze narzędzie każdej pętli „obsłuż
skrzynkę HUB": zwraca rozwiązane ścieżki skrzynek/vaulta i sekwencję narzędzi per preset. Tu: parametry, koperta,
błędy, kontrakt I/O.

---

## 1. Tożsamość

| Pole | Wartość |
|---|---|
| Nazwa kanoniczna | `danaco-tool-hub-plan` |
| Alias engine | `hub_plan` |
| Rodzina | `hub_` |
| Tryb | RO |
| Cel | Konfiguracja obiegu (ścieżki inbox/outbox/vault/sprawy) + wykonywalny plan presetu (sekwencja narzędzi, procedura pętli, obsługa checkpointu). |
| Powiązany etap/komponent | Wejście pętli most-Hub (poprzedza inbox/podejmij). Kanał 2 (Hub). |
| Zależności | env `DANACO_HUB_DIR` (wariant A) lub `DANACO_MCP_INBOX/OUTBOX/VAULT/SPRAWY_DIR` (wariant B); `DANACO_LEASE_S`. |

---

## 2. Parametry wejścia

| Nazwa | Typ | Wymagalność | Opis | Przykład |
|---|---|---|---|---|
| `preset` | string | opcjonalny | Nazwa presetu obiegu: `audyt\|terminy\|pismo\|analiza\|akcept_brief\|etap\|metadane\|aktualizacja\|wokanda`. Pusty = sama konfiguracja + lista presetów. | `"pismo"` |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta envelope v1.0)

```json
{
  "ok": true, "wersja": "1.0",
  "dane": {
    "preset": "pismo",
    "sekwencja": ["hub_pojednaj","hub_inbox_lista","hub_podejmij","studio_artefakt","docx_pdf","hub_zakoncz"],
    "procedura_petli": "drenaż inbox → wykonanie wg presetu → zakończenie",
    "punkt_kontrolny": "BRIEF (przed redakcją)",
    "sciezki": {
      "inbox": "/srv/danaco/_mcp_inbox",
      "outbox": "/srv/danaco/_mcp_outbox",
      "vault": "/srv/danaco/vault.json",
      "sprawy": "/srv/danaco/sprawy"
    },
    "lease_s": 900
  },
  "ostrzezenia": []
}
```

| Pole `dane.*` | Typ | Opis |
|---|---|---|
| `preset` | string | Rozwiązany preset (lub lista dostępnych przy braku argumentu). |
| `sekwencja` | string[] | Sekwencja narzędzi do wykonania dla presetu. |
| `procedura_petli` | string | Opis procedury pętli wykonawczej. |
| `punkt_kontrolny` | string\|null | Checkpoint w przebiegu presetu (jeśli dotyczy). |
| `sciezki` | object | Rozwiązane ścieżki inbox/outbox/vault/sprawy. |
| `lease_s` | int | Domyślny czas lease (s). |

**Błąd:** koperta `ok:false`.

---

## 4. Kody błędów

| Kod | Opis | Zachowanie |
|---|---|---|
| `E_HUBPLAN_001` | `preset` nieznany. | Zwróć listę dostępnych presetów; nie zgaduj sekwencji. |
| `E_HUBPLAN_002` | `BRAK_KONFIGURACJI_HUB` — brak env i nie wykryto instalacji. | STOP; bez konfiguracji pętla Hub nie ruszy; eskaluj do operatora. |
| `KOD_BLAD_WEWNETRZNY` | Nieobsłużony wyjątek. | Retry ×1. |

---

## 5. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| Idempotentność | TAK (RO — czysty odczyt konfiguracji/planu). |
| Timeout | 5 000 ms |
| Retry | TAK przy `KOD_BLAD_WEWNETRZNY` (max 1). |
| Efekty uboczne | Brak. |

---

## 6. Powiązania

- Most: [`../../components/infra-group/danaco-most/SKILL.md`](../../components/infra-group/danaco-most/SKILL.md) · presety: `presety_hub.json`
- Następniki pętli: [`danaco-tool-hub-inbox.md`](danaco-tool-hub-inbox.md) → `danaco-tool-hub-podejmij.md` → … → `danaco-tool-hub-zakoncz.md`
- Indeks API: [`../_index.md`](../_index.md)

---

## 7. Uwagi metodyczne

`hub-plan` jest **mapą obiegu**: zanim cokolwiek wykonasz, dowiadujesz się gdzie są skrzynki i jaka jest sekwencja
dla danego presetu. Pętlę „obsłuż skrzynkę HUB" ZAWSZE zaczynaj od tego narzędzia — bez rozwiązanych ścieżek
operujesz po omacku. Konfiguracja ma dwa warianty env (A: jeden katalog Hub; B: rozłączne ścieżki) — narzędzie
abstrahuje od tego i zwraca jednolity zestaw `sciezki`.

## 8. Rozbieżności ze SPEC

- Brak. Sygnatura engine `hub_plan(preset="")` zgodna ze SPEC (linia 3398). Lista presetów engine bogatsza niż przykładowa w SPEC — zachowano pełną.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
