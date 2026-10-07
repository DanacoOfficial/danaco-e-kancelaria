---
name: README
description: >-
  Dokument wprowadzający do katalogu tbd, wyjaśniający, że znaczniki TBD to
  świadome kontrakty decyzyjne odraczające wybór architektoniczny do
  momentu dostępności realnych danych wdrożeniowych, a nie niedokończone
  fragmenty systemu. Zawiera zestawienie ośmiu znaczników z priorytetami
  (trzy krytyczne, dwa wysokie, jeden średni, dwa niskie), mapę zależności
  do TBD-06/07/08 blokujących produkcję, cykl życia TBD od otwarcia po
  wdrożenie oraz zasadę oznaczania bramki POMINIĘTA zamiast symulowania
  PASS
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# TBD — Znaczniki Decyzji Przed Produkcją

> **Czym ten katalog NIE jest.** To nie są atrapy, placeholdery ani „rzeczy
> niedokończone". To **świadome pozycje architektoniczne**, w których SPEC celowo
> wstrzymuje decyzję do momentu, gdy właściciel systemu (architekt + właściciel
> integracji + deweloper MCP) podejmie ją w oparciu o realne dane wdrożeniowe,
> a nie domysł projektowy. Każdy TBD to **kontrakt decyzyjny**: opisuje problem,
> wymagania, zakres, format docelowy i twardy warunek zamknięcia. Dopóki TBD nie
> jest zamknięty, odpowiadający mu element pozostaje JAWNIE oznaczony w systemie
> (bramka `POMINIĘTA` z adnotacją, nigdy symulacja `PASS`).

---

## 1. Dlaczego TBD, a nie „zrobimy później"

W architekturze Danaco istnieje twarda zasada: **żaden element nie udaje, że
działa.** Bramka `POMINIĘTA` zostawia ślad w `danaco-log`; takeover chirurgiczny
zostawia flagę UX (STAN 2); pominięty cytat blokuje prowenancję (bramka 3). TBD
jest rozszerzeniem tej samej dyscypliny na poziom architektury: zamiast
zaimplementować coś „na oko" i ukryć dług techniczny, zapisujemy decyzję otwartą
w sposób **audytowalny**. Dzięki temu:

1. Orchestrator wie, że dany moduł może zwrócić `POMINIĘTA` legalnie (np. case M4
   bez portfolio-indeksu) i nie traktuje tego jako błędu.
2. Deweloper wie, czego jeszcze nie wolno produkcyjnie wdrażać (Hub bez TBD-06,
   MCP bez TBD-07).
3. Właściciel widzi listę realnych blokerów przed go-live, z priorytetem.

> **Reguła brzegowa:** TBD krytyczny otwarty = **STOP produkcyjny** dla zależnego
> kanału. TBD-06 otwarty ⇒ KANAŁ 2 (Hub) nie idzie na produkcję. TBD-07 otwarty
> ⇒ narzędzia MCP nie idą na produkcję. TBD-08 otwarty ⇒ żaden kontrakt nie ma
> certyfikatu akceptacyjnego. To nie jest miękka rekomendacja — to bramka.

---

## 2. Zestawienie 8 TBD z priorytetami

| # | Plik | Element | Etap / warstwa | Priorytet | Blokuje |
|---|---|---|---|---|---|
| 01 | `tbd-01-streszczenia-impl.md` | `danaco-streszczenia` per-dokument | akta · moduł 2 | **WYSOKI** | delegaturę delta akta (KROK 0) |
| 02 | `tbd-02-portfolio-indeks.md` | `portfolio-indeks` → `danaco-korelacje` | case · moduł 4 | **WYSOKI** | korelacje cross-case |
| 03 | `tbd-03-armata-waliduj.md` | rola `orchestrator-armata` w bramce 7 | strategia · moduł 2 | NISKI | nic twardo (alternatywa) |
| 04 | `tbd-04-korelacje-granularnosc.md` | granularność portfolio-indeksu | case · moduł 4 | ŚREDNI | TBD-02 + pole vault.case |
| 05 | `tbd-05-kontrakty-dualne.md` | dokumenty `danaco-contract-[etap]` dual | cross | NISKI | nic (już zbudowane szkielety) |
| **06** | `tbd-06-vault-json-schema.md` | formalne JSON Schema per etap | vault/ | **KRYTYCZNY** | parser Hub / KANAŁ 2 |
| **07** | `tbd-07-tools-api-spec.md` | spec API narzędzi (params/types/errors) | tools/ | **KRYTYCZNY** | implementację MCP |
| **08** | `tbd-08-testy-akceptacyjne.md` | kryteria testów per kontrakt/delegatura | contracts/ | **KRYTYCZNY** | certyfikację kontraktów |

**Rozkład priorytetów:** 3 KRYTYCZNE (06, 07, 08) · 2 WYSOKIE (01, 02) ·
1 ŚREDNI (04) · 2 NISKIE (03, 05).

---

## 3. Mapa zależności TBD (ASCII)

```
                         ┌──────────────────────────────┐
                         │  TBD-04 granularność korelacji│  [ŚREDNI]
                         │  (per-klient/sąd/strona/all)  │
                         └───────────────┬──────────────┘
                                         │ determinuje pole
                                         ▼
   ┌─────────────────────┐    ┌──────────────────────────┐
   │ TBD-01 streszczenia  │   │ TBD-02 portfolio-indeks   │  [WYSOKI]
   │ per-dok (akta M2)    │   │ (case M4 — cross-case)    │
   │ → pole danaco-index  │   │ → HUB→indeks→case         │
   └──────────┬──────────┘    └────────────┬─────────────┘
              │ pole w index               │ pole w vault.case
              └──────────────┬─────────────┘
                             ▼
              ┌──────────────────────────────┐
              │ TBD-06 vault JSON Schema      │  [KRYTYCZNY]
              │ (formalizuje WSZYSTKIE pola)  │  ← zależy od 01 i 04
              │ → BLOKUJE parser Hub          │
              └──────────────┬───────────────┘
                             │
              ┌──────────────┴───────────────┐
              ▼                              ▼
   ┌────────────────────┐        ┌────────────────────────┐
   │ TBD-07 tools API   │        │ TBD-08 testy akcept.   │  [KRYTYCZNE]
   │ → BLOKUJE MCP      │        │ → certyfikuje kontrakty │
   └────────────────────┘        └────────────────────────┘

   NIEZALEŻNE (nie blokują łańcucha krytycznego):
   • TBD-03 armata-waliduj  [NISKI]  — wybór wariantu walidacji bramki 7
   • TBD-05 kontrakty-dual  [NISKI]  — domknięcie dekompozycji 1:1:1
```

**Czytanie mapy.** Łańcuch krytyczny biegnie: TBD-04 → (TBD-01 + TBD-02) →
TBD-06 → {TBD-07, TBD-08}. Granularność (04) musi być znana, by JSON Schema (06)
miał poprawny typ pola korelacji; streszczenia (01) muszą mieć kształt, by index
miał schemat. Bez 06 nie da się sformalizować I/O narzędzi (07) ani oczekiwanych
wyjść vault w testach (08). TBD-03 i TBD-05 są poboczne — można je zamknąć w
dowolnym momencie bez wpływu na go-live KANAŁ 2.

---

## 4. Cykl życia TBD

```
[OTWARTY] ──decyzja właściciela──► [ZATWIERDZONY] ──implementacja──► [WDROŻONY]
    │                                                                     │
    │  dopóki OTWARTY:                                                     │
    │   • element zwraca POMINIĘTA z adnotacją (nie PASS)                  │
    │   • danaco-log zapisuje powód: "TBD-NN otwarty"                      │
    │   • zależny kanał produkcyjny ZABLOKOWANY jeśli TBD KRYTYCZNY        │
    │                                                                      ▼
    └─────────────────────────────────────────────► test akceptacyjny PASS
                                                     → TBD znika z tej listy
```

Zamknięcie TBD = spełnienie sekcji **„Warunek zamknięcia TBD"** w danym pliku
(zwykle: decyzja + implementacja + test na żywych danych + akceptacja właściciela
roli). Dopiero wtedy element traci status `POMINIĘTA`-legalna i wchodzi w normalny
reżim bramek.

---

## 5. Powiązania

- Bramki i zasada `POMINIĘTA`: [`../learning/system-bramek-0-9.md`](../learning/system-bramek-0-9.md)
- Vault i schematy: [`../vault/_vault-master-schema.md`](../vault/_vault-master-schema.md)
- Kontrakty agentów: [`../contracts/_schema.md`](../contracts/_schema.md)
- Słownik: [`../meta/glossary.md`](../meta/glossary.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
