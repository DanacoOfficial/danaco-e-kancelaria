---
name: danaco-mod-doreczenia
description: >-
  Moduł M6 etapu redakcja (danaco-mod-doreczenia), ostatni w sekwencji: dobór kanału doręczenia (e-Doręczenia dla podmiotów publicznych, Portal Informacyjny z UPO, EPU dla postępowania upominawczego, poczta tradycyjna) wg reżimu i typu adresata, wykonanie pięciopunktowej checklisty formalnej przed wysyłką oraz rejestracja terminu potwierdzenia odbioru z alertem po 14 dniach bez UPO. Zawiera worked example decyzji kanałowej od metadanych vault do wpisu w harmonogram procesowy. Bramka 1, krytyczna.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — Doręczenia i e-składanie (danaco-mod-doreczenia)

> Kontrakt: [`contracts/danaco-contract-redakcja.md`](../../../contracts/danaco-contract-redakcja.md) M6 · Learning: [`../learning/doreczenia-elektroniczne.md`](../learning/doreczenia-elektroniczne.md)

## Przynależność

Etap: `danaco-redakcja` | Sekwencja: **M6 z 6** | Bramka: **1** (termin doręczenia — KRYTYCZNA)

## Cel

Wybór **kanału doręczenia** per reżim i adresat, wykonanie **checklisty formalnej** przed wysyłką,
**rejestracja terminu** potwierdzenia odbioru w harmonogramie procesowym.

## Warunek aktywacji

**ZAWSZE** (ostatni moduł — pismo musi zostać doręczone).

## Metodyka — kanał determinuje skuteczność i bieg terminów

Doręczenie nie jest czynnością techniczną — jest **zdarzeniem procesowym**. Od daty doręczenia
biegną terminy (np. apelacja — 2 tygodnie od doręczenia uzasadnienia, art. 369 KPC). Zły kanał =
ryzyko bezskuteczności wniesienia. Dla podmiotów publicznych e-Doręczenia są **obowiązkowe** (ustawa
z 18.11.2020); pismo wniesione kanałem innym niż wymagany może być uznane za niewniesione. M6
dobiera kanał **zgodny z reżimem**, weryfikuje kompletność i **rejestruje termin** potwierdzenia.

## DOBÓR KANAŁU per reżim i typ adresata

```
e-Doręczenia (ustawa z 18.11.2020 o doręczeniach elektronicznych):
    obowiązkowe dla podmiotów publicznych (sądy, organy adm.)
    skrzynka adresata weryfikowana w rejestrze (PURDE/BAE)
Portal Informacyjny / Sąd Online (sądy powszechne):
    upload przez system e-filing; potwierdzenie: urzędowe poświadczenie odbioru (UPO)
EPU (Elektroniczne Postępowanie Upominawcze):
    wyłącznie elektroniczne postępowanie upominawcze (art. 505²⁸–505³⁷ KPC, Dział VIII)
Tradycyjne (poczta polecona za potwierdzeniem):
    gdy brak kanału elektronicznego lub adresat to osoba fizyczna bez skrzynki
```

## CHECKLIST PRZED WYSYŁKĄ (obligatoryjna)

```
[ ] Pismo kompletne (A–G lub A–D) — wszystkie sekcje obecne
[ ] Podpis (kwalifikowany podpis elektroniczny lub odręczny)
[ ] Opłata sądowa uiszczona (dowód wpłaty / e-płatność — per bramka 1)
[ ] Liczba egzemplarzy: oryginał + odpisy dla każdej strony + sąd (art. 128 KPC)
[ ] Załączniki wymienione w G i fizycznie dołączone
```

## REJESTRACJA DORĘCZENIA

```
→ danaco-tool-doreczenia-rejestr: data wysyłki + kanał + adresat + status
→ termin potwierdzenia odbioru + wpis do harmonogramu procesowego (terminy-rejestr)
→ alert operatora gdy brak UPO po 14 dniach (domniemanie doręczenia)
```

## WORKED EXAMPLE — od metadanych vault do decyzji kanałowej i wpisu terminu (przed/po)

M6 nie tworzy prozy pisma — przekształca **metadane** w **decyzję doręczeniową i zdarzenie procesowe**.
Worked example pokazuje rozumowanie: dane → wybór kanału → checklist → rejestracja terminu. Dane
przykładowe.

### PRZED — metadane z vault (telegram)

```jsonc
vault.redakcja.pismo = { typ: "A-G", artefakt_pdf: { sciezka: "...", papier_brandowy: true } }
vault.case.reżim     = { gałąź: "cywilne", właściwość: "SR Cieszyn I C" }
vault.case.strony    = { adresat: "Sąd Rejonowy w Cieszynie", pozwany: "Jan Kowalski (os. fiz.)" }
vault.case.terminy   = { deadline_zlozenia: "2025-08-14" }
```

### PO — decyzja kanałowa + checklist + wpis do harmonogramu (rozumowanie wyłożone)

> **Wybór kanału.** Adresatem pisma jest Sąd Rejonowy w Cieszynie — podmiot publiczny prowadzący
> doręczenia przez **Portal Informacyjny / system e-filing** sądów powszechnych. Kanał tradycyjny
> byłby dopuszczalny wyłącznie wobec adresata bez skrzynki elektronicznej; nie ma on tu zastosowania
> dla samego wniesienia do sądu. **Decyzja: złożenie przez Portal Informacyjny**, z urzędowym
> poświadczeniem odbioru (UPO) jako dowodem daty wniesienia. Odpis dla pozwanego (osoby fizycznej)
> doręcza sąd; powód dołącza wymaganą liczbę odpisów (art. 128 KPC).
>
> **Checklist przed wysyłką (rozstrzygnięty):**
> - pismo kompletne (A–G) — TAK; - podpis kwalifikowany — TAK; - opłata 4 000 zł uiszczona (e-płatność)
>   — TAK (bramka 1); - odpisy: oryginał + 1 odpis dla pozwanego + egz. dla sądu (art. 128 KPC) — TAK;
> - załączniki z sekcji G dołączone — TAK.
>
> **Rejestracja zdarzenia procesowego.** Data wniesienia przez Portal = data UPO; wpis do
> harmonogramu: termin oczekiwania na zarządzenie/sygnaturę, alert operatora przy braku reakcji sądu.
> Deadline złożenia (14.08.2025) zachowany — bramka 1 PASS.

**Co zaszło:** wybór kanału nie jest mechaniczny — to **rozstrzygnięcie procesowe** (zły kanał = ryzyko
bezskuteczności wniesienia), wyłożone z uzasadnieniem (reżim → podmiot publiczny → Portal). Doręczenie
zostało potraktowane jako **zdarzenie**, od którego biegną terminy, a nie jako czynność techniczna.

## Skille (bieg bazowy)

```
1. USTAL kanał per reżim (vault.case.reżim_procesowy + typ adresata)
2. danaco-tool-doreczenia-pakiet(READ) → przygotuj pakiet e-doręczeń (per kanał)
3. WYKONAJ checklist przed wysyłką (5 pozycji — wszystkie TAK)
4. danaco-tool-doreczenia-rejestr(WRITE) → data + kanał + adresat + status
5. danaco-tool-terminy-rejestr(WRITE)    → termin potwierdzenia → harmonogram + alert 14 dni
6. danaco-tool-gate-audyt(bramka 1)      → termin doręczenia w biegu (nieprzekroczony)
```

## Skille (delta) — weryfikacja per moduł

```
delta-M6: doręczenie nowego pisma delta per właściwy kanał. Jeśli UTRZYMAJ (brak pisma) — M6 pomijany.
  Termin potwierdzenia rejestrowany jak w biegu bazowym.
```

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-doreczenia-pakiet` | READ | pakiet e-doręczeń per kanał |
| `danaco-tool-doreczenia-rejestr` | WRITE | rejestracja: data, kanał, adresat, status |
| `danaco-tool-terminy-rejestr` | WRITE | termin potwierdzenia + alert 14 dni |
| `danaco-tool-gate-audyt` | bramka 1 | termin doręczenia nieprzekroczony |

## Dane wejściowe modułu

`vault.redakcja.pismo` (gotowy artefakt) · `vault.case.reżim_procesowy` (kanał) ·
`vault.case.strony` (adresat) · `vault.case.terminy` (deadline).

## Dane wyjściowe modułu

```
vault.redakcja.doreczenia = {
  kanal: "e-Doręczenia | Portal | EPU | tradycyjne",
  data_wysylki: "ISO-8601",
  adresat: "...",
  termin_potwierdzenia: "ISO-8601",
  zarejestrowane: true,
  alert_brak_upo_14dni: true
}
```

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| **1** | Termin doręczenia nieprzekroczony + kanał zgodny z reżimem | n/d (ZAWSZE aktywna) |

## Uwagi implementacyjne

- **Zły kanał = ryzyko bezskuteczności** — e-Doręczenia obowiązkowe dla podmiotów publicznych.
- Domniemanie doręczenia po 14 dniach bez UPO — alert operatora obligatoryjny.
- Art. 128 KPC: liczba odpisów = każda strona + sąd; brak odpisów = wezwanie do uzupełnienia braku.
- M6 jest PO finale DanacoGate 0–9 dla samego pisma, ale bramka 1 (termin doręczenia) jest też
  częścią finału — zgodność musi być zachowana w obu miejscach.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
