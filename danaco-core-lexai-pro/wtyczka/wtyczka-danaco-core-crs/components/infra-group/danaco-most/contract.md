---
name: danaco-most-contract
description: >-
  Kontrakt wywołania komponentu danaco-most — infrastruktura HUB↔silnik: drenuje skrzynkę
  zleceń operatora (inbox), wykonuje preset (audyt, terminy, pismo, analiza, etap) i odbija
  stan do vault, domykając obieg operator → silnik → operator widoczny w UI DanacoHUB.
  Transport: lokalny serwer MCP (stdio/HTTP-SSE), dostęp do plików vault/inbox/outbox.
  Realizuje KANAŁ 2 dla Hub i sygnał wejściowy dla orchestratora — WYŁĄCZNIE infrastruktura
  HUB↔silnik, nie transport między etapami.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — danaco-most

## 1. Rola w pipeline

Pętla wykonawcza mostu z aplikacją **DanacoHUB**: drenuje skrzynkę zleceń operatora (inbox),
wykonuje preset (audyt, terminy, pismo, analiza, etap…) i odbija stan do vault (UI HUB widzi
etap, werdykty bramek, artefakty). Obieg operator → silnik → operator realizowany przez
lokalny serwer MCP (stdio lub HTTP/SSE) z dostępem do systemu plików vault/inbox/outbox
(nie przez bezpośredni zapis plików z sieci). Realizuje **KANAŁ 2** dla Hub (vault/index/log)
oraz dostarcza orchestratorowi sygnał wejściowy (skrzynka, brief). **WYŁĄCZNIE infrastruktura
HUB↔silnik** — NIE transport między etapami.

## 2. Warunek aktywacji (bieg bazowy / delta)

**WARUNKOWY.** Aktywacja: polecenie obsługi skrzynki HUB („obsłuż skrzynkę HUB" / „drenuj
inbox") — raz, przez `/loop`, lub przez watchera. Most jest agnostyczny względem biegu
bazowego i delty: preset zlecenia decyduje o torze (orchestrator rozpoznaje bieg bazowy
vs deltę na podstawie stanu vault), most tylko obieguje zlecenie.

## 3. Kontrakt I/O

**Wejście:** polecenie obsługi skrzynki; zlecenia operatora w inbox (`<job_id>`: NOWE /
W_TOKU-wygasły-lease); dostępny lokalny vault HUB.

**Narzędzia MCP:** `hub-plan`, `hub-pojednaj`, `hub-inbox-lista`, `hub-podejmij`,
`hub-outbox-zapisz`, `hub-inbox-potwierdz`, `hub-sync-vault`, `hub-zakoncz`,
`hub-brief-akceptuj`, `hub-akta-lista`.

`hub-inbox-potwierdz` jest **odrębnym narzędziem** (alias `hub_inbox_potwierdz`, tryb RW):
aktualizuje status zlecenia w inbox (przyjmuje `PRZETWARZANE|GOTOWE|BLAD`) — wywoływane przez
`hub-zakoncz` jako drugi krok finalizacji (po `hub-outbox-zapisz`, przed `hub-sync-vault`).

Obowiązkowa kolejność kroków pętli:
`KROK 0: hub-plan → KROK 1: hub-pojednaj → KROK 2: hub-inbox-lista → KROK 3 (per zlecenie):
hub-podejmij → wykonanie presetu → hub-zakoncz [outbox-zapisz → inbox-potwierdz → sync-vault]
→ KROK 4: raport operatorowi`.
`hub-zakoncz` egzekwuje niepodzielną sekwencję finalizacji: outbox → status inbox → sync vault.
Koperta: `{ok, dane|blad{kod, opis, szczegoly}, wersja, ostrzezenia?}`.

**Wyjście:** wykonane zlecenia w outbox + zsynchronizowany vault. Wynik:
`{status: OK|BLAD|CZEKA_NA_OPERATORA, werdykt?, etap?, artefakty?:[{typ,format,sciezka,sha256}], log?:[...]}`.

## 4. Bramki

Most sam nie ocenia merytorycznie. Bramki DanacoGate uruchamiane są **pośrednio** przez
presety (np. preset `audyt` → `gate-audyt`). Most pilnuje obiegu, nie jakości treści.

## 5. Zależności

- `danaco-orchestrator` — wykonawca merytoryczny zlecenia; most przenosi zlecenie i odbija wynik.
- `danaco-rejestr` — vault/index/log synchronizowane do Hub (sync-back nadpisuje tylko pola sync).
- presety (`hub-plan().presety[...]`) — audyt / terminy / pismo / analiza / etap.
- DanacoHUB — aplikacja operatora (źródło zleceń, odbiorca wyników).

## 6. Błędy i reguły brzegowe

- **`BRAK_KONFIGURACJI_HUB`** — `hub-plan` zwraca błąd `E_HUBPLAN_002` gdy brak env
  (`DANACO_HUB_DIR` lub `DANACO_MCP_INBOX/OUTBOX/VAULT/SPRAWY_DIR`) i nie wykryto instalacji.
  Reakcja: STOP pętli; nie kontynuuj żadnego kroku; poproś operatora o konfigurację przed
  ponownym uruchomieniem. Reguła odpowiada stanowi `BRAK_KONFIGURACJI_HUB` z SKILL.md KROK 0.
- **Fail-loud, obieg zawsze domknięty:** błąd narzędzia → `hub-zakoncz(... status:BLAD, log:[...])`.
  Zlecenie nigdy nie zostaje w W_TOKU bez wyniku; lease wygasa → wraca do drenażu (presety idempotentne).
- **Kolejność finalizacji wymuszona:** outbox → status inbox → sync vault.
- **Nieznany preset** → BLAD (`NIEZNANY_PRESET`).
- **Punkt kontrolny nieprzekraczalny:** preset `pismo` zatrzymuje się po briefie (CZEKA_NA_OPERATORA);
  kontynuacja osobnym zleceniem `akcept_brief` (`hub-brief-akceptuj`).
- **Brief NIEAKTUALNY** (zapis po akceptacji) → preset `pismo` odmawiany przy podjęciu.
- **Sync-back** nadpisuje wyłącznie pola sync — NIGDY danych wejściowych operatora.
- **`VAULT_ZABLOKOWANY`** → nie ponawiaj ręcznie; `hub-pojednaj` przy następnym cyklu.
- **Walidacja statusów:** `hub-inbox-potwierdz` ∈ {PRZETWARZANE, GOTOWE, BLAD};
  `hub-outbox-zapisz` ∈ {OK, BLAD, CZEKA_NA_OPERATORA}.

## 7. Wyjście kontraktu (proof)

Komponent sterowania/scenariusza — **bez progu ilościowego ani własnego artefaktu domenowego**.
Proof = wykonane zlecenia w outbox + zsynchronizowany vault + ślad delegacji w `danaco-log`.

## Plik spec
Pełny opis: [`SKILL.md`](SKILL.md). Kanały: [`../../../orchestrator/kanaly-wyjscia.md`](../../../orchestrator/kanaly-wyjscia.md). Narzędzia: `tools/hub/danaco-tool-hub-*`. Registry: [`../../../meta/mapa-pokrycia-37.md`](../../../meta/mapa-pokrycia-37.md).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
