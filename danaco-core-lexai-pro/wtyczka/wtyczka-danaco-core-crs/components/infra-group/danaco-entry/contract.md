---
name: danaco-entry-contract
description: >-
  Kontrakt wywołania komponentu danaco-entry — pierwszy krok każdej sprawy, przed jakąkolwiek
  analizą: rozpoznanie sytuacji wejściowej (nowa sprawa bez akt / akta na wejściu / sprawa w
  toku) i skierowanie do właściwej ścieżki, z bramką pre-0 (konflikt interesów + RODO).
  Komponent infrastrukturalny nieaktywny jako osobny byt operacyjny — logika rozpoznania
  wejścia żyje w orchestratorze (routing.md, delegatura bazowa); kontrakt zachowany jako
  opis roli i mapowania wariantów na ścieżki routingu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — danaco-entry

## 1. Rola w pipeline

Pierwszy krok każdej sprawy — **przed jakąkolwiek analizą**: rozpoznanie sytuacji wejściowej
i skierowanie do właściwej ścieżki. Trzy warianty: **nowa sprawa bez akt**, **akta na
wejściu**, **sprawa w toku**. Funkcjonalnie logika przeniesiona do `danaco-orchestrator` (rozpoznanie jest
dziś częścią routingu orchestratora). Realizacja: `orchestrator/routing.md` (KROK 1+2)
+ `danaco-tool-orchestrator-router`.

## 2. Warunek aktywacji (bieg bazowy / delta)

**ZAWSZE jako pierwszy krok** — ale realizowany przez `danaco-orchestrator`, nie jako osobny komponent.

**Warunek wstępny — integralność repo (przed routingiem):**
`hash_mismatch` dla któregokolwiek dokumentu = **STOP terminalny** (STAN 3, wpis logu, brak PDF).
Routing nie jest uruchamiany do czasu potwierdzenia integralności. Szczegóły: `orchestrator/routing.md` sekcja 2, reguła RT-2.

**Kolejność deterministyczna klasyfikacji** (pierwszy spełniony warunek wygrywa):

| Kolejność | Wariant wejścia | Ścieżka | Warunek |
|---|---|---|---|
| 1. | żądanie etapu | ETAP (ŚCIEŻKA 3) | prompt zawiera `etap: [nazwa]` |
| 2. | nowa bez akt / akta na wejściu | BIEG BAZOWY (ŚCIEŻKA 1) | `vault = null` LUB `ukończone_etapy = 0` |
| 3. | sprawa w toku | DELTA (ŚCIEŻKA 2) | vault istnieje AND `ukończone_etapy ≥ 1` AND brak `etap:` |

> Kolejność jest sztywna (reguła RT-1): parametr `etap:` to jawna intencja operatora i ma
> pierwszeństwo przed stanem vault. Odwrócenie kolejności może uruchomić pełny pipeline tam,
> gdzie operator chciał tylko serwisu jednego etapu.

## 3. Kontrakt I/O

**Wejście:** start pracy nad sprawą (brak wcześniejszego rozpoznania); dostęp do sytuacji
wejściowej (akta / brak akt / istniejący stan w toku).

**Sanitization wejścia (przed routingiem):**
- Prompt operatora normalizowany: spacje, wielkość liter, znaki specjalne — przed testem
  `etap: [nazwa]` (RT-1). Parsowanie parametru `etap:` oparte wyłącznie na stanie rejestru,
  nie na domyśle. Brak wartości po `etap:` = klasyfikacja jako brak parametru (fallback do
  warunku 2 lub 3).
- Dane wejściowe narzędzi MCP weryfikowane przez koperty odpowiedzi (`ok`, `blad{...}`);
  brak lub uszkodzona odpowiedź `sprawa-projekcja` traktowana jak `hash_mismatch` → STOP.

**Narzędzia MCP:** `intake-pre0`, `orchestrator-router`, `sprawa-projekcja`, `sprawa-init`,
`sprawa-diff`, `sprawa-zapisz-sekcje`. Koperta: `{ok, dane|blad{...}, wersja, ostrzezenia?}`.

**Wyjście:** decyzja rozpoznania (wariant + ścieżka/scenariusz); dla sprawy w toku — zakres
delty. Zapis do `danaco-index` + wpis `danaco-log`. (W praktyce funkcję pełni `danaco-orchestrator`.)

## 4. Bramki

**Bramka pre-0** (recepcja, poza domyślnym łańcuchem audytu pisma): konflikt interesów
względem portfela + zgodność przyjęcia (RODO, identyfikacja klienta) → sekcja `konflikt`.
Konflikt lub brak podstawy = **blokada krytyczna** (sprawy nie wolno prowadzić).

## 5. Zależności

- `danaco-orchestrator` — przejął logikę; realizuje routing.
- `danaco-rejestr` — projekcja / init / delta / zapis sekcji.
- `danaco-gate` — bramka pre-0.

## 6. Błędy i reguły brzegowe

- **hash_mismatch** — STOP terminalny (STAN 3) przed jakimkolwiek routingiem i inicjacją agenta; wpis logu; brak PDF. Nie ma wyjątku.
- Brak lub uszkodzona odpowiedź `sprawa-projekcja` = traktowane jak `hash_mismatch` → STOP.
- Wejście w analizę bez rozpoznania wariantu i routingu = zakaz.
- Sprawa w toku analizowana od zera (bez delty) = zakaz.
- Klasyfikacja z domysłu zamiast ze stanu rejestru = zakaz.
- Klasyfikacja bez uwzględnienia kolejności deterministycznej (RT-1: `etap:` > pusty vault > niepusty vault) = błąd routingu.
- Konflikt interesów / brak RODO = blokada krytyczna.
- Zakończenie bez śladu delegacji w `danaco-log` = naruszenie integralności.

## 7. Wyjście kontraktu (proof)

Artefakt: **decyzja rozpoznania** (wariant + ścieżka). Komponent sterowania — bez progu
ilościowego. Proof = zapis decyzji do `danaco-index` + wpis `danaco-log`. (Realizowane przez
`danaco-orchestrator`.)

## Plik spec
Pełny opis: [`SKILL.md`](SKILL.md). Komponent przejmujący logikę: [`../../../orchestrator/SKILL.md`](../../../orchestrator/SKILL.md). Routing: [`../../../orchestrator/routing.md`](../../../orchestrator/routing.md). Registry: [`../../../meta/mapa-pokrycia-37.md`](../../../meta/mapa-pokrycia-37.md).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
