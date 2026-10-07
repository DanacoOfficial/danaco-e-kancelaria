---
name: danaco-tool-hub-sync
description: >-
  Kontrakt API narzędzia MCP hub_sync_vault (RW, rodzina hub_) — jednokierunkowa synchronizacja stanu sprawy z .danaco-index do rekordu vault.cases[] Hub, czyniąca wyniki silnika widocznymi w pulpicie aplikacji. Wejście: wymagany case_folder, opcjonalne sygnatura, vault_path, sprawy_dir. Wyjście: potwierdzenie zsynchronizowano, pola sync (etap, audyt_gate, bramki, artefakty, brief), wersja_sekcji, odcisk sync_zrodlo. Nadpisuje wyłącznie pola sync-back pod lockiem vault (jeden pisarz).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-hub-sync — specyfikacja API

---

## 0. Czym jest ten plik

Kontrakt API synchronizacji stanu sprawy z `.danaco-index` do rekordu `vault.cases[]` Hub (kierunek silnik→HUB).
Czyni wyniki silnika widocznymi w UI aplikacji. Tu: parametry, koperta, błędy, kontrakt I/O. **Inwariant R-4:**
jeden pisarz vault — sync bierze lock plikowy; nadpisuje WYŁĄCZNIE pola sync-back, nie tyka danych operatora.

---

## 1. Tożsamość

| Pole | Wartość |
|---|---|
| Nazwa kanoniczna | `danaco-tool-hub-sync` |
| Alias engine | `hub_sync_vault` |
| Rodzina | `hub_` |
| Tryb | RW |
| Cel | Odbicie stanu sprawy (etap, audyt_gate, bramy, artefakty, brief→inbox) z `.danaco-index` do `vault.cases[]` Hub (match po `folder`). |
| Powiązany etap/komponent | Krok 3 finalizacji (`hub_zakoncz`) oraz samodzielnie. Kanał 2. |
| Zależności | `.danaco-index`, `vault.json`, lock vault (R-4); `hub_folder_kanoniczny` (zgodność nazw). |

---

## 2. Parametry wejścia

| Nazwa | Typ | Wymagalność | Opis | Przykład |
|---|---|---|---|---|
| `case_folder` | string | **wymagany** | Kanoniczny folder sprawy (match `vault.cases[].folder`). | `"II_K_1329-24"` |
| `sygnatura` | string | opcjonalny | Sygnatura akt. | `"II K 1329/24"` |
| `vault_path` | string (path) | opcjonalny | Ścieżka vault.json. Pusty = z konfiguracji. | `"/srv/danaco/vault.json"` |
| `sprawy_dir` | string (path) | opcjonalny | Katalog spraw. Pusty = z konfiguracji. | `"/srv/danaco/sprawy"` |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta envelope v1.0)

```json
{
  "ok": true, "wersja": "1.0",
  "dane": {
    "zsynchronizowano": true,
    "folder": "II_K_1329-24",
    "pola_sync": ["etap","audyt_gate","bramy","artefakty","brief"],
    "wersja_sekcji": 14,
    "sync_zrodlo": "sha256:9ab1…"
  },
  "ostrzezenia": []
}
```

| Pole `dane.*` | Typ | Opis |
|---|---|---|
| `zsynchronizowano` | bool | Potwierdzenie sync-back. |
| `pola_sync` | string[] | Pola nadpisane (tylko sync-back — nie dane operatora). |
| `wersja_sekcji` | int | Wersja stanu odbita do vault. |
| `sync_zrodlo` | string | Odcisk źródła (do reconciliation `hub_pojednaj`). |

**Błąd:** koperta `ok:false`.

---

## 4. Kody błędów

| Kod | Opis | Zachowanie |
|---|---|---|
| `E_HUBSYNC_001` | `VAULT_ZABLOKOWANY` — lock vault trzymany przez inny zapis. | Opóźnienie, nie utrata; `hub_pojednaj` dosyła deltę później. |
| `E_HUBSYNC_002` | Brak rekordu `vault.cases[]` dla `case_folder` (ROZJAZD_NAZW_KATALOGU). | Sprawdź `hub_folder_kanoniczny`; sync nie trafi w sprawę. |
| `E_HUBSYNC_003` | `.danaco-index` niedostępny — brak źródła sync. | STOP; nie nadpisuj vault pustym stanem. |
| `KOD_BRAK_UPRAWNIEN_ZAPISU` | RW bez kontekstu zapisu. | Eskaluj. |

---

## 5. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| Idempotentność | TAK (powtórny sync tego samego stanu = ten sam wynik; nadpisanie wyłącznie pól sync-back). |
| Timeout | 8 000 ms |
| Retry | TAK przy `E_HUBSYNC_001`/`KOD_BLAD_WEWNETRZNY` (max 2, backoff). NIE przy `E_HUBSYNC_002`. |
| Efekty uboczne | Atomowy zapis pól sync-back do `vault.cases[]`; pod lockiem vault (R-4). |

---

## 6. Powiązania

- Krok 3 finalizacji: [`danaco-tool-hub-zakoncz.md`](danaco-tool-hub-zakoncz.md)
- Reconciliation: `hub_pojednaj` (porównanie `wersja_sekcji` + dosyłka)
- Zgodność nazw: `hub_folder_kanoniczny`
- Indeks API: [`../_index.md`](../_index.md)

---

## 7. Uwagi metodyczne

Sync to **jednokierunkowe okno silnik→Hub**: wyniki analizy stają się widoczne w pulpicie aplikacji. Granica jest
ostra — sync nadpisuje WYŁĄCZNIE pola sync-back (etap, bramki, artefakty, brief), nigdy danych wejściowych
operatora. Inwariant jednego pisarza vault (R-4) zapobiega wyścigowi: pulpit (RO) czyta pod tym samym lockiem,
więc nigdy nie zobaczy stanu w połowie zapisu. `VAULT_ZABLOKOWANY` to nie błąd do paniki — to opóźnienie, które
`hub_pojednaj` nadrobi.

## 8. Rozbieżności ze SPEC

- Brak. Engine `hub_sync_vault(case_folder, sygnatura="", vault_path="", sprawy_dir="")` zgodne ze SPEC (linia 3403). Nazwa kanoniczna SPEC `danaco-tool-hub-sync` → alias engine `hub_sync_vault` (sufiks `_vault` zachowany w engine).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
