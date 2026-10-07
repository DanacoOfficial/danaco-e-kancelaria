---
name: kanaly-wyjscia
description: >-
  Specyfikacja dwóch równoległych kanałów eksportu orchestratora Danaco Core CRS. KANAŁ 1 dostarcza operatorowi komplet PDF na papierze brandowym — czysty albo nieobecny, z adnotacją autora i trybu w metryczce, nigdy w treści pisma. KANAŁ 2 przekazuje Hubowi pliki prawdy vault/index/log do odczytu, bez parsowania PDF. Opisuje test integralności (hash) przed wysyłką, wpis danaco-log, algorytm eksportu krok po kroku, relację kanałów do stanów wyjścia oraz siedem reguł brzegowych KW-1–KW-7.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kanały Wyjścia: KANAŁ 1 (PDF) / KANAŁ 2 (vault)

> Zasada: dwa kanały RÓWNOLEGŁE · czystość brandowa PDF · 1 eksport = 1 wpis log.

---

## 1. Cel i rola

Każdy eksport orchestratora płynie **dwoma równoległymi kanałami** o różnych odbiorcach
i różnej naturze:

- **KANAŁ 1** — dla **operatora** (człowieka prowadzącego sprawę): komplet PDF na papierze brandowym Danaco. To produkt „do ręki", do podpisu i złożenia.
- **KANAŁ 2** — dla **Hub** (`danaco-most`): pliki prawdy (vault/index/log). To źródło danych, z którego Hub renderuje pulpit, status, historię — bez pośrednictwa PDF.

Rozdzielenie kanałów odzwierciedla dwie role tej samej operacji: **artefakt prawny**
(PDF dla sądu/klienta) i **stan systemu** (struktura danych dla zarządzania sprawą).

### Dlaczego dwa kanały, a nie jeden

Gdyby Hub czytał PDF, musiałby parsować dokument przeznaczony dla człowieka — kruche,
zawodne i mieszające warstwy. KANAŁ 2 daje Hubowi **ustrukturyzowane źródło** (JSON
vault/index/log), a KANAŁ 1 daje operatorowi **czysty artefakt**. Każdy odbiorca dostaje
formę dla siebie właściwą, bez kompromisów.

---

## 2. KANAŁ 1 — dla operatora (PDF)

```
ZAWARTOŚĆ:   komplet PDF na papierze brandowym Danaco
ADNOTACJA:   wykonał: danaco-agent-[etap]  |  danaco_orchestrator   (per stan wyjścia)
ADNOTACJA (delta):  wywołanie: delta  /  zapalnik: [opis]
NARZĘDZIE:   danaco-tool-hub-outbox
CZYSTOŚĆ:    PDF czysty ALBO nieobecny — NIGDY z błędami technicznymi
```

**Czystość brandowa (bezwzględna):** PDF nie nosi logów, błędów ani adnotacji
technicznych. Informacja o autorze (`wykonał:`) i trybie (delta/zapalnik) żyje w
**metryczce/stopce dokumentu lub warstwie metadanych**, nie w treści merytorycznej pisma.
Jeśli pismo nie może być czyste (error) — **nie powstaje** (STAN 3), a operator dowiaduje
się o problemie z Hub/logu, nie z wadliwego PDF.

Artefakty KANAŁU 1 (katalog 6 typów — szczegóły w kontrakcie SEKCJA 5):
TYPE 1 Karta sprawy · TYPE 2 Mapa sprawy · TYPE 3 Analiza prawna (keystone) ·
TYPE 4 Memorandum · TYPE 5 Draft pisma · TYPE 6 Pismo procesowe.

---

## 3. KANAŁ 2 — dla Hub (vault/index/log)

```
ZAWARTOŚĆ:   danaco-vault + danaco-index + danaco-log
ODBIORCA:    danaco-most (Hub czyta źródło BEZPOŚREDNIO)
NARZĘDZIA:   danaco-tool-hub-sync + danaco-tool-hub-outbox
DOSTĘP:      Hub = READ (nie modyfikuje plików prawdy)
```

KANAŁ 2 przekazuje **nową wersję plików prawdy** po eksporcie:
- `danaco-vault` — nowa wersja (klucz: timestamp), poprzednie archiwizowane na VPS.
- `danaco-index` — aktualizacja TYLKO przy nowych dokumentach (orchestrator sygnalizuje zmianę do `danaco-rejestr`; zapis do index = wyłączna kompetencja `danaco-rejestr`).
- `danaco-log` — append wpisu eksportu (nieusuwalny).

Hub renderuje z tego pulpit sprawy, status etapów, historię — czytając źródło wprost.

---

## 4. Wpis `danaco-log` (1 wpis = 1 eksport orchestratora)

```
zakres operacji          : co objął eksport (etapy / artefakty)
liczba artefaktów        : ile PDF wygenerowano
wynik                    : PASS | FAIL | DOPUSZCZONE | ZABLOKOWANE
error_log                : (jeśli dotyczy)
timestamp                : moment eksportu (klucz wersji)
wywołanie                : bazowe | delta
zapalnik                 : [opis] (jeśli delta)
klasa_zapalnika          : A | B | C | D | E | otwarta (jeśli delta)
wykonawca per etap       : danaco-agent-[etap]  |  danaco_orchestrator
integralność artefaktów  : test hash PRZED wysyłką (treść wchodząca == wychodząca)
```

**Test integralności przed wysyłką:** orchestrator weryfikuje, że treść wchodząca do
generatora == wychodząca (hash). PASS → wpis log + wyślij KANAŁ 1. FAIL → error do
`danaco-log` + artefakt NIEOBECNY (czystość brandowa: nie wysyłaj uszkodzonego PDF).

---

## 5. Schemat eksportu dwukanałowego (ASCII)

```
              FINAŁ Gate = DOPUSZCZONE  (lub eksport częściowy / STAN 2)
                              │
                              ▼
                ┌─────────────────────────────┐
                │  TEST INTEGRALNOŚCI (hash)   │
                │  wchodzące == wychodzące?    │
                └──────────────┬──────────────┘
                  PASS         │        FAIL
                   │           │          │
        ┌──────────┴───────┐   │          ▼
        ▼                  ▼   │   error → danaco-log
   ┌─────────┐      ┌──────────┴──┐   artefakt NIEOBECNY
   │ KANAŁ 1 │      │  KANAŁ 2    │      (STAN 3)
   │ (PDF)   │      │ (vault/     │
   │ operator│      │  index/log) │
   │         │      │  Hub READ   │
   │ hub-    │      │ hub-sync +  │
   │ outbox  │      │ hub-outbox  │
   └─────────┘      └─────────────┘
        │                  │
        └────────┬─────────┘
                 ▼
        danaco-log: 1 wpis = 1 eksport
        (zakres / artefakty / wywołanie / zapalnik /
         wynik / wykonawca per etap / hash)
```

---

## 6. Relacja kanałów do stanów wyjścia

| Stan | KANAŁ 1 (PDF) | KANAŁ 2 (vault/index/log) |
|---|---|---|
| STAN 1 — normalny | ✓ czysty, `wykonał: agent` | ✓ nowa wersja |
| STAN 2 — awaryjny | ✓ czysty, `wykonał: orchestrator`, ognisko, prowenancja_fresh | ✓ nowa wersja |
| STAN 3 — error | ✗ nieobecny | ✓ paczka z error_log, adnotacja ZABLOKOWANE/STOP |

---

## 7. Algorytm eksportu krok-po-kroku

```
1. Warunek wejścia: Gate finał = DOPUSZCZONE (pełny pipeline) lub eksport częściowy
   (ŚCIEŻKA 3) lub STAN 2 (takeover).
2. Reguła przesiania: zbuduj artefakty WYŁĄCZNIE z sekcji vault = PRZYJĘTA
   (FLAGOWANA → "[DO WERYFIKACJI]" w artefakcie; ODRZUCONA → nieobecna).
3. Generacja PDF: per macierz etap×artefakt (kontrakt SEKCJA 5).
4. Test integralności: hash treści wchodzącej vs. wychodzącej z generatora.
     FAIL → error do danaco-log → artefakt NIEOBECNY → STAN 3.
5. KANAŁ 1: danaco-tool-hub-outbox → PDF do operatora (czysty, brandowany).
6. KANAŁ 2: danaco-tool-hub-sync + hub-outbox → vault/index/log do Hub (READ).
7. danaco-tool-orchestrator-log: 1 wpis (zakres/artefakty/wywołanie/zapalnik/
   wynik/wykonawca/hash).
8. Wersjonowanie vault: nowa wersja (timestamp), poprzednia archiwizowana (VPS).
```

---

## 8. Reguły brzegowe

| # | Reguła |
|---|---|
| KW-1 | PDF czysty ALBO nieobecny — nigdy z błędami/logami (czystość brandowa). |
| KW-2 | Hub czyta KANAŁ 2 (vault/index/log), NIGDY nie parsuje PDF. |
| KW-3 | 1 eksport orchestratora = dokładnie 1 wpis danaco-log (nieusuwalny). |
| KW-4 | Test integralności (hash) jest warunkiem wysłania KANAŁU 1 — FAIL = artefakt nieobecny. |
| KW-5 | Artefakt budowany tylko z sekcji vault PRZYJĘTA; FLAGOWANA z oznaczeniem; ODRZUCONA pominięta. |
| KW-6 | Adnotacja autora/zapalnika w metryczce/stopce, nie w treści merytorycznej pisma. |
| KW-7 | Vault wersjonowany per eksport (timestamp); poprzednie wersje archiwizowane, nie kasowane. |

---

## 9. Treść learningowa — jak myśleć o kanałach

**Analogia kancelaryjna:** KANAŁ 1 to teczka z gotowymi pismami, którą prowadzący prawnik
zabiera do sądu — czysta, podpisana, bez wewnętrznych notatek. KANAŁ 2 to repertorium i
akta wewnętrzne kancelarii — pełna historia czynności, wersje, dziennik decyzji — do
których zarząd (Hub) ma wgląd, ale których nie pokazuje się stronie przeciwnej.

**Pułapka „Hub niech sobie wyczyta z PDF":** kruche i błędne. PDF jest dla człowieka —
parsowanie go przez Hub mnoży błędy i miesza warstwy. Hub ma własne, ustrukturyzowane
źródło (KANAŁ 2). Zawsze sync vault/index/log, nigdy „odczyt z papieru".

**Pułapka „wyślij PDF mimo ostrzeżenia integralności":** zakaz. Jeśli hash treści
wchodzącej ≠ wychodzącej, generator coś zniekształcił — wysłanie takiego PDF łamie czystość
brandową. Artefakt staje się NIEOBECNY, błąd ląduje w logu, operator dowiaduje się z Hub.

**Wzorzec (przesianie przed eksportem):** orchestrator nie wkleja ślepo całego vault do
artefaktu. Buduje tylko z sekcji PRZYJĘTYCH; sekcje FLAGOWANE pojawiają się z dopiskiem
„[DO WERYFIKACJI]"; ODRZUCONE znikają. To realizuje regułę przesiania (R8 —
PRZESIANIE-DWUTOROWE) i chroni przed wprowadzeniem do pisma treści wątpliwej.

---

## 10. Powiązania

- `SKILL.md` — kompetencja #8 (eksport).
- `exit-states.md` — mapa stan→kanał.
- `gate-system.md` — finał Gate jako warunek eksportu.
- `tools/danaco-tool-orchestrator-log.md` — wpis dziennika eksportu.
- `../contracts/danaco-contract-orchestrator.md` — SEKCJA 5 (kanały, czystość, test integralności).
- Narzędzia Hub: `danaco-tool-hub-outbox`, `danaco-tool-hub-sync` (warstwa most/Hub).
- `learning/kanaly-wyjscia.md` — rozszerzony materiał metodyczny.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
