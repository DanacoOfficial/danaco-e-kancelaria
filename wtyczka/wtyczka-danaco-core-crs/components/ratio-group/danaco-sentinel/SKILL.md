---
name: danaco-sentinel
user-invocable: false
description: >-
  Komponent M0 etapu ratio (subsumpcja) — sonda go/no-go wykonywana przed pracą merytoryczną warstwy prawnej. Weryfikuje dostępność, spójność i aktualność bazy Danaco LEX (LEX_TRACE), prowadzi wykrywczą fazę sentinela temporalnego (R1) i walidację procesową aktualności na dzień (R9) sprzężoną z DEADLINE-GATE, po czym wydaje twardy werdykt GO (etap rusza) albo NO-GO (eskalacja do orchestratora). Sam nie ma bramki DanacoGate: jego sygnały zasilają kontrolę R1 w M1/M4 oraz bramkę 1 (terminy).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-sentinel

> Komponent **M0** etapu `danaco-ratio`. Sonda **go/no-go** wykonywana *przed* właściwą
> pracą merytoryczną warstwy prawnej. Strażnik (sentinel) progu wejścia: nie pozwala
> agentowi rozpocząć budowy podstaw prawnych, dopóki baza LEX nie jest dostępna, spójna
> i **aktualna na dzień**. Tu rodzi się **R1 SENTINEL-TEMPORALNY** (jego miękka, wykrywcza
> faza) oraz **R9 WALIDACJA-PROCESOWA** (gate aktualności sprzężony z DEADLINE-GATE).

---

## Identyfikator kanonalny

`danaco-sentinel`

## Rola

Zweryfikować **dostępność, spójność i aktualność** bazy Danaco LEX (`LEX_TRACE`) zanim
agent `danaco-agent-ratio` zacznie kompletować podstawy prawne — i wydać twardy werdykt
**GO** (pipeline ratio rusza) albo **NO-GO** (eskalacja do orchestratora, etap nie startuje).

## Etap i moduł

Etap: `danaco-ratio` · Moduł: `danaco-mod-sentinel` (**M0 z 6** — moduł zerowy, przed
M1–M5). Mechanizm **go/no-go**, **NIE** bramka 0–9 systemu DanacoGate.

## Warunek aktywacji

- **bieg bazowy:** **ZAWSZE** — pierwszy krok każdego wywołania etapu ratio (warunek wejścia
  w pracę prawną; bez GO żaden inny moduł nie startuje).
- **delta:** **ZAWSZE** — wykonywany w KROKU 0 delty, **przed** każdym modułem; dodatkowo
  sprawdza, czy normy/orzeczenia nie zdezaktualizowały się między wersją bazową a **datą
  zapalnika** (R9 → R1).

## Wywołanie

Orchestrator / `danaco-agent-ratio` wywołuje komponent jako **M0**, z kontraktem
`kontrakt_etap` na etap ratio, **przed** kompletacją podstaw (M1). Sentinel nie jest
delegowalny do operatora ani nie produkuje treści domenowej — wydaje wyłącznie werdykt
techniczno-temporalny. W trybie sprawy każde wywołanie LEX przekazuje `katalog_sprawy`
+ `sygnatura`, by ślad `LEX_TRACE` wpiął się do `danaco-index` tej sprawy.

## Wejście / Wyjście

**Wejście (READ):**
```
vault.case:   zdarzenie.data, terminy (w tym prekluzyjne), rezim_procesowy
zapalnik.data (delta) — dzień, na który liczona jest aktualność
pula norm/orzeczeń kandydujących (wstępna, z mapy faktów akta — W2)
```

**Wyjście (sygnały do M1; zapis do log):**
```
go_no_go:            GO | NO-GO
flagi_aktualnosci[]: { norma, stan: AKTUALNA | AKTUALIZACJA | TEMPORALNY_FAIL }
deadline_gate:       OK | FAIL   (sprzężone z bramką 1 — terminy)
danaco-log:          wpis werdyktu + ewentualna eskalacja (orchestrator-checkpoint)
```

**Zależności:** wymaga `vault.case` (data zdarzenia, terminy); zasila **M1
`danaco-mod-podstawy`** (R1 twardy) i **bramkę 1** (DEADLINE-GATE).

---

## Metodyka (learning)

### Dlaczego sentinel jest pierwszy

Prawnik, który zacytuje **uchylony przepis** albo **nieaktualną tezę SN**, traci
wiarygodność już na pierwszej rozprawie — i to nieodwracalnie, bo przeciwnik wykorzysta
to jako dowód niestaranności całego pisma. Sentinel to cyfrowy odpowiednik czynności,
którą doświadczony pełnomocnik wykonuje *zanim* zacznie pisać: **sprawdzenia stanu
prawnego na dzień**. Gasi dwa różne ryzyka, których nie wolno mylić:

```
RYZYKO TECHNICZNE                       RYZYKO TEMPORALNE (R9 → R1)
─────────────────────                   ────────────────────────────
baza LEX niedostępna / niespójna   vs.  norma sprawdzona dawno; w międzyczasie
→ cytatów NIE da się zweryfikować       znowelizowana / uchylona
→ bramka 3 nie ma jak zadziałać         → subsumpcja pod nieobowiązujące
→ werdykt: NO-GO                          brzmienie = błąd procesowy
```

### R1 SENTINEL-TEMPORALNY — faza wykrywcza

`tempus regit actum` — czynność ocenia się wedle prawa z **chwili jej dokonania**
(art. XXVI–XXVII Przepisów wprowadzających KC; intertemporalność ustawowa). M0 wykonuje
**miękką, wykrywczą** fazę R1: oznacza normy podejrzane o brak obowiązywania w chwili
zdarzenia i przekazuje flagę do M1, gdzie R1 staje się **kontrolą twardą** (NIE bramka
DanacoGate 0 — ta należy do `danaco-wszczecie`/`danaco-forum`). Sentinel
nie usuwa normy — wykrywa i sygnalizuje; egzekucja należy do M1/M4.

```
R1 (faza M0 — wykrywcza):
  PER norma kandydująca:
    IF norma.data_wejscia_w_zycie  > zdarzenie.data → flaga TEMPORALNY_FAIL → M1
    IF norma.data_uchylenia (≠∅)   < zdarzenie.data → flaga TEMPORALNY_FAIL → M1
    IF norma nowelizowana po dacie weryfikacji        → flaga AKTUALIZACJA   → M1
    w przeciwnym razie                                 → AKTUALNA
```

### R9 WALIDACJA-PROCESOWA i sprzężenie z DEADLINE-GATE

R9 to **gate aktualności** — porównuje `data_weryfikacji` każdej normy/orzeczenia
z **dniem czynności** (bieg bazowy: dziś/data pisma; delta: `zapalnik.data`). Jeśli weryfikacja
jest starsza niż dzień czynności → **RECOVERY** (ponowne wyszukanie aktualnej wersji).
Dodatkowo sentinel sprawdza **terminy**: jeśli w sprawie istnieje aktywny termin
(zwłaszcza **prekluzyjny**), norma generująca ten termin musi być sprawdzona pod kątem
dotrzymania — nie wolno wszczynać pisma z normą, której termin minął. To DEADLINE-GATE,
zasilające **bramkę 1** (terminy) etapu case/akta.

---

## Schemat decyzyjny

```
                         M0 — danaco-sentinel
   ┌──────────────────────────────────────────────────────────────────┐
   │ 1. LEX_TRACE → dostępność + spójność bazy LEX                     │
   │       BRAK / NIESPÓJNA ───────────────────► NO-GO ► checkpoint    │
   │       OK ▼                                                         │
   │ 2. R9 GATE AKTUALNOŚCI — per norma i orzeczenie:                  │
   │       IF data_weryfikacji < dzień_czynności:                      │
   │          → RECOVERY (ponowne wyszukanie aktualnej wersji)         │
   │             • baza potwierdza ............... AKTUALNA            │
   │             • nowelizacja po dacie weryf. ... AKTUALIZACJA (→M1)  │
   │             • norma UCHYLONA ................ TEMPORALNY_FAIL(→M1·R1)│
   │ 3. DEADLINE-GATE (sprzężony z bramką 1):                          │
   │       IF termin prekluzyjny z normy minął → DEADLINE FAIL (→br.1) │
   │       ▼                                                            │
   │    GO ─────────────────────────────────────► M1 PODSTAWY          │
   └──────────────────────────────────────────────────────────────────┘
```

---

## Instrukcje krok-po-kroku

### Tryb bazowy

1. `danaco-tool-sentinel` → `LEX_TRACE`: ustal dostępność i spójność bazy LEX.
2. Wynik **BRAK / NIESPÓJNA** → **NO-GO** → `danaco-tool-orchestrator-checkpoint`
   (etap nie startuje; orchestrator decyduje o eskalacji do operatora). KONIEC.
3. Wynik **OK** → R9 gate aktualności **per** każda norma/orzeczenie kandydujące
   (`danaco-tool-lex-aktualnosc`):
   - `data_weryfikacji < dzień_czynności` → **RECOVERY** (ponowne wyszukanie),
   - nowelizacja po dacie weryfikacji → flaga **AKTUALIZACJA** do M1,
   - norma uchylona → **TEMPORALNY_FAIL** → flaga R1 do M1/M4.
4. **DEADLINE-GATE:** jeśli istnieje aktywny termin, sprawdź dotrzymanie per norma
   terminowa; termin prekluzyjny miniony → **DEADLINE FAIL** (sygnał do bramki 1).
5. Werdykt końcowy: **GO** → M1; w przeciwnym razie eskalacja. Wpis do `danaco-log`.

### Tryb delta (KROK 0)

- M0 **obligatoryjny w każdym wariancie** zapalnika — wykonywany przed każdym modułem.
- Sprawdza, czy między wersją bazową a **datą zapalnika** norma/orzeczenie nie zostały
  znowelizowane/uchylone (R9). Jeśli tak → flaga do M1 (R1: przelicz kotwicę na nowym
  brzmieniu) i potencjalna kwalifikacja delty **KORYGUJ**.

---

## Narzędzia

| Narzędzie | Wywołanie | Cel w komponencie |
|---|---|---|
| `danaco-tool-sentinel` | `LEX_TRACE` | dostępność + spójność bazy LEX (go/no-go) |
| `danaco-tool-lex-aktualnosc` | per norma/orzeczenie | R9 — data weryfikacji vs. dzień czynności |
| `danaco-tool-lex-prowenancja-orzeczenia` | per orzeczenie | spójność wpisu prowenancji (przygotowanie bramki 3) |
| `danaco-tool-orchestrator-checkpoint` | przy NO-GO | eskalacja; etap nie startuje |

---

## Bramki jakości

Sentinel **nie posiada** własnej bramki 0–9 — działa jako odrębny mechanizm go/no-go.
Jego sygnały zasilają jednak bramki innych modułów/etapów:

| Sygnał | Adresat | Skutek |
|---|---|---|
| TEMPORALNY_FAIL (R1) | M1 `danaco-mod-podstawy` | R1 twardy (norma usuwana z puli) |
| AKTUALIZACJA | M1 | obligatoryjna aktualizacja brzmienia |
| DEADLINE FAIL | bramka 1 (terminy, case/akta) | KRYTYCZNA — ryzyko prekluzji |

---

## Reguły specyficzne i reguły brzegowe

- **M0 jest blokujący:** NO-GO zatrzymuje cały etap — **nie wolno „symulować" GO**.
- TEMPORALNY_FAIL wykryty tu jest **miękką flagą**; twardy FAIL egzekwuje R1 w M1/M4.
- Sentinel **nie ocenia treści** — wyłącznie dostępność, spójność i aktualność. Ocena
  merytoryczna norm = M1; budowa kotwic = M4.
- **Pusty/mały wynik LEX nie jest awarią** — to poprawna odpowiedź bazy (luki istnieją);
  raportuj wprost, nie wszczynaj diagnostyki technicznej środowiska.
- Aktualność liczona **na dzień** (bieg bazowy: dziś/data pisma; delta: `zapalnik.data`) —
  nie „kiedyś sprawdzono", lecz „obowiązuje na dzień czynności".
- Norma `rezerwa_uzasadnienie` też podlega sentinelowi (może awansować w delcie).
- **Concurrent state:** M0 jest serializowany per sprawa (`sygnatura`). Dwa równoległe
  wywołania delta nie wykonują LEX_TRACE współbieżnie — drugie reużywa werdyktu
  pierwszego (TTL: sesja delta) lub dziedziczy NO-GO. Szczegóły: [`contract.md`](contract.md).

## Pułapki (kontrprzykłady)

- ❌ „Baza nie odpowiada — spróbuję `ps`/`kill`, żeby zrestartować serwer." → **nigdy**:
  to wiesza sesję. Poczekaj, ewentualnie powtórz to samo wywołanie raz; przy trwałej
  niedostępności → NO-GO + checkpoint.
- ❌ „Norma sprawdzona pół roku temu, pewnie wciąż obowiązuje." → R9 wymusza weryfikację
  na dzień; założenie ciągłości to klasyczny błąd temporalny.
- ❌ Potraktowanie sentinela jako bramki DanacoGate i „zaliczenie PASS" → M0 wydaje
  GO/NO-GO, nie PASS/FAIL; kontrolę R1 (twardą) egzekwuje dopiero M1.

---

## Powiązania

- Kontrakt wywołania: [`contract.md`](contract.md)
- Moduł etapu: [`../../../stages/ratio/modules/danaco-mod-sentinel.md`](../../../stages/ratio/modules/danaco-mod-sentinel.md)
- Następny komponent (M1): [`../danaco-lex/SKILL.md`](../danaco-lex/SKILL.md)
- Skill etapu: [`../../../stages/ratio/SKILL.md`](../../../stages/ratio/SKILL.md)
- Kontrakt dualny agenta: [`../../../contracts/danaco-contract-ratio.md`](../../../contracts/danaco-contract-ratio.md)
- Learning: `../../../stages/ratio/learning/sentinel-i-lex-trace.md` · `../../../stages/ratio/learning/metryki-temporalne.md`
- Rejestr komponentów: [`../../registry.md`](../../registry.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
