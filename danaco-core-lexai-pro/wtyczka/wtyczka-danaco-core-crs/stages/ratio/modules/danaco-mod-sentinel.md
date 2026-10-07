---
name: danaco-mod-sentinel
description: >-
  Moduł wykonawczy M0 etapu ratio opisujący mechanizm go/no-go weryfikujący
  dostępność i spójność bazy LEX (LEX_TRACE) oraz aktualność norm i
  orzeczeń (R9 sprzężone z DEADLINE-GATE), zanim agent zacznie budować
  podstawy prawne. Zawiera schemat decyzyjny, ryzyka techniczne i
  temporalne, które sentinel eliminuje, skille bazowe i delta, narzędzia,
  dane wejściowe/wyjściowe oraz bramki go/no-go, 0 i 1 wraz z zasadami
  stosowania w delcie.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — Sentinel (sonda LEX_TRACE · go/no-go)

## Przynależność

Etap: `danaco-ratio` | Sekwencja: **M0 z 6** (M0 + M1–M5) | Aktywacja: **ZAWSZE**

> M0 NIE jest bramką 0–9. To osobny mechanizm **go/no-go** wykonywany *przed* właściwą
> pracą merytoryczną. Bez sprawnej i aktualnej bazy LEX cała warstwa prawna byłaby
> oparta na cytatach niepotwierdzonych — co łamie bramkę 3 (prowenancja) u źródła.

## Cel

Zweryfikować **dostępność i spójność** bazy LEX (`LEX_TRACE`) oraz **aktualność**
weryfikacji norm/orzeczeń (R9 — gate aktualności sprzężony z DEADLINE-GATE) — zanim
agent zacznie budować podstawy prawne. Wynik: **GO** (kontynuacja pipeline) lub **NO-GO**
(eskalacja do orchestratora, etap nie startuje).

## Warunek aktywacji

ZAWSZE — pierwszy krok każdego wywołania (bazowego i delta). W delcie M0 dodatkowo sprawdza,
czy normy/orzeczenia nie zdezaktualizowały się między wersją bazową a datą zapalnika.

## Metodyka prawnicza (learning)

**Dlaczego sentinel jest pierwszy.** Prawnik, który cytuje uchylony przepis lub
nieaktualną tezę SN, traci wiarygodność na pierwszej rozprawie. Sentinel to odpowiednik
„sprawdzenia stanu prawnego na dzień" przed sporządzeniem pisma. Dwa ryzyka, które gasi:

1. **Ryzyko techniczne** — baza LEX niedostępna/niespójna → cytaty nie do zweryfikowania
   (bramka 3 nie ma jak zadziałać). NO-GO.
2. **Ryzyko temporalne (R9 → R1)** — norma zweryfikowana dawno temu, w międzyczasie
   znowelizowana/uchylona → subsumpcja pod nieobowiązujące brzmienie = błąd procesowy.

**Sprzężenie z DEADLINE-GATE.** Jeśli w sprawie istnieje aktywny termin procesowy
(zwłaszcza prekluzyjny), sentinel sygnalizuje bramce 1, że norma generująca termin musi
być sprawdzona pod kątem dotrzymania — nie generujemy pisma z normą, której termin minął.

## Schemat decyzyjny

```
                         M0 SENTINEL
   ┌─────────────────────────────────────────────────────────┐
   │ 1. LEX_TRACE → dostępność + spójność bazy LEX            │
   │      BRAK / NIESPÓJNA ──────────────► NO-GO ► checkpoint │
   │      OK ▼                                                 │
   │ 2. R9 GATE AKTUALNOŚCI — per każda norma i orzeczenie:   │
   │      IF aktualnosc.data_weryfikacji < zapalnik.data:     │
   │         → RECOVERY: ponowne wyszukanie aktualnej wersji  │
   │         → baza potwierdza aktualność ........ OK          │
   │         → norma nowelizowana po dacie weryf. . AKTUALIZACJA obligat. │
   │         → norma UCHYLONA ............. TEMPORALNY FAIL ► R1 (M1) │
   │ 3. DEADLINE-GATE (sprzężony z bramką 1):                  │
   │      IF termin prekluzyjny z normy minął → bramka 1 FAIL │
   │      ▼                                                    │
   │   GO ──────────────────────────────────► M1 PODSTAWY     │
   └─────────────────────────────────────────────────────────┘
```

## Skille (bieg bazowy)

1. Wywołaj `danaco-tool-sentinel` → `LEX_TRACE`: dostępność + spójność bazy LEX.
2. Wynik **BRAK / NIESPÓJNA** → **NO-GO** → `danaco-tool-orchestrator-checkpoint`
   (etap nie startuje; orchestrator decyduje o eskalacji do operatora).
3. Wynik **OK** → R9 gate aktualności per każda norma/orzeczenie kandydujące:
   - `aktualnosc.data_weryfikacji < zapalnik.data` → RECOVERY (ponowne wyszukanie).
   - norma nowelizowana po dacie weryfikacji → AKTUALIZACJA obligatoryjna (flaga do M1).
   - norma uchylona → **TEMPORALNY FAIL** → przekazanie do R1 (M1/M4).
4. DEADLINE-GATE: jeśli istnieje aktywny termin, sprawdź dotrzymanie per norma terminowa.
5. Wynik końcowy: **GO** → M1; w przeciwnym razie eskalacja.

## Skille (delta) — weryfikacja per moduł

- W KROKU 0 delty M0 jest **obowiązkowy w każdym wariancie**.
- Sprawdza, czy między wersją bazową a datą zapalnika norma/orzeczenie nie zostały
  znowelizowane/uchylone (R9). Jeśli tak → flaga do M1 (R1: przelicz kotwicę na nowym
  brzmieniu) i potencjalna kwalifikacja `KORYGUJ`.

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-sentinel` | `LEX_TRACE` | dostępność + spójność bazy LEX (go/no-go) |
| `danaco-tool-lex-aktualnosc` | per norma/orzeczenie | R9 — data weryfikacji vs. zapalnik |
| `danaco-tool-orchestrator-checkpoint` | przy NO-GO | eskalacja; etap nie startuje |

## Dane wejściowe modułu

`vault.case` (`zdarzenie.data`, terminy, reżim) · `zapalnik.data` (delta) · lista
norm/orzeczeń kandydujących (wstępna, z mapy faktów akta).

## Dane wyjściowe modułu

`go_no_go: GO | NO-GO` · `flagi_aktualnosci[]` (normy do AKTUALIZACJI / TEMPORALNY FAIL)
· `deadline_gate: OK | FAIL` — przekazywane do M1.

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| (go/no-go) | LEX_TRACE OK + R9 spełniony | nie dotyczy (mechanizm odrębny) |
| 0 (temporalna) | brak normy uchylonej w puli kandydatów | sprzężona z R1 (M1/M4) |
| 1 (DEADLINE-GATE) | termin prekluzyjny nie minął | tylko gdy termin aktywny |

## Uwagi implementacyjne

- M0 jest **blokujący**: NO-GO zatrzymuje cały etap — nie wolno „symulować" GO.
- TEMPORALNY FAIL wykryty tu jest *miękką* flagą; twardy FAIL egzekwuje R1 w M1/M4.
- Sentinel nie ocenia treści — tylko dostępność, spójność i aktualność. Ocena norm = M1.

## Powiązania

- Następny moduł: [`danaco-mod-podstawy.md`](danaco-mod-podstawy.md)
- Learning: [`../learning/sentinel-i-lex-trace.md`](../learning/sentinel-i-lex-trace.md) · [`../learning/metryki-temporalne.md`](../learning/metryki-temporalne.md)
- Kontrakt: [`../../../contracts/danaco-contract-ratio.md`](../../../contracts/danaco-contract-ratio.md) (M0)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
