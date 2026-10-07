---
name: tbd-03-armata-waliduj
description: >-
  Kontrakt decyzyjny priorytetu niskiego rozstrzygający podział odpowiedzialności w bramce 7 modułu strategia M2: czy armata-salwa (R10), licząca warianty linii wg formuły siły S, waliduje sama spójność strategii, czy walidacja jest osobnym przebiegiem armata-waliduj. Omawia napięcie generator kontra walidator, analogię do kontradyktoryjności (art. 232 KPC), wskazówkę decyzyjną wg pokrycia kryteriów oraz warunek zamknięcia: zapisana decyzja A/B i, jeśli B, test armata-waliduj na trzech sprawach.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# TBD-03 — Rola `danaco-tool-orchestrator-armata` w bramce 7 (strategia M2)

> **Priorytet: NISKI.** Element warstwy `strategia`, moduł M2. Decyzja
> architektoniczna o **podziale odpowiedzialności**: czy armata-salwa (R10) pełni
> jednocześnie walidację bramki 7 w strategia M2, czy walidacja jest osobnym,
> opcjonalnym przebiegiem (`armata-waliduj`). Nie blokuje go-live — obie ścieżki
> dają poprawny system; różnią się czystością separacji ról.

---

## Problem

`danaco-tool-orchestrator-armata` realizuje **R10 ARMATA-SALWA** — generuje wiele
wariantów linii argumentacyjnej (salwa), z których wybiera się najsilniejszą wg
modelu siły `S = 0.4·min(ogniwa) + 0.6·EV` (P8). Pytanie otwarte: czy ten sam
przebieg ma także **walidować bramkę 7** (spójność strategii) w module strategia
M2, czy bramka 7 ma być osobnym, niezależnym sprawdzeniem.

Napięcie:

- **Za połączeniem:** armata już iteruje warianty i liczy S — ma komplet danych do
  oceny spójności; jeden przebieg, mniej narzutu.
- **Przeciw (za rozdzieleniem):** łączenie *generowania* z *walidacją* w jednym
  narzędziu narusza zasadę „nie bądź sędzią we własnej sprawie". Walidator, który
  sam wyprodukował kandydatów, ma skrzywiony osąd — analogicznie do tego, dlaczego
  orchestrator (arbiter) NIE jest agentem (nie produkuje treści, którą ocenia).

---

## Metodyka — dlaczego separacja generatora i walidatora ma znaczenie

W architekturze Danaco rozdział ról jest **zasadą naczelną**: orchestrator
arbitruje, agent produkuje; SAD konfrontuje to, czego sam nie napisał. Walidacja
bramki przez generator łamie ten wzorzec — to ten sam błąd poznawczy, który w
procesie eliminuje się przez kontradyktoryjność (strona nie ocenia własnych
dowodów; robi to sąd po wysłuchaniu drugiej strony, art. 232 KPC, zasada
kontradyktoryjności).

```
   WARIANT A (połączony):
     armata-salwa ──generuje warianty──► wybiera S ──► [TAKŻE waliduje bramkę 7]
                                                          ▲ sędzia we własnej sprawie

   WARIANT B (rozdzielony):
     armata-salwa ──generuje warianty──► wybiera S
                                            │
                                            ▼
     armata-waliduj (osobny) ──niezależna ocena spójności──► bramka 7 PASS/FAIL
                                            ▲ świeże spojrzenie, brak konfliktu
```

> **Wskazówka decyzyjna:** jeśli S i kryterium bramki 7 są **rozłączne** (S mierzy
> siłę, bramka 7 mierzy spójność/kompletność), rozdzielenie jest tańsze
> koncepcyjnie niż się wydaje i warte ceny. Jeśli pokrywają się w ≥80%, połączenie
> jest pragmatyczne.

---

## Wymagania

- Jednoznaczne przypisanie: KTO waliduje bramkę 7 w strategia M2.
- Jeśli wariant B: zdefiniować `armata-waliduj` jako osobne narzędzie/przebieg z
  własnym kontraktem I/O (wejście: warianty + S; wyjście: PASS/FAIL bramki 7 +
  uzasadnienie).
- Zachowanie zasady `POMINIĘTA` dla bramki 7 gdy walidacja niedostępna.
- Spójność z R10 i z formułą S (P8).

---

## Scope

```
DOTYCZY:  strategia · moduł M2 · bramka 7 (spójność/kompletność strategii)
WYBÓR:    A = armata-salwa waliduje sama  |  B = osobny armata-waliduj
NIE DOTYCZY: generowanie wariantów (zawsze armata-salwa), wybór S (zawsze P8)
EFEKT:    czystość separacji ról vs. liczba przebiegów
```

---

## Format docelowy

- Decyzja zapisana w kontrakcie strategia (sekcja bramki 7).
- Jeśli B: spec narzędzia `armata-waliduj` w `tools/` (zgodnie z TBD-07).

---

## Lista kontrolna decyzji

- [ ] Ustalono, czy kryterium S pokrywa kryterium bramki 7.
- [ ] Przypisano właściciela walidacji bramki 7 (armata vs. armata-waliduj).
- [ ] Jeśli B: kontrakt I/O `armata-waliduj` zdefiniowany.
- [ ] `POMINIĘTA` działa, gdy walidacja niedostępna.
- [ ] Kontrakt strategia odzwierciedla decyzję.

---

## Pułapki

- **Cichy PASS** — generator, który waliduje siebie, ma tendencję do zaniżania
  surowości; bramka 7 staje się formalnością.
- **Podwójna praca** w wariancie B, jeśli kryteria faktycznie tożsame — wtedy
  rozdział jest kosztem bez korzyści.

---

## Warunek zamknięcia TBD

> Podjęta i zapisana decyzja A/B w kontrakcie strategia. Jeśli B — `armata-waliduj`
> wyspecyfikowany (TBD-07) i przetestowany na co najmniej 3 sprawach (wykrywa
> niespójność, którą armata-salwa przepuszczała). Akceptacja: architekt systemu.

---

## Powiązania

- Etap: [`../stages/strategia/`](../stages/strategia/)
- R10 / formuła S: [`../references/`](../references/), kontrakt [`../contracts/danaco-contract-strategia.md`](../contracts/danaco-contract-strategia.md)
- Spec narzędzia (jeśli B): [`tbd-07-tools-api-spec.md`](tbd-07-tools-api-spec.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
