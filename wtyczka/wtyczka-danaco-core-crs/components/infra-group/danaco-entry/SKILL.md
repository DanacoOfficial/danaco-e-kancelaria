---
name: danaco-entry
user-invocable: false
description: >-
  Cienki komponent infrastrukturalny (warstwa poprzeczna) w pipeline Danaco Core CRS. Nie działa dziś jako osobny komponent — logika przeniesiona do orchestratora, do warstwy routingu deterministycznego (bazowy/delta/etap). Plik zachowano jako dokumentację roli wejściowej: rozpoznanie sytuacji wejściowej sprawy (nowa bez akt / akta na wejściu / sprawa w toku) i skierowanie do właściwej ścieżki — pierwszy krok każdej sprawy przed analizą, poprzedzony bramką pre-0 (konflikt interesów + RODO).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-entry

> Plik referencyjny komponentu (nie jest samodzielnym skillem) · Grupa: `infra-group` · Status: ✓¹ — **NIEAKTYWNY jako osobny komponent (logika w `danaco-orchestrator`)**

---

## ⚠ Adnotacja statusu — komponent nieaktywny

> **`danaco-entry` nie działa dziś jako osobny komponent — logika rozpoznania wejścia
> została przeniesiona do SKILL.md orchestratora, do warstwy routingu.** Komponent **nie ma własnego
> slug-a kanonicznego w rejestrze** (kolumna „Slug kanonalny" = —) i **nie jest osobnym
> agentem operacyjnym**. Ten plik zachowano jako **dokumentację roli wejściowej**: opisuje,
> *co* dawniej realizował danaco-entry i *gdzie* ta logika znajduje się obecnie, aby nie
> zgubić wiedzy metodycznej przy konsolidacji.
>
> Realizacja na żywo: [`../../../orchestrator/routing.md`](../../../orchestrator/routing.md)
> (KROK 1 WALIDACJA + KROK 2 ROUTING) oraz `danaco-tool-orchestrator-router`.

---

## Identyfikator kanonalny

`danaco-entry` (nieaktywny jako osobny komponent; slug rejestru = —). Funkcjonalnie = warstwa **rozpoznania stanu
wejścia** w orchestratorze (`danaco-orchestrator`).

---

## Rola

`danaco-entry` realizuje **rozpoznanie sytuacji wejściowej sprawy** i skierowanie do
właściwej ścieżki: nowa sprawa bez akt, akta na wejściu albo sprawa w toku. To **pierwszy
krok każdej sprawy — przed jakąkolwiek analizą**.

### Metodyka prawnicza — najpierw rozpoznanie, dopiero potem analiza

Najczęstszym błędem na starcie jest rzucenie się do analizy, zanim wiadomo, z czym mamy do
czynienia. Inaczej prowadzi się sprawę dopiero zawiązywaną, inaczej taką, której akta
wpłynęły, a jeszcze inaczej sprawę w toku, w której pojawił się nowy dokument. Rozpoznanie
wejścia ustala ten kontekst i kieruje sprawę do właściwego scenariusza — chroniąc przed
marnowaniem pracy na niewłaściwej ścieżce. W architekturze v1.0 to rozpoznanie jest częścią
**routingu deterministycznego** orchestratora (bieg bazowy/delta/etap).

Przed właściwym rozpoznaniem działa **bramka pre-0** (recepcja): kontrola **konfliktu
interesów** względem portfela oraz **zgodność przyjęcia** (identyfikacja klienta, podstawa
RODO w metryce). Brak podstawy albo wykryty konflikt = **blokada krytyczna** — sprawy nie
wolno prowadzić.

---

## Etap i moduł

Etap: `infra` (logika przeniesiona do `danaco-orchestrator`) | Moduł: — (logika zawarta w routingu orchestratora, nie
jako osobny `danaco-mod-*`).

Mapowanie wariantów wejścia na ścieżki routingu (gdzie realizowana jest dziś logika entry):

| Wariant wejścia (entry) | Ścieżka routingu orchestratora | Warunek deterministyczny |
|---|---|---|
| nowa sprawa bez akt | ŚCIEŻKA 1 (bieg bazowy) — wszczęcie/ramowanie, oczekiwanie na akta | `vault = null` LUB `ukończone_etapy = 0` |
| akta na wejściu | ŚCIEŻKA 1 (bieg bazowy) — pełne prowadzenie `case → … → redakcja` | jw. + materiał obecny |
| sprawa w toku | ŚCIEŻKA 2 (delta) — analiza delty (nowy materiał) | vault istnieje AND ≥1 ukończony etap |
| żądanie etapu | ŚCIEŻKA 3 (etap) | prompt zawiera `etap: [nazwa]` |

---

## Warunek aktywacji

**ZAWSZE** (jako pierwszy krok), ale **realizowany przez `danaco-orchestrator`** — nie jako osobny
komponent. Aktywuje się przy starcie pracy nad sprawą, przed analizą merytoryczną. Bramka
pre-0 (konflikt + RODO) jest warunkiem wstępnym prowadzenia sprawy.

---

## Wywołanie

Dawniej osobne wywołanie; dziś = wewnętrzna logika routingu orchestratora:

```
1a. WALIDACJA   danaco-tool-sprawa-projekcja + danaco-tool-hash   (odczyt repo / integralność)
1b.             IF hash_mismatch → STOP
                   danaco-tool-orchestrator-log(ERROR integralność) → STAN 3
                   (brak dalszego routingu; brak inicjacji agenta; brak PDF)
                IF brak repo → danaco-tool-sprawa-init → ŚCIEŻKA 1 (bieg bazowy)
2.  (pre-0)     intake / kontrola konfliktu + RODO → sekcja konflikt; konflikt = BLOKADA
3.  KLASYFIKACJA danaco-tool-orchestrator-router → kolejność deterministyczna:
                   (i)  prompt zawiera "etap: [nazwa]" → ŚCIEŻKA 3
                   (ii) vault = null LUB ukończone_etapy = 0 → ŚCIEŻKA 1
                   (iii) vault istnieje AND ukończone_etapy ≥ 1 → ŚCIEŻKA 2
4.  DELTA       danaco-tool-sprawa-diff (dla sprawy w toku — tylko ŚCIEŻKA 2)
                   → zakres nowego materiału; ustalenie opisu zapalnika
5.  ROUTING     skierowanie do ŚCIEŻKI 1/2/3 (decyzja jawna, zapisana)
6.  ZAPIS       decyzja rozpoznania → danaco-index + wpis danaco-log
```

> **Reguła brzegowa (krok 1b):** `hash_mismatch` zatrzymuje routing **przed jakąkolwiek
> inicjacją agenta**. Praca na aktach o niespójnym hashu = ryzyko oparcia pisma na
> nieaktualnym lub zmodyfikowanym poza systemem stanie. Wynik: STAN 3 (error terminalny),
> wpis do logu, brak PDF. Identyczna logika: `orchestrator/routing.md` sekcja 2, reguła RT-2.

---

## Wejście / Wyjście

**Wejście:** start pracy nad sprawą; sytuacja wejściowa (akta / brak akt / istniejący stan w
toku); prompt operatora / sygnał Hub.

**Wyjście:** **decyzja rozpoznania** = wariant wejścia + wybrana ścieżka/scenariusz; dla
sprawy w toku — zakres delty. Zapis decyzji do `danaco-index` + wpis `danaco-log`.

**Zależności:** `danaco-orchestrator` (przejął logikę — realizuje routing); `danaco-rejestr`
(projekcja/init/delta, zapis sekcji); `danaco-gate` (bramka pre-0).

---

## Zasady specyficzne

| # | Reguła |
|---|---|
| **EN-1** | Nie rozpoczynaj pełnej analizy przed ustaleniem wariantu wejścia. |
| **EN-2** | Sprawa w toku NIGDY nie jest analizowana od zera — czytaj stan (projekcja) i licz deltę. |
| **EN-3** | Klasyfikacja ze **stanu rejestru**, nie z domysłu (czy vault istnieje, co zawiera). |
| **EN-4** | Bramka pre-0: konflikt interesów lub brak podstawy RODO = blokada krytyczna (sprawy nie wolno prowadzić). |
| **EN-5** | Zapisz decyzję rozpoznania do `danaco-index` + wpis do `danaco-log` (ślad delegacji). |
| **EN-6** | Rozpoznanie nie rozstrzyga merytorycznie — przygotowuje właściwy tor; ustalenia procesowe zapadają na etapach docelowych. |

**Wzorzec rozumowania (learning) — routing to decyzja, nie domysł.** Rozpoznanie kończy się
*decyzją* (jaki wariant, jaka ścieżka), opartą na rzeczywistym stanie rejestru, nie na
przeczuciu. Dla sprawy w toku punktem wyjścia jest projekcja + delta — gwarancja, że praca
dotychczasowa nie zostanie powtórzona ani utracona. To dlatego determinizm leży w odpowiedzi
(zawsze pełny re-run sekwencji), a nie w wyzwalaczu (zapalnik delta jest otwarty).

---

## Powiązania

- Karta wywołania komponentu: [`contract.md`](contract.md).
- **Komponent przejmujący logikę:** [`../../../orchestrator/SKILL.md`](../../../orchestrator/SKILL.md) (danaco-orchestrator / routing).
- Realizacja na żywo: [`../../../orchestrator/routing.md`](../../../orchestrator/routing.md) (KROK 1+2).
- Drugi nieaktywny komponent tego typu (tor pełny): [`../danaco-dissect/SKILL.md`](../danaco-dissect/SKILL.md).
- Rejestr (projekcja/delta): [`../danaco-rejestr/SKILL.md`](../danaco-rejestr/SKILL.md).
- Registry: [`../../../meta/mapa-pokrycia-37.md`](../../../meta/mapa-pokrycia-37.md).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
