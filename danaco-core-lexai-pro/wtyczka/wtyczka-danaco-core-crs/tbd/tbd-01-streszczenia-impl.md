---
name: tbd-01-streszczenia-impl
description: >-
  Kontrakt decyzyjny priorytetu wysokiego dla narzędzia danaco-streszczenia, generującego procesowy ekstrakt na dokument akt (temat, treść kluczowa, klasyfikacja, strony/role, cytaty z pinpointem, termin, hash), zapisywany w danaco-index, nie w agent-vault. Opisuje brak kotwicy dla delty akt w kroku 0, wymóg wierności cytatów wobec bramki 3, zakres wejścia/wyjścia, przykłady poprawnego i błędnego streszczenia oraz warunki zamknięcia: żywy test delty akt i zgodność z JSON Schema indeksu z TBD-06.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# TBD-01 — `danaco-streszczenia`: implementacja narzędzia per-dokument

> **Priorytet: WYSOKI.** Element warstwy `akta`, moduł M2. Zdefiniować i wdrożyć
> przed produkcyjnym uruchomieniem etapu `akta`, ponieważ delegatura **delta**
> tego etapu w KROKU 0 sprawdza, czy nowy fakt jest już ujęty w streszczeniach —
> bez tej warstwy delta akta nie ma punktu odniesienia i degraduje do pełnego
> re-runu (kosztowny, niezgodny z zasadą minimalnej delty).

---

## Problem

Moduł `akta` M2 (`danaco-streszczenia`) wymaga narzędzia generującego
**streszczenie per pojedynczy dokument** wniesiony do akt sprawy i zapisującego je
w `danaco-index` (katalog akt, własność `danaco-rejestr`) — **nie** w
`danaco-agent-vault`. Streszczenie jest warstwą indeksacyjną: tania, szybka,
stała mapa „co jest w aktach", do której orchestrator i delegatura delta sięgają,
zanim uruchomią ciężką analizę.

Bez tej warstwy pojawiają się trzy konkretne patologie:

1. **Delta bez kotwicy** — przy zdarzeniu DELTA (np. nowe pismo przeciwnika) agent
   akta nie ma jak stwierdzić, czy fakt jest nowy, czy był już w aktach; musi
   przeczytać wszystko od nowa (regresja do biegu bazowego).
2. **Korelacje bez paliwa** — `danaco-tool-korelacje` (case M4, P1 silnik obalania
   wiarygodności cross-fact) potrzebuje streszczeń jako wejścia porównawczego.
3. **Hub bez podglądu akt** — pulpit nie ma czego pokazać operatorowi jako „spis
   treści sprawy".

---

## Metodyka prawnicza — czym jest streszczenie procesowe

Streszczenie dokumentu w aktach to **nie** abstrakt redakcyjny. To prawniczy
ekstrakt zorientowany na **przydatność dowodową i procesową**. Prawnik czytający
akta nie pyta „o czym jest to pismo", tylko: *co ten dokument wnosi do sprawy,
czego dowodzi, kto go złożył, w jakim trybie i czy rodzi termin*. Stąd pola:

| Pole | Co zawiera | Podstawa metodyczna |
|---|---|---|
| `temat` | jednozdaniowy przedmiot dokumentu | nawigacja |
| `treść_kluczowa` | 3–7 tez/faktów, które dokument wnosi | art. 227 KPC — fakty istotne dla rozstrzygnięcia |
| `klasyfikacja` | typ procesowy (pozew/odpowiedź/dowód/zał./orzeczenie/pismo) | reżim procesowy KPC/KPK/KPA |
| `strony_role` | kto wniósł / kogo dotyczy | legitymacja, ciężar dowodu (art. 6 KC) |
| `cytaty[]` | fragmenty 1:1 z pinpointem (str./pkt) | prowenancja (bramka 3), R3 PINPOINT |
| `termin?` | czy dokument rodzi/biegnie termin | semantyka terminów (akta) |
| `hash` | skrót dokumentu źródłowego | nieusuwalność, audyt |

> **Pułapka:** streszczenie NIE wolno generować jako parafrazy „własnymi słowami"
> w warstwie cytatów. Pole `treść_kluczowa` może być syntezą, ale każdy `cytat[]`
> musi być **wierny 1:1** i opatrzony pinpointem — inaczej późniejszy most
> argumentacyjny zbuduje się na zafałszowanym źródle i polegnie na bramce 3.

### Przykład (poprawny)

```
dokument: "Pismo procesowe pozwanego z 12.03.2025"
  temat: "Odpowiedź na pozew — zarzut przedawnienia roszczenia głównego"
  klasyfikacja: ODPOWIEDŹ_NA_POZEW
  treść_kluczowa:
    - podnosi zarzut przedawnienia (art. 118 KC, 6 lat)
    - kwestionuje wymagalność od 01.01.2018
    - nie kwestionuje samej zasady długu
  strony_role: { wniósł: pozwany, dotyczy: roszczenie główne }
  cytaty:
    - { tekst: "Roszczenie uległo przedawnieniu z upływem dnia 31.12.2024",
        pinpoint: "s. 3, akapit 2" }
  termin: { rodzaj: brak_nowego, uwaga: "replika powoda — 14 dni od doręczenia" }
  hash: "sha256:…"
```

### Kontrprzykład (błędny — odrzucany)

```
treść_kluczowa: "Pozwany się broni i twierdzi, że dług jest stary."   ← za ogólne
cytaty: [ "mniej więcej napisał, że roszczenie przedawnione" ]        ← nie 1:1, brak pinpointu
klasyfikacja: PISMO                                                   ← za szeroka, bezużyteczna
```

---

## Wymagania

- Streszczenie per dokument: `temat` / `treść_kluczowa[]` / `klasyfikacja` /
  `strony_role` / `cytaty[]` (z pinpointem) / `termin?` / `hash`.
- Zapis do `danaco-index` (NIE do `danaco-agent-vault`).
- Konsumowane przez delegaturę **delta akta** (KROK 0 — test: czy fakt już w
  streszczeniach → UTRZYMAJ / UZUPEŁNIJ).
- Konsumowane przez `danaco-tool-korelacje` (case M4) jako wejście porównawcze.
- Format **parsowalny przez Hub** (zgodny z przyszłym JSON Schema z TBD-06).
- Wierność cytatu egzekwowana przez `danaco-tool-lex-wiernosc` / regułę R3.

---

## Scope

```
WEJŚCIE:  pojedynczy dokument akt (PDF/DOCX/skan po OCR)
PROCES:   ekstrakcja → klasyfikacja → wybór tez → wybór cytatów z pinpointem → hash
WYJŚCIE:  rekord streszczenia → danaco-index[sprawa].dokumenty[]
ZAKRES:   1 wywołanie = 1 dokument (idempotentne po hash)
POZA ZAKRESEM: analiza prawna dokumentu (to ratio), ocena wiarygodności (to korelacje)
```

---

## Format docelowy

- Rekord JSON zgodny ze schematem `danaco-index` (po formalizacji w TBD-06).
- Pole `cytaty[]` w formacie wspólnym z prowenancją (bramka 3).
- Stabilny `id` = funkcja `hash` dokumentu (idempotentność).

---

## Lista kontrolna implementacji

- [ ] Klasyfikator typu dokumentu pokrywa reżimy KPC/KPK/KPA.
- [ ] Każdy `cytat[]` ma pinpoint i przechodzi `lex-wiernosc`.
- [ ] Zapis trafia do `danaco-index`, nie do agent-vault.
- [ ] Idempotentność po `hash` (re-run nie duplikuje).
- [ ] Delta akta KROK 0 czyta streszczenia i poprawnie zwraca UTRZYMAJ/UZUPEŁNIJ.
- [ ] Pole zgodne z draftem JSON Schema indeksu (TBD-06).

---

## Pułapki

- **Streszczenie ≠ analiza.** Jeśli narzędzie zacznie wyciągać wnioski prawne,
  dubluje ratio i wprowadza dryf. Trzymać się ekstrakcji.
- **Parafraza w cytacie** = naruszenie bramki 3.
- **Zapis do agent-vault** zamiast index = streszczenie ginie przy następnym
  nadpisaniu vault i delta traci kotwicę.

---

## Warunek zamknięcia TBD

> Narzędzie zaimplementowane **i** moduł akta M2 przetestowany na **żywych
> aktach** (delta KROK 0 poprawnie rozpoznaje fakt znany vs. nowy), pole zgodne z
> JSON Schema indeksu (TBD-06), wierność cytatów potwierdzona. Akceptacja:
> właściciel etapu akta + właściciel integracji Hub.

---

## Powiązania

- Etap: [`../stages/akta/`](../stages/akta/)
- Korelacje: [`tbd-02-portfolio-indeks.md`](tbd-02-portfolio-indeks.md), [`tbd-04-korelacje-granularnosc.md`](tbd-04-korelacje-granularnosc.md)
- Schemat indeksu: [`../vault/danaco-index-schema.md`](../vault/danaco-index-schema.md), [`tbd-06-vault-json-schema.md`](tbd-06-vault-json-schema.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
