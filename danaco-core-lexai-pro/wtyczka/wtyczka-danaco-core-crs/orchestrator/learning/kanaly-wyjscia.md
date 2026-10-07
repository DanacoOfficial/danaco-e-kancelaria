---
name: kanaly-wyjscia
description: >-
  Materiał uczący warstwy learning: wyjaśnia logikę dwukanałowego eksportu —
  KANAŁ 1 (PDF brandowany, czysty albo nieobecny) i KANAŁ 2 (vault/index/log
  dla Hub, źródło ustrukturyzowane). Omawia bezwzględność czystości brandowej
  PDF, regułę przesiania sekcji przed eksportem (PRZYJĘTA/FLAGOWANA/ODRZUCONA,
  TOR 1 bramkowy i TOR 2 osądu orchestratora), test integralności hash przed
  wysyłką oraz zasadę: jeden eksport = jeden wpis w danaco-log. Zawiera
  wzorce, kontrprzykłady i złote zasady.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Metodyka Kanałów Wyjścia (learning)

## 1. Po co ten dokument

`../kanaly-wyjscia.md` (warstwa operacyjna) podaje strukturę dwóch kanałów. Ten plik uczy
*dlaczego* eksport jest dwukanałowy, *dlaczego* czystość brandowa PDF jest nienaruszalna i
*jak myśleć* o przesianiu treści przed publikacją — jak prawnik, który decyduje, co
wejdzie do pisma składanego w sądzie.

---

## 2. Dwa odbiorcy, dwie formy

```
                    EKSPORT ORCHESTRATORA
                            │
            ┌───────────────┴────────────────┐
            ▼                                 ▼
    KANAŁ 1 — OPERATOR                KANAŁ 2 — HUB (danaco-most)
    (człowiek prowadzący)             (system zarządzania sprawą)
            │                                 │
    komplet PDF brandowany            vault + index + log (JSON)
    „teczka do sądu"                  „repertorium + akta wewnętrzne"
    czysty albo nieobecny             ustrukturyzowane źródło READ
```

**Metafora kancelaryjna:**
- KANAŁ 1 = teczka, którą prawnik zabiera na rozprawę — gotowe pisma, czyste, bez wewnętrznych notatek.
- KANAŁ 2 = repertorium i akta wewnętrzne kancelarii — pełna historia czynności, wersje, dziennik decyzji, do wglądu zarządu, ale niepokazywane stronie.

Każdy odbiorca dostaje **formę dla siebie właściwą**. Mieszanie ich (np. Hub parsujący PDF)
byłoby jak czytanie repertorium z fotokopii pisma sądowego — kruche i błędne.

---

## 3. Dlaczego czystość brandowa jest bezwzględna

```
PDF: czysty ALBO nieobecny — NIGDY z błędami / logami / adnotacjami technicznymi.
Błędy żyją WYŁĄCZNIE w danaco-log.
```

**Rozumowanie prawnicze:** PDF to artefakt, który może trafić **do sądu i do rąk
przeciwnika**. Adnotacja techniczna („3×FAIL", „takeover", „error: hash") na takim
dokumencie:
- podważałaby powagę pisma,
- mogłaby zdradzić przeciwnikowi słabość linii (np. „linia niezweryfikowana"),
- mieszałaby warstwę zarządczą z procesową.

Dlatego informacja o trybie (autor, zapalnik, ryzyko) żyje w **metryczce/stopce/metadanych
i logu** — widoczna dla operatora przez Hub, niewidoczna w treści merytorycznej. A jeśli
pismo nie może być czyste (error nieusuwalny) — **nie powstaje** (STAN 3), bo wadliwy
artefakt na papierze brandowym jest gorszy niż jego brak.

---

## 4. Przesianie — co wchodzi do pisma (R8)

Orchestrator **nie wkleja ślepo całego vault** do artefaktu. Stosuje regułę przesiania:

```
Sekcja PRZYJĘTA   → wchodzi do artefaktu normalnie
Sekcja FLAGOWANA  → wchodzi z oznaczeniem "[DO WERYFIKACJI]"
Sekcja ODRZUCONA  → NIE wchodzi (nieobecna w artefakcie)
```

Przesianie jest **dwutorowe**:
- **TOR 1 (automatyczny)** — wg bramek: PASS → PRZYJĘTA; POMINIĘTA → FLAGOWANA; KRYTYCZNA FAIL → ODRZUCONA (po takeover).
- **TOR 2 (ocena orchestratora)** — sekcja może być ODRZUCONA nawet przy PASS bramek, jeśli orchestrator widzi sprzeczność z innymi sekcjami lub ryzyko prawne niewidoczne dla bramek.

**Metodyka:** to odpowiednik decyzji prawnika „czego NIE wpiszę do pisma" — argument
formalnie poprawny (PASS bramek), ale sprzeczny z resztą linii lub ryzykowny, zostaje
odrzucony świadomie. Każda taka decyzja trafia do dziennika `przesianie[]` (audytowalność
na apelację — art. 368 § 1 pkt 2–3 KPC).

```
              agent-vault (surowe wyniki)
                       │
        ┌──────────────┴───────────────┐
        ▼ TOR 1 (bramki)               ▼ TOR 2 (osąd orchestratora)
   PASS→PRZYJĘTA                  sprzeczność/ryzyko → ODRZUCONA
   POMINIĘTA→FLAGOWANA            (nawet przy PASS bramek)
   FAIL kryt.→ODRZUCONA
        │                              │
        └──────────────┬───────────────┘
                       ▼
          artefakt (tylko PRZYJĘTE + FLAGOWANE z dopiskiem)
                       │
                       ▼
          danaco-log.przesianie[] (każda decyzja, append-only)
```

---

## 5. Test integralności przed wysyłką

```
treść WCHODZĄCA do generatora == treść WYCHODZĄCA?  (hash)
   PASS → wpis log + wyślij KANAŁ 1
   FAIL → error do danaco-log + artefakt NIEOBECNY (STAN 3)
```

**Po co:** generator (brandowane szablony) mógłby zniekształcić treść (uciąć sekcję, zepsuć
formatowanie). Hash porównuje wejście z wyjściem — jeśli się różnią, coś poszło nie tak, a
wysłanie zniekształconego PDF łamałoby czystość brandową. Lepiej artefakt nieobecny + jawny
błąd w logu.

---

## 6. Jeden eksport, jeden wpis

```
1 eksport orchestratora = dokładnie 1 wpis danaco-log
```

Wpis zbiera całość: zakres, artefakty, wywołanie (bazowe/delta), zapalnik, wynik, wykonawcę
per etap, hash integralności. Dyscyplina granularności czyni dziennik czytelnym jako **oś
czasu czynności** — nie strzępy, lecz zwarte zdarzenia eksportowe.

---

## 7. Wzorce i kontrprzykłady

**Wzorzec — przesianie TOR 2 (osąd ponad bramki):**
```
Sekcja "argumentacja poboczna" przeszła bramki (PASS), ale orchestrator widzi, że
jest sprzeczna z linią wiodącą (osłabiłaby ją na rozprawie). Decyzja: ODRZUCONA
(TOR 2), wpis w przesianie[] z przyczyną. Bramki nie wszystko widzą — osąd dopełnia.
```

**Kontrprzykład — Hub parsuje PDF:**
```
Pokusa: „Hub niech wyczyta status z gotowego PDF". Błąd — PDF jest dla człowieka;
parsowanie mnoży błędy i miesza warstwy. Hub ma KANAŁ 2 (vault/index/log) jako
ustrukturyzowane źródło. Zawsze sync, nigdy odczyt z papieru.
```

**Kontrprzykład — wadliwy PDF „z ostrzeżeniem":**
```
Pokusa: „wyślijmy pismo z dopiskiem 'uwaga: niezweryfikowane'". Zakaz — to łamie
czystość brandową i może zdradzić słabość przeciwnikowi. Albo czysty PDF, albo
STAN 3 (brak PDF) + jawny błąd w logu.
```

---

## 8. Złote zasady kanałów

```
1. Dwa kanały, dwie formy: PDF dla człowieka, vault/index/log dla Hub.
2. PDF czysty ALBO nieobecny — błędy wyłącznie w logu.
3. Hub czyta KANAŁ 2 bezpośrednio — nigdy nie parsuje PDF.
4. Przesianie przed eksportem: PRZYJĘTA / FLAGOWANA / ODRZUCONA (TOR 1 + TOR 2).
5. Test integralności (hash) jest warunkiem wysłania PDF.
6. 1 eksport = 1 wpis log; vault wersjonowany per eksport (timestamp).
```

---

## 9. Powiązania

- `../kanaly-wyjscia.md` — struktura operacyjna kanałów.
- `../exit-states.md` — mapa stan→kanał.
- `../gate-system.md` — bramki jako TOR 1 przesiania.
- `../tools/danaco-tool-orchestrator-log.md` — wpis eksportu + sekcja przesianie[].
- `orchestrator-overview.md` — kontekst całości.
- `../../contracts/danaco-contract-orchestrator.md` — SEKCJA 5 (artefakty, przesianie, czystość, test integralności), SEKCJA 6 (log/przesianie[]).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
