---
name: vault-schema
description: >-
  Schemat strukturalny nienadpisywalnego (APPEND-ONLY) vault etapu sąd
  danaco-agent-vault-sad: format pojedynczego wpisu iteracji zawierający
  tezę, kontrtezę, ognisko, podstawę z ratio decidendi, skutek procesowy,
  kryteria a-d, przekonanie procentowe i werdykt zapisywany przez
  orchestratora. Opisuje też sekcję syntetyczną vault.sad w głównym vault z
  dowodem przejścia wymaganym do inicjacji redakcji, pola ewidencyjne
  obowiązkowe przy każdym wywołaniu oraz zasady wejścia A i B pętli konfrontacji.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Schemat vault — Etap: sad (`danaco-agent-vault-sad`)

> ⚠ **TBD-06:** formalne JSON Schema (parse-ready) wymagane przed produkcją parsera Danaco HUB.
> Kanon per-agentowy: [`../../vault/agent-vault-schemas/av-sad.md`](../../vault/agent-vault-schemas/av-sad.md). Logika pętli: [`petla-konfrontacji.md`](petla-konfrontacji.md). Kontrakt: [`../../contracts/danaco-contract-sad.md`](../../contracts/danaco-contract-sad.md).

---

## Charakter osobny i nienadpisywalność (APPEND-ONLY)

`danaco-agent-vault-sad` jest **OSOBNYM PLIKIEM** — NIE częścią głównego `danaco-agent-vault`. Pełny zapis iteracji trafia tutaj jako **APPEND-ONLY**: każda iteracja zachowana niezależnie, istniejące wpisy **NIENARUSZALNE**. Sekcja syntetyczna `vault.sad` w głównym vault przechowuje wyłącznie syntezę i werdykt finalny (zapisuje ją orchestrator po zamknięciu sesji).

```
WRITE:  danaco-agent-sad     → treść tezy per iteracja {kontrteza, ognisko, podstawa, skutek, kryteria}
        danaco_orchestrator  → werdykt + przekonanie_% + timestamp (APPEND)
ZASADA: APPEND ONLY — nowe iteracje dołączane; istniejące NIENARUSZALNE.

Klucze per sesja:
    sesja_bazowa_[id]: iteracja_1 / iteracja_2 / iteracja_3 / iteracja_zap_N
    sesja_delta_[id]:  iteracja_delta_1 / iteracja_delta_2 / ...
```

> **Dlaczego nienadpisywalność.** Trzy iteracje to **ścieżka rozumowania**, nie tylko wynik. Gdyby iteracja 2 nadpisała iterację 1, przepadłaby informacja, *jak* linia ewoluowała pod ostrzałem — a to właśnie ona jest najcenniejsza przy takeover (R2). Vault-sad to **protokół konfrontacji**, czytany jak stenogram rozprawy. DOSSIER wszystkich iteracji służy takeover-dossier: IF 3×FAIL + takeover → orchestrator korzysta z NAJLEPSZYCH fragmentów per iteracja.

---

## Schemat wpisu per iteracja (w `danaco-agent-vault-sad`)

```json
{
  "iteracja_N": {
    "teza":        "pełna teza obalająca (kontrteza + ognisko + podstawa + skutek)",
    "kontrteza":   "twierdzenie OBALAJĄCE linię, falsyfikowalne (1 zdanie)",
    "ognisko":     "konkretny punkt linii pod ostrzałem (pinpoint w osi pisma)",
    "podstawa":    "cytat normy/orzeczenia 1:1 z bazy (pinpoint — R3) + ratio_decidendi",
    "skutek":      "konkretny skutek procesowy gdy cios pada",
    "kryteria":    { "a_specyficznosc": "bool", "b_podstawa_norm": "bool",
                     "c_trafnosc_faktyczna": "bool", "d_skutecznosc_proc": "bool" },
    "przekonanie_%": "0..100 (≥80 = cios przebija → linia UPADA)  [zapis: orchestrator]",
    "werdykt":     "BRONI SIĘ | UPADA | DO PRZEBUDOWY            [zapis: orchestrator]",
    "timestamp":   "ISO-8601                                      [zapis: orchestrator]",
    "wywolanie":   "bazowe | delta"
  }
}
```

## Sekcja syntetyczna `vault.sad` (główny vault — zapis orchestratora)

```json
{
  "meta": { "etap": "sad", "sygnatura": "string", "wersja": "N", "timestamp": "ISO-8601",
            "agent": "danaco-agent-sad" },
  "sad": {
    "iteracja_1": { "...": "ref do danaco-agent-vault-sad" },
    "iteracja_2": { "...": "(jeśli FAIL1)" },
    "iteracja_3": { "...": "(jeśli FAIL2)" },
    "werdykt_finalny": "BRONI SIĘ | UPADA | DO PRZEBUDOWY",
    "wariant_po_fail": "linia_wzmocniona | linia_zapasowa_aktywowana | 3xFAIL_przepusc | STOP_konsultacyjny | null",
    "proof_przejscia_PASS": { "werdykt": "BRONI SIĘ", "iteracja": "N", "przekonanie_%": "<80", "timestamp": "ISO-8601" }
  },
  "status": "DALEJ | ZAWRÓĆ | PENDING"
}
```

> `proof_przejscia_PASS` jest **wymagany przez orchestratora** do inicjacji `danaco-agent-redakcja`. Bez niego redakcja nie startuje.

---

## Pola ewidencyjne (obowiązkowe per wywołanie)

| Pole | Opis | Autor zapisu |
|---|---|---|
| `iteracja_1..3` / `iteracja_delta_N` | Kolejne iteracje konfrontacji (APPEND, nienadpisywalne) | agent (treść) + orchestrator (werdykt) |
| `werdykt_finalny` | Wynik sesji: `BRONI SIĘ` (<80%) / `UPADA` / `DO PRZEBUDOWY` | orchestrator |
| `wariant_po_fail` | Działanie po nieobronieniu: wzmocnienie / linia zapasowa / przepuść 3×FAIL / STOP | orchestrator |
| `proof_przejscia_PASS` | Dowód PASS — warunek inicjacji redakcji | orchestrator |

## Pętla, bramki, wejście

- **Wejście A:** `vault.strategia.linia_wiodaca` (WYŁĄCZNIE główna) + `armata` — izolacja (orchestrator).
- **Wejście B (cios):** produkt `danaco-agent-sad` po bramkach 3 (prowenancja) i 8 (wierność cytatu armaty) — brak prowenancji → STOP (R10 ARMATA-SALWA).
- **Ocena ≥80%** = koniunkcja (a)–(d) (P7) — patrz [`petla-konfrontacji.md`](petla-konfrontacji.md) §5.
- **Po 3×FAIL:** orchestrator → WARIANT A/B/C (`danaco-log: PETL_3xFAIL_PRZEPUSC` przy wariancie B).

## Wpis do `danaco-log` (autor: orchestrator)

```
"danaco-sad — linia: [ID]; PETL: [N] iteracji; werdykt finalny: BRONI SIĘ (przekonanie: 72%);
 proof_przejscia: TAK; checkpoint: zatwierdzono; artefakt: raport_probnego_sadu_v1"
```

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
