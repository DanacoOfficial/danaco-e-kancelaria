---
name: danaco-event-contract
description: >-
  Kontrakt wywołania komponentu danaco-event — zawiązuje i prowadzi wątek wpadkowy jako
  odrębną podsprawę dziedziczącą kontekst sprawy głównej, z izolowanym sub-vault
  (danaco-agent-vault-watpliwosc), bez ingerencji w główną linię sporu; oblicza termin
  zażalenia (tydzień, art. 394 §2 KPC) jako bramkę krytyczną 1. Moduł warunkowy
  (mini-pipeline incydentalny) etapu danaco-delta, grupa delta-group — kontrakt jakościowy,
  bez progu ilościowego.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — danaco-event

---

## 1. Warunek aktywacji (bieg bazowy / delta)

| Ścieżka | Aktywacja | Warunek |
|---|---|---|
| **bazowa** (nowa sprawa) | ❌ NIEAKTYWNY | Bieg bazowy buduje sprawę główną; incydenty to zdarzenia w toku. |
| **delta** | ✅ WARUNKOWY | `IF wątek_incydentalny = TRUE THEN run` (art. 49 / 200 / 394 KPC i pokrewne) |

Może biec OBOK re-runu (ten sam sprint), NIGDY zamiast. Brama wejścia: wyłącznie po delegacji orchestratora (router → projekcja → delegacja).

---

## 2. Kontrakt I/O

### Wejście (od orchestratora)
```
zdarzenie_incydentalne : string (opis + typ wątku)
kontekst_glowny        : JSON READ-ONLY (danaco-tool-sprawa-projekcja)
termin                 : data + długość (gdy wątek terminowy)
```

### Wyjście (SUB-VAULT — odrębny od vault głównego)
```
danaco-agent-vault-watpliwosc:
  watek_wpadkowy.przedmiot_incydentu
  watek_wpadkowy.podstawa            : {akt, art, cytat_1:1}   (prowenancja)
  watek_wpadkowy.mini_strategia      : {podnosic, ryzyko_zwloki}
  watek_wpadkowy.pismo_wpadkowe
  watek_wpadkowy.dziedziczenie       : {sprawa_glowna, strony, fakty}
KANAŁ 1 (PDF): pismo wpadkowe
KANAŁ 2: wpis do danaco-index (podsprawa) + danaco-log
```

---

## 3. Bramki per-modułowe

| Bramka | Warunek PASS | Zasada POMINIĘTA |
|---|---|---|
| **1 — terminy** | Termin zażalenia (tydzień — art. 394 §2 KPC) obliczony i zarejestrowany | nie do pominięcia (KRYTYCZNA) |
| **3 — prowenancja** | Przepisy incydentu cytowane 1:1 z LEX (pinpoint) | KRYTYCZNA |
| (właściwe wątkowi) | wg charakteru (egzekucyjny → jak danaco-egzekucja) | — |

Bez progu ilościowego — kontrakt jakościowy. Ocena: `danaco-tool-etap-waliduj`.

---

## 4. Zależności

- **Narzędzia:** `danaco-tool-sprawa-projekcja` (read główny), `danaco-tool-sprawa-dodaj-podgraf` (sub-vault), `danaco-tool-lex-pakiet`, `danaco-tool-studio-draft`.
- **Komponenty:** `danaco-subsumpcja` (mini-kotwica), `danaco-studio` (redakcja), `danaco-terminy` (termin), `danaco-zabezpieczenie` / `danaco-egzekucja` (skierowanie wg charakteru).
- **Moduły:** `danaco-mod-delta-incydent` (rdzeń), `danaco-mod-delta-zabezpieczenie`, `danaco-mod-delta-terminy`.

---

## 5. Błędy i obsługa (3-strike, R-serie)

| Sytuacja | Reakcja |
|---|---|
| Termin zażalenia nieobliczony/niezarejestrowany | FAIL bramki 1 → retry (KRYTYCZNA) |
| Zapis wątku do vault głównego (naruszenie izolacji) | FAIL — błąd architektoniczny; cofnij, zapisz do sub-vault |
| Przepis bez cytatu 1:1 | FAIL bramki 3 → retry z prowenancją |
| Wątek usamodzielnił się | Przekwalifikuj na zapalnik klasy D (`danaco-update`, tryb DODATKOWY poziomy) |
| 3× FAIL z tej samej przyczyny | Takeover chirurgiczny orchestratora (R2) → STAN 2 |

---

## 6. Plik spec

Pełna metodyka: [`SKILL.md`](SKILL.md). Moduł: `stages/delta/conditional-modules/danaco-mod-delta-incydent.md`. Kontrakt nadrzędny: `contracts/danaco-contract-orchestrator.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
