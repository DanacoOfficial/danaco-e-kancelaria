---
name: izolacja-linii
description: >-
  Dokument edukacyjny (learning czwarty) etapu sąd wyjaśniający, dlaczego
  agent sad otrzymuje wyłącznie linię wiodącą i armatę, a nie linie zapasowe
  ani argumentację warunkową. Opisuje techniczną izolację WEJŚCIA A, pułapkę
  efektu planu B osłabiającą siłę ataku, różnicę między punktem nośnym a
  ogniwem najsłabszym, symetrię izolacji w przepływie feedbacku FAIL oraz
  wyjątek dotyczący klasy C w delcie, gdzie sad symuluje sąd drugiej instancji
  broniący wyroku.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ④ — Izolacja linii (dlaczego agent_sad nie dostaje linii zapasowych)

> Cel pliku: wyjaśnić, **dlaczego izolacja WEJŚCIA A jest zasadą architektury, nie ograniczeniem** — i jaką pułapkę procesową neutralizuje.

---

## 1. Zasada — co agent sad widzi, a czego nie

```
WEJŚCIE A — danaco-agent-sad otrzymuje WYŁĄCZNIE:
    vault/strategia → linia_wiodaca   (linia GŁÓWNA — NIE ewentualna)
    vault/strategia → armata          (po R10 ARMATA-SALWA: bramki 3+8)

WYKLUCZONE Z WEJŚCIA (orchestrator NIE udostępnia — technicznie niedostępne):
    × petitum ewentualne          × linie zapasowe
    × argumentacja warunkowa      × kontrargumentacja i riposty
    × prognoza i profil ogona     × analiza ugodowa / BATNA
```

Izolacja jest **techniczna**, nie tylko regulaminowa: orchestrator fizycznie nie przekazuje tych sekcji agentowi. Agent nie może „przypadkiem zajrzeć" — nie ma do nich dostępu.

---

## 2. Pułapka, której izolacja zapobiega — „efekt planu B"

> **Gdyby sad widział linie zapasowe, mógłby „obronić" linię wiodącą myśląc: „przecież i tak mamy plan B".**

To jest **psychologiczny sabotaż testu**. Atakujący, który wie, że istnieje siatka bezpieczeństwa, atakuje *słabiej* — podświadomie traktuje upadek linii głównej jako mniej groźny. Ale na sali rozpraw **plan B zwykle nie istnieje**: sąd rozpoznaje żądanie główne, a linie zapasowe to często iluzja (petitum ewentualne bywa odrzucone razem z głównym, jeśli upada wspólna przesłanka).

```
BEZ izolacji:   sad atakuje "na 70%"  →  linia przechodzi  →  na sali pęka
Z izolacją:     sad atakuje "na 100%" →  słabość ujawniona  →  wzmocnienie ZANIM sala
```

Izolacja zmusza agenta do testowania linii głównej **tak, jakby była jedyna** — bo na sali rozpraw zwykle jest.

---

## 3. Dlaczego cios ma trafić w OŚ, nie w peryferia

```
Agent, który „przegrał" na argumencie drugorzędnym, NIE przetestował linii procesowej.
```

Gdyby agent widział całą architekturę strategii (linie zapasowe, warianty, ripostny), kusiłoby go, by zaatakować **najłatwiejszy** element — a najłatwiejszy to zwykle peryferia. Izolacja, ograniczając pole widzenia do **linii głównej + armaty**, kanalizuje atak na **oś**:

```
        linia_wiodaca (oś)              peryferia (niedostępne lub nieistotne)
   ┌─────────┴─────────┐               ┌──── argumenty poboczne
   ▼                   ▼               ▼     warianty ewentualne
ognisko nośne ◀── CIOS SADU          (sad ich NIE widzi → nie marnuje ciosu)
```

Por. punkt nośny ≠ ogniwo najsłabsze: [`../modules/danaco-mod-atak-analiza.md`](../modules/danaco-mod-atak-analiza.md).

---

## 4. Symetria izolacji — agent sad też jest „nie-widziany"

Izolacja działa w obie strony i obejmuje **przepływ feedbacku**:

```
FAIL → orchestrator UJAWNIA tezę obalającą AGENTOWI STRATEGIA  (by wzmocnił linię)
       orchestrator NIE ujawnia feedbacku AGENTOWI SAD          (sad nie „uczy się" bronić)
```

Dlaczego: gdyby agent sad dostawał informację zwrotną *jak* strategia wzmocniła linię, zacząłby budować ciosy „pod" znane wzmocnienia — przestałby być niezależnym adwersarzem, a stałby się współautorem linii. Jedyny moment, gdy ktokolwiek widzi tezę obalającą, to **ujawnienie strategii przy FAIL** — i to robi orchestrator, nie agent sad.

---

## 5. Izolacja a inne etapy — czym sad się różni

| Etap | Pole widzenia | Charakter |
|---|---|---|
| ratio / strategia | Pełny vault (akta, podstawy, linie) | **Buduje** — potrzebuje całości |
| **sad** | **WYŁĄCZNIE linia_wiodaca + armata** | **Atakuje** — celowo zawężone |
| redakcja | Pełny vault + studio | **Składa** — potrzebuje całości |

Sad jest **jedynym etapem celowo odciętym** od większości vault. To nie niedopatrzenie uprawnień — to *warunek wiarygodności testu*. Pełny dostęp uczyniłby z sadu kolejny etap budujący, a nie burzący.

---

## 6. Wyjątek w delcie — gdy izolacja ustępuje twardemu warunkowi

W delcie C (rozstrzygnięcie sądu) agent sad symuluje **sąd II instancji broniący wyroku** — wciąż na wyizolowanej linii (zarzuty zaskarżenia), ale cel adwersaryjny się zmienia (SĄD, nie PRZECIWNIK). Izolacja WEJŚCIA A pozostaje; zmienia się jedynie *kogo* sad symuluje. Jeśli nowy zapalnik wnosi fakt **o źródle w aktach** dotykający fundamentu linii (filtr relacyjny R6 = TRUE), decyzja o powrocie do akt należy do **warunku twardego w kontrakcie strategii** — agent sad nadal nie dostaje surowych akt, lecz zaktualizowaną linię. Szczegóły: [`../../../contracts/danaco-contract-sad.md`](../../../contracts/danaco-contract-sad.md) §10–11.

---

## 7. Reguła praktyczna dla agenta

> **Zachowuj się tak, jakby linia główna była jedyną szansą klienta.** Nie zakładaj siatki bezpieczeństwa. Nie szukaj „łatwego" celu poza osią. Twoim zadaniem jest znaleźć cios, który *zakończyłby sprawę* — bo dokładnie takiego ciosu szuka przeciwnik. Jeśli go znajdziesz, dałeś klientowi szansę wzmocnić linię. Jeśli linia go wytrzyma — masz dowód, że jest naprawdę mocna.

---

## Powiązania

- [`sad-overview.md`](sad-overview.md) — rola sadu i cztery cechy konstytutywne.
- [`struktura-ciosu.md`](struktura-ciosu.md) — jak zbudować cios w oś.
- [`petla-konfrontacji.md`](petla-konfrontacji.md) — ujawnienie tezy przy FAIL.
- [`../SKILL.md`](../SKILL.md) — segregacja uprawnień (READ/WRITE/BRAK).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
