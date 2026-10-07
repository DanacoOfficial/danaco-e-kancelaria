---
name: danaco-tool-hub-zakoncz
description: >-
  Kontrakt API narzędzia MCP hub_zakoncz (RW, rodzina hub_) — finalizacja zlecenia Hub w wymuszonej kolejności: zapis wyniku do outbox, zmiana statusu w inbox na GOTOWE lub BLAD, sync do vault. Wejście: wymagane job_id, wynik i case_folder, opcjonalne sygnatura oraz ścieżki outbox/inbox/vault/sprawy. Wyjście: zbiorcze ok oraz mapa kroki ze statusem outbox, inbox, sync. Kolejność daje odporność na awarię — nieudany sync nie unieważnia finalizacji, wynik zostaje w outbox, deltę dosyła hub_pojednaj.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-hub-zakoncz — specyfikacja API

---

## 0. Czym jest ten plik

Kontrakt API finalizacji zlecenia w **kolejności wymuszonej kodem**: (1) wynik→outbox, (2) status zlecenia w
inbox, (3) sync vault. Awaria w dowolnym punkcie jest bezpieczna — wynik nigdy nie ginie. Tu: parametry, koperta,
błędy, kontrakt I/O.

---

## 1. Tożsamość

| Pole | Wartość |
|---|---|
| Nazwa kanoniczna | `danaco-tool-hub-zakoncz` |
| Alias engine | `hub_zakoncz` |
| Rodzina | `hub_` |
| Tryb | RW |
| Cel | Domknięcie zlecenia: outbox → inbox (GOTOWE/BLAD) → sync vault, w wymuszonej kolejności, odpornie na awarię. |
| Powiązany etap/komponent | Koniec pętli most-Hub. Kanał 2. |
| Zależności | `_mcp_outbox`, `_mcp_inbox`, `vault.json`, `sprawy/`; `hub_pojednaj` (dosyłka po VAULT_ZABLOKOWANY). |

---

## 2. Parametry wejścia

| Nazwa | Typ | Wymagalność | Opis | Przykład |
|---|---|---|---|---|
| `job_id` | string | **wymagany** | Identyfikator zlecenia. | `"job-2026-06-29-001"` |
| `wynik` | object | **wymagany** | Wynik o kształcie z `hub-outbox` (status decyduje GOTOWE vs BLAD). | `{"status":"OK","artefakty":[...]}` |
| `case_folder` | string | **wymagany** | Kanoniczny folder sprawy (do sync vault). | `"II_K_1329-24"` |
| `sygnatura` | string | opcjonalny | Sygnatura akt. | `"II K 1329/24"` |
| `katalog_outbox` | string (path) | opcjonalny | Ścieżka outbox. Pusty = z konfiguracji. | `"/srv/danaco/_mcp_outbox"` |
| `katalog_inbox` | string (path) | opcjonalny | Ścieżka inbox. Pusty = z konfiguracji. | `"/srv/danaco/_mcp_inbox"` |
| `vault_path` | string (path) | opcjonalny | Ścieżka vault.json. Pusty = z konfiguracji. | `"/srv/danaco/vault.json"` |
| `sprawy_dir` | string (path) | opcjonalny | Katalog spraw. Pusty = z konfiguracji. | `"/srv/danaco/sprawy"` |

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta envelope v1.0)

```json
{
  "ok": true, "wersja": "1.0",
  "dane": {
    "ok": true,
    "kroki": {
      "outbox": "OK",
      "inbox": "GOTOWE",
      "sync": "OK"
    }
  },
  "ostrzezenia": []
}
```

| Pole `dane.*` | Typ | Opis |
|---|---|---|
| `ok` | bool | Finalizacja domknięta (wynik dostarczony — nawet jeśli sync zaległy). |
| `kroki.outbox` | enum | Status zapisu wyniku. |
| `kroki.inbox` | enum `GOTOWE\|BLAD` | Status zlecenia (wg `wynik.status`). |
| `kroki.sync` | enum `OK\|VAULT_ZABLOKOWANY` | Status sync vault; `VAULT_ZABLOKOWANY` NIE unieważnia finalizacji (dosyłka `hub_pojednaj`). |

**Błąd:** koperta `ok:false`.

---

## 4. Kody błędów

| Kod | Opis | Zachowanie |
|---|---|---|
| `E_HUBZAKONCZ_001` | `VAULT_ZABLOKOWANY` — sync nie przeszedł (lock vault). | **Finalizacja ważna** — wynik nie ginie; uruchom `hub_pojednaj` (dosyłka zaległej delty). Nie traktuj jak utraty. |
| `E_HUBZAKONCZ_002` | Outbox niedostępny (krok 1 padł). | STOP; wynik nie został zapisany — to realna awaria, retry/eskalacja. |
| `E_HUBZAKONCZ_003` | `case_folder` nie pasuje do żadnej sprawy (ROZJAZD_NAZW_KATALOGU). | Sprawdź `hub_folder_kanoniczny`; sync nie trafi w sprawę. |
| `KOD_BRAK_UPRAWNIEN_ZAPISU` | RW bez kontekstu zapisu. | Eskaluj. |

---

## 5. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| Idempotentność | TAK — kroki idempotentne; powtórka po awarii bezpieczna (wynik nadpisany, status domknięty, sync dosłany). |
| Timeout | 12 000 ms |
| Retry | TAK przy `E_HUBZAKONCZ_002`/`KOD_BLAD_WEWNETRZNY` (max 2, backoff); `E_HUBZAKONCZ_001` → `hub_pojednaj` zamiast retry. |
| Efekty uboczne | Zapis outbox; zmiana statusu inbox; sync vault (sync-back silnik→Hub). |

---

## 6. Powiązania

- Poprzednik: [`danaco-tool-hub-outbox.md`](danaco-tool-hub-outbox.md)
- Krok 3 (sync): [`danaco-tool-hub-sync.md`](danaco-tool-hub-sync.md)
- Dosyłka po blokadzie: `hub_pojednaj` (reconciliation)
- Indeks API: [`../_index.md`](../_index.md)

---

## 7. Uwagi metodyczne

Kolejność outbox → inbox → sync jest **wymuszona kodem**, nie konwencją: najpierw utrwala się wynik (operator
go zobaczy), potem domyka zlecenie, na końcu odbija stan do vault Hub. Dzięki temu awaria po kroku 1 nie traci
wyniku — zostaje on w outbox, a zaległy sync dosyła `hub_pojednaj`. „Nieudany sync to opóźnienie, nie utrata
stanu" — to fundament odporności mostu. `VAULT_ZABLOKOWANY` jest oczekiwanym, nie krytycznym stanem.

## 8. Rozbieżności ze SPEC

- Brak. Engine `hub_zakoncz(job_id, wynik, case_folder, sygnatura="", katalog_outbox="", katalog_inbox="", vault_path="", sprawy_dir="")` zgodne ze SPEC (linia 3402).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
