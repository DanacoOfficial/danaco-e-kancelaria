---
name: most-hub-prompt-01-pelna-analiza
description: >-
  Recepta presetu HUB `analiza_pelna`: pełny tok od akt do kompletu artefaktów — pętla agentowa wszystkich etapów (diagnostyka -> prawo -> subsumpcja -> kontra -> strategia -> próbny sąd wiodącej linii), przeliczenie terminów, mapa sprawy, karta kontrolna, analiza prawna, prognoza ilościowa i audyt bramek 0-9. Opisuje zlecenie, sekwencję narzędzi, punkty kontrolne WIODACA_LINIA/WERDYKT_SEDZIEGO i format wyniku.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# 01 · Pełna analiza sprawy → preset `analiza_pelna`

**Przycisk:** „Pełna analiza sprawy" · **Preset:** `analiza_pelna` · **Tryb:** RW · **Kierunek:** HUB → Claude → HUB

## Cel
Pełny tok od akt do kompletu artefaktów: rozpoznanie wejścia, pętla agentowa wszystkich etapów (diagnostyka → prawo → subsumpcja → kontra → strategia → próbny sąd wiodącej linii), przeliczenie terminów, mapa sprawy, karta kontrolna, analiza prawna, prognoza ilościowa i audyt bramek 0–9. Wynik odbity do kafla sprawy w HUB.

## Wyzwalacz i zlecenie
```json
{ "id": "2026-06-16T1012_IIKp20426_pelna", "case_folder": "II_Kp_204-26",
  "sygnatura": "II Kp 100/26", "preset": "analiza_pelna",
  "parametry": { "punkt_kontrolny": true, "rygor": "rygor" }, "status": "NOWE" }
```

## Sekwencja narzędzi
`orchestrator_router` → `orchestrator_petla` → `terminy_skanuj` → `studio_artefakt(mapa_sprawy)` → `studio_artefakt(karta_kontrolna)` → `studio_analiza_prawna` → `prognoza_ilosciowa` → `gate_audyt`

## Prompt inicjujący (recepta wykonania)
> Prowadzisz pełną analizę sprawy **{sygnatura}** (katalog akt `{case_folder}`). Pracuj wyłącznie narzędziami serwera MCP `danaco-core`; podstawy prawne tylko z bazy LEX, z prowenancją.
>
> 1. Rozpoznaj stan wejścia: `orchestrator_router(katalog_sprawy, sygnatura)` — ustal scenariusz (brak akt / akta / sprawa w toku).
> 2. Uruchom pełną pętlę agentową: `orchestrator_petla` po sekwencji pełnej. Po **DanacoTrigger** zatrzymaj się na checkpoincie `WIODACA_LINIA`; po **DanacoSedzia** na `WERDYKT_SEDZIEGO` — w obu wystaw wynik `CZEKA_NA_OPERATORA` i zwróć decyzję do HUB. Wznawiasz po decyzji operatora.
> 3. Przelicz terminy: `terminy_skanuj` (progi 30/14/7/3/1) — zasil terminarz sprawy.
> 4. Wytwórz artefakty: `studio_artefakt(mapa_sprawy)`, `studio_artefakt(karta_kontrolna)`, `studio_analiza_prawna`. PDF trafiają do `danaco-canvas/`, wersje + hash do `.danaco-index`.
> 5. Policz wartość oczekiwaną: `prognoza_ilosciowa`.
> 6. Zamknij audytem: `gate_audyt` (0–9). Werdykt DOPUSZCZONE wymaga kompletu 0–8.
> 7. Nie redagujesz pisma — to robi preset `pismo`. Trzymaj styl ekspercki Danaco; bez hedgingu i pustych konkluzji.

## Wynik (outbox)
```json
{ "status": "OK", "etap": "DanacoGate", "werdykt": "DOPUSZCZONE",
  "artefakty": [
    {"typ":"mapa_sprawy","sciezka":"sprawy/II_Kp_204-26/danaco-canvas/mapa.pdf"},
    {"typ":"karta_kontrolna","sciezka":"sprawy/II_Kp_204-26/danaco-canvas/karta.pdf"},
    {"typ":"analiza_prawna","sciezka":"sprawy/II_Kp_204-26/danaco-canvas/analiza.pdf"}],
  "log": ["router: 1b (akta)", "petla: 9/9 DALEJ", "gate: 0-9 DOPUSZCZONE"] }
```
Przy zatrzymaniu na checkpoincie: `status: "CZEKA_NA_OPERATORA"`, `werdykt` = pytanie decyzyjne (np. „zatwierdź wiodącą linię").

## Auto-load do HUB
`hub_sync_vault` odbija do `vault.cases[]`: `etap`, `audyt_gate`, `bramy`, `artefakty`. HUB renderuje kafel sprawy i listę PDF z `danaco-canvas/`.

## Punkty kontrolne
`WIODACA_LINIA` (po DanacoTrigger), `WERDYKT_SEDZIEGO` (po DanacoSedzia). HUB pokazuje „co zatwierdzasz / gdzie zajrzeć / dozwolone decyzje" i odsyła decyzję jako kolejne zlecenie.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
