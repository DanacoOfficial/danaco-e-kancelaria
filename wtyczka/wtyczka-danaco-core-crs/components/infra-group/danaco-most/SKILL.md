---
name: danaco-most
user-invocable: false
description: >-
  Cienka, lojalna warstwa obiegu HUB↔silnik w pipeline Danaco Core CRS — pętla wykonawcza mostu z aplikacją DanacoHUB. Drenuje skrzynkę zleceń operatora (inbox), wykonuje preset (audyt, terminy, pismo, analiza, etap) przez lokalny serwer MCP i odbija stan do vault, domykając obieg operator → silnik → operator widoczny w UI HUB. Realizuje KANAŁ 2 (vault/index/log); fail-loud, obieg zawsze domknięty (outbox → status inbox → sync vault). Punkt kontrolny operatora jest twardy. Bez bramek własnych.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-most

> Plik referencyjny komponentu (nie jest samodzielnym skillem) · Grupa: `infra-group` · Status: ✓ istniejący

---

## Identyfikator kanonalny

`danaco-most`

Komponent infrastrukturalny typu **sterowanie / scenariusz**. Jest **WYŁĄCZNIE
infrastrukturą HUB↔silnik**: skrzynka zadań (inbox), skrzynka wyników (outbox),
synchronizacja vault i obsługa briefu. **NIE jest metodą transportu między etapami** — etapy
komunikują się przez `danaco-vault`/`danaco-rejestr`, nie przez most. Most łączy aplikację
**DanacoHUB** (gdzie operator klika analizy) z silnikiem pluginu.

> ⚠ Rozróżnienie nazewnicze (SPEC): „most" jako komponent = `danaco-most` (infrastruktura
> HUB↔silnik). „Most argumentacyjny" (WSKAZUJE NORMĘ + POPIERA AUTORYTETEM) to inny byt —
> element bramki 6 / `danaco-styl`. Nie mylić.

---

## Rola

`danaco-most` to **pętla wykonawcza mostu z DanacoHUB**: drenuje skrzynkę zleceń operatora,
wykonuje preset (audyt, terminy, pismo, analiza, etap…) i odbija stan do vault, tak by UI
HUB widziało etap, werdykty bramek i artefakty. Obieg **operator → silnik → operator** —
realizowany przez lokalny serwer MCP (stdio lub HTTP/SSE) z dostępem do systemu plików
(inbox/outbox/vault); bez kopiuj-wklej, bez bezpośredniego zapisu plików z sieci publicznej.

### Metodyka — dlaczego most istnieje

Operator pracuje w HUB i klika przyciski analiz. HUB **nie wykonuje analiz sam** — zapisuje
**zlecenie** do skrzynki `inbox/<job_id>` i czeka. Wykonawcą jest Claude (klient MCP tego
pluginu): drenuje skrzynkę, wywołuje narzędzia serwera wg presetu, odbija stan do vault i
odkłada wynik do `outbox`. Most jest **cienką, lojalną warstwą obiegu** — nie podejmuje
decyzji merytorycznych (te należą do orchestratora i operatora), pilnuje wyłącznie, by każde
zlecenie zostało podjęte, wykonane, potwierdzone i zsynchronizowane — fail-loud, obieg zawsze
domknięty.

W architekturze Danaco Core CRS most realizuje **KANAŁ 2** dla Hub (vault/index/log) oraz
dostarcza orchestratorowi sygnał wejściowy (skrzynka, brief). Most jest narzędziowo po
stronie Hub; **autorem treści pozostaje orchestrator**, a most jedynie przenosi zlecenia i
odbija wyniki.

---

## Etap i moduł

Etap: `infra` (infrastruktura HUB↔silnik) | Moduł: — (komponent sterowania/scenariusza, bez
modułu operacyjnego `danaco-mod-*`; bez bramek własnych — uruchamia bramki *pośrednio* przez
presety).

Obieg (ASCII):

```
   DanacoHUB (operator klika)                     SILNIK (plugin / Claude MCP)
        │                                                  │
        │  zapis zlecenia → inbox/<job_id>                 │
        ▼                                                  │
   ┌──────────┐   hub-plan / hub-inbox-lista   ┌───────────▼───────────┐
   │  INBOX   │ ─────────────────────────────▶ │  PĘTLA danaco-most    │
   │ (zlecenia)│   hub-podejmij (lease)         │  wykonanie presetu    │
   └──────────┘                                 └───────────┬───────────┘
        ▲                                                   │ hub-outbox-zapisz
        │  hub-inbox-potwierdz (GOTOWE/BLAD)                ▼
   ┌──────────┐                                  ┌──────────────────┐
   │  OUTBOX  │ ◀────────────────────────────────│   wynik presetu  │
   │ (wyniki) │                                  └────────┬─────────┘
   └──────────┘                                           │ hub-sync-vault
        │                                                 ▼
        └──────────────── vault (UI HUB czyta etap/bramki/artefakty) ◀──┘
```

---

## Warunek aktywacji

**WARUNKOWY** — uruchamiany na polecenie obsługi skrzynki HUB („obsłuż skrzynkę HUB" /
„drenuj inbox"), raz albo cyklicznie (`/loop`), albo przez watchera HUB (Claude headless
przy nowych zleceniach). Pusta skrzynka = koniec cyklu (jeden koszt `hub-inbox-lista`).

| Tryb | Aktywacja |
|---|---|
| **na żądanie** | jeden cykl po komendzie operatora |
| **cyklicznie** | `/loop 2m obsłuż skrzynkę HUB` |
| **watcher (w tle)** | HUB uruchamia Claude headless przy nowym zleceniu → 1 cykl |

---

## Wywołanie

Procedura pętli (obowiązkowa kolejność):

```
KROK 0  hub-plan()            → konfiguracja: ścieżki skrzynek/vault, presety, procedura.
                               IF brak konfiguracji (BRAK_KONFIGURACJI_HUB) → STOP, poproś operatora.
KROK 1  hub-pojednaj()        → dosłanie do vault delt spraw z nieudanego sync (raport).
KROK 2  hub-inbox-lista()     → zlecenia NOWE + W_TOKU z wygasłym lease. Pusta = koniec cyklu.
KROK 3  per zlecenie (od najstarszego):
          a. hub-podejmij(job_id)         → lease (W_TOKU, lease_do, pid).
                                            LEASE_AKTYWNY → pomiń (równoległy przebieg).
                                            BRIEF_NIEAKTUALNY → domknij wynikiem BLAD.
          b. wykonaj sekwencję presetu z hub-plan().presety[preset]
             na (katalog_sprawy, sygnatura); parametry zlecenia → narzędzia.
          c. punkt kontrolny (preset 'pismo', punkt_kontrolny=true):
             zatrzymaj po briefie → status CZEKA_NA_OPERATORA;
             kontynuacja osobnym zleceniem akcept_brief (hub-brief-akceptuj).
          d. hub-zakoncz(job_id, wynik, case_folder, sygnatura)
             KOLEJNOŚĆ WYMUSZONA: outbox → status inbox → sync vault.
KROK 4  raport operatorowi    → ile zleceń, presety, werdykty, co czeka, co dosłało pojednanie.
```

**Narzędzia HUB (`tools/hub/`):** `hub-plan`, `hub-inbox-lista`, `hub-podejmij`,
`hub-inbox-potwierdz`, `hub-outbox-zapisz`, `hub-zakoncz`, `hub-sync-vault`, `hub-pojednaj`,
`hub-brief-akceptuj`, `hub-akta-lista`.

---

## Wejście / Wyjście

**Wejście:** polecenie obsługi skrzynki HUB; zlecenia operatora w inbox (`<job_id>` ze
statusem NOWE / W_TOKU-wygasły-lease); dostępny lokalny vault HUB do synchronizacji.

**Wyjście:** wykonane zlecenia w outbox + zsynchronizowany vault. Kształt wyniku:
`{status: "OK"|"BLAD"|"CZEKA_NA_OPERATORA", werdykt?, etap?, artefakty?: [{typ, format, sciezka, sha256}], log?: [...]}`.
Koperta zwrotki narzędzia: `{ok, dane|blad{kod, opis, szczegoly}, wersja, ostrzezenia?}`.

**Zależności:**
- `danaco-orchestrator` — wykonawca merytoryczny zlecenia (most tylko obieguje); KANAŁ 2.
- `danaco-rejestr` — vault/index/log synchronizowane do Hub (sync-back nadpisuje wyłącznie pola sync).
- presety (audyt/terminy/pismo/analiza/etap) — sekwencje narzędzi ze słownika `hub-plan`.

---

## Zasady specyficzne

| # | Reguła |
|---|---|
| **MO-1** | Most wykonuje WYŁĄCZNIE presety ze słownika `hub-plan()`; zlecenie z nieznanym presetem → BLAD (`NIEZNANY_PRESET`). |
| **MO-2** | Obieg zawsze domknięty (fail-loud): błąd narzędzia → `hub-zakoncz(... status:BLAD, log:[opis])`. Zlecenie nigdy nie zostaje w W_TOKU bez wyniku; po awarii lease wygasa i zlecenie wraca do drenażu (presety idempotentne). |
| **MO-3** | Kolejność finalizacji wymuszona kodem: **outbox → status inbox → sync vault**. Awaria w dowolnym punkcie nie gubi wyniku; porażkę samego sync dosyła `hub-pojednaj`. |
| **MO-4** | **Punkt kontrolny nieprzekraczalny:** decyzje merytoryczne (akceptacja briefu, wybór strategii) należą do operatora. Preset `pismo` zatrzymuje się po briefie (CZEKA_NA_OPERATORA). |
| **MO-5** | Maszyna stanów briefu: późniejszy zapis faktów/strategii/cytatów/grafu cofa akceptację do `NIEAKTUALNY`; preset `pismo` na takim briefie jest odmawiany przy podjęciu. |
| **MO-6** | Sync-back nadpisuje WYŁĄCZNIE pola sync (etap, audyt_gate, bramy, lex_trace_ok, artefakty, terminy, inbox, brief, sync_zrodlo, zaktualizowano) — NIGDY danych wejściowych operatora. |
| **MO-7** | `hub-inbox-potwierdz` przyjmuje tylko `PRZETWARZANE|GOTOWE|BLAD`; `hub-outbox-zapisz` tylko wyniki `OK|BLAD|CZEKA_NA_OPERATORA` — odrzucenie = błąd wywołania, nie danych. |
| **MO-8** | `VAULT_ZABLOKOWANY` zwracany po wyczerpaniu prób z backoffem — NIE ponawiaj ręcznie w pętli; zaplanuj `hub-pojednaj` przy następnym cyklu. |

**Wzorzec rozumowania (learning) — most nie myśli, most przenosi.** Pokusą jest, by most
„przy okazji" podjął decyzję (np. zaakceptował brief, bo „wygląda dobrze"). To złamanie
granicy: most jest warstwą obiegu, nie arbitrem. Punkt kontrolny operatora jest twardy —
osąd człowieka jest *krokiem*, nie zdaniem w prozie. Jeśli most zacznie decydować, system
traci kontrolę człowieka nad pismem trafiającym do sądu.

**Pułapka — zlecenie utknięte w W_TOKU.** Najgorszy stan to zlecenie „w toku" bez wyniku po
awarii. Reguła fail-loud + idempotentność presetów + wygasanie lease gwarantują, że każde
zlecenie albo się domknie (OK/BLAD), albo wróci do drenażu — nigdy nie zawiśnie cicho.

---

## Powiązania

- Karta wywołania komponentu: [`contract.md`](contract.md).
- Orchestrator (wykonawca merytoryczny, KANAŁ 2): [`../../../orchestrator/SKILL.md`](../../../orchestrator/SKILL.md).
- Kanały wyjścia: [`../../../orchestrator/kanaly-wyjscia.md`](../../../orchestrator/kanaly-wyjscia.md).
- Rejestr (vault/index/log synchronizowane): [`../danaco-rejestr/SKILL.md`](../danaco-rejestr/SKILL.md).
- Narzędzia HUB: `tools/hub/danaco-tool-hub-*` (plan, inbox, podejmij, outbox, zakoncz, sync, brief, akta-lista).
- Registry: [`../../../meta/mapa-pokrycia-37.md`](../../../meta/mapa-pokrycia-37.md).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
