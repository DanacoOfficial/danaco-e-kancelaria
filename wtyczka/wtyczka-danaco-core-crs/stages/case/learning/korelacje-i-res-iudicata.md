---
name: korelacje-i-res-iudicata
description: >-
  Wykład najtrudniejszego obszaru etapu case (moduł M4): odróżnienie blokad formalnych od oceny strategicznej powiązań sprawy. Opisuje test trójelementowy res iudicata (art. 366 KPC), litispendencję (art. 192 pkt 1 KPC), związanie oceną prawną po uchyleniu (art. 386 §6 KPC) oraz regułę P3 — ocenę powiązań cross-portfolio zamiast ich inwentaryzacji, wraz z wzorcami poprawnymi, kontrprzykładami i statusem TBD-02 dla portfolio-indeksu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ⑤ — Korelacje i res iudicata: blokady formalne i ocena portfolio

> Najtrudniejszy intelektualnie obszar etapu. Uczy agenta **odróżniać blokady formalne
> od oceny strategicznej** oraz — kluczowo — **oceniać powiązania (P3), a nie je
> spisywać.**

---

## 1. Dwie zupełnie różne rzeczy pod jednym dachem M4

```
   ┌───────────────────────────────┬───────────────────────────────────┐
   │ BLOKADY FORMALNE              │ OCENA STRATEGICZNA (cross-portfolio)│
   │ res iudicata · litispendencja │ wzorce w innych sprawach podmiotu   │
   │ test BINARNY (blokuje/nie)    │ osąd: wzmacnia / osłabia linię      │
   │ ZAWSZE obligatoryjne          │ WARUNKOWE (wymaga portfolio-indeksu)│
   │ ważniejsze niż merytoryka     │ sygnał systemowy do P1              │
   └───────────────────────────────┴───────────────────────────────────┘
```

---

## 2. Res iudicata (art. 366 KPC) — powaga rzeczy osądzonej

> Pismo najwyższej jakości w sprawie już prawomocnie osądzonej jest **bezużyteczne** —
> sąd je odrzuci. Dlatego ten test poprzedza jakąkolwiek analizę merytoryczną.

```
  TEST TRÓJELEMENTOWY (koniunkcja — wszystkie trzy muszą zachodzić):
     ① identyczne STRONY      (te same podmioty, ew. następcy prawni)
     ② identyczne ŻĄDANIE     (ten sam przedmiot procesu)
     ③ identyczna PODSTAWA    (ta sama podstawa faktyczna i prawna)

  WYNIK:
     wszystkie 3 ⇒ BLOKUJE           (odrzucenie pozwu)
     brak choć 1 ⇒ NIE_BLOKUJE
     graniczne   ⇒ MOŻLIWA PRÓBA OBEJŚCIA (np. inna podstawa faktyczna → nowe żądanie)
```

> **Wzorzec OBEJSCIA:** poprzednio oddalono powództwo o zapłatę z umowy A; nowe powództwo
> opiera się na bezpodstawnym wzbogaceniu (art. 405 KC) — **inna podstawa** → res iudicata
> może NIE blokować. To ocena, nie automat.

---

## 3. Litispendencja (art. 192 pkt 1 KPC) — zawisłość sprawy

```
  pytanie: czy toczy się JUŻ postępowanie o to samo (między tymi stronami)?
  skutek:  zarzut procesowy → odrzucenie pozwu (art. 199 §1 pkt 2 KPC)
  eksport: {litispendencja: {ocena: TAK|NIE, sygn_sprawy}}
```

Różnica: res iudicata = sprawa **zakończona** prawomocnie; litispendencja = sprawa **w toku**.

---

## 4. Art. 386 § 6 KPC — związanie oceną prawną

```
  Po uchyleniu i przekazaniu do ponownego rozpoznania: sąd I instancji oraz sąd II
  instancji są ZWIĄZANE oceną prawną i wskazaniami sądu II instancji.
  Znaczenie dla ratio: niektóre OGNIWA linii są już przesądzone — nie można ich
  ponownie argumentować wbrew związaniu. To kontekst kotwic (5-elementowych).
```

---

## 5. P3 — OCENA, nie inwentaryzacja (sedno modułu)

> **Reguła P3:** agent nie ma „wyliczyć powiązań", lecz **osądzić, co robią linii**.

```
  PYTANIE INWENTARZA (źle):   „Jakie sprawy są powiązane z tym podmiotem?"
  PYTANIE OCENY (P3, dobrze): „Które powiązania WZMACNIAJĄ moją linię, które OSŁABIAJĄ,
                               i z jakim konkretnym skutkiem procesowym?"
```

### Wzorzec poprawny

> „W sprawie II C 445/22 sąd ustalił, że pełnomocnictwo podmiotu X z 2019 r. było
> nieważne. W naszej sprawie X powołuje się na czynność z tego samego pełnomocnictwa.
> **To WZMACNIA linię** — X nie może twierdzić o ważności bez popadnięcia w sprzeczność
> z prawomocnym ustaleniem (sygnał systemowy → P1, cross-fact)."

### Kontrprzykład (czego NIE robić)

> ✗ „Podmiot X ma 12 spraw w toku: II C 445/22, I C 88/23, ..." (lista bez oceny).
> To inwentaryzacja — narusza P3. Z 12 spraw wskaż 2, które tworzą wzorzec użyteczny,
> i 1, która rodzi ryzyko (osłabia).

---

## 6. Cross-portfolio i sygnał systemowy (P1) — [⚠ TBD-02]

```
  IF portfolio-indeks NIEDOSTĘPNY:
     → cross-portfolio = POMINIĘTE (bramka 7 jawnie POMINIĘTA, NIE udaje PASS)
     → res iudicata + litispendencja NADAL badane (obligatoryjne)

  IF portfolio-indeks dostępny:
     → szukaj WZORCA SPRZECZNOŚCI w narracji przeciwnika powtarzalnego w innych sprawach
     → ten wzorzec zasila hipotezę obalającą wiarygodność (akta M4 → danaco-tool-korelacje, P1)
     → OCENA: wzmacniaja[] {sprawa, wniosek} · oslabiaja[] {sprawa, ryzyko}
```

> **Sygnał systemowy:** jeśli przeciwnik w trzech różnych sprawach składał sprzeczne
> oświadczenia co do tego samego faktu — to nie przypadek, to wzorzec niewiarygodności,
> który orchestrator/strategia mogą wykorzystać ofensywnie (armata, P1).

---

## 7. Mapa decyzji M4

```
              ┌─────────────────────────┐
              │  res iudicata? (366)     │
              └───────────┬─────────────┘
                  BLOKUJE │ NIE_BLOKUJE
              ┌───────────▼─────────────┐
              │  litispendencja? (192)  │
              └───────────┬─────────────┘
                     TAK  │ NIE
              ┌───────────▼─────────────┐
              │  art. 386 §6 wiąże?     │
              └───────────┬─────────────┘
                          │
              ┌───────────▼─────────────┐
              │ portfolio-indeks?       │
              │  TAK → OCENA strateg.   │
              │  NIE → POMINIĘTE (jawn.)│
              └───────────┬─────────────┘
                          ▼
                 eksport vault.case.powiazania
```

---

## 8. Pułapki

- Traktowanie res iudicata jako automatu (graniczne przypadki = OBEJSCIE, wymaga osądu).
- Mylenie res iudicata (zakończona) z litispendencją (w toku).
- Spis zamiast oceny (P3) — najczęstszy błąd metodyczny.
- Symulowanie PASS bramki 7 przy braku portfolio-indeksu (musi być jawna POMINIĘTA).
- Pominięcie art. 386 § 6 — ratio buduje kotwice wbrew związaniu.

---

## Powiązania

- Moduł: [`../modules/danaco-mod-korelacje.md`](../modules/danaco-mod-korelacje.md)
- Poprzednio: [`koszty-procesowe.md`](koszty-procesowe.md) · Wstęp: [`case-overview.md`](case-overview.md)
- Powiązanie P1: `../../strategia/modules/danaco-mod-armata.md` (sygnał systemowy)
- Komponent: `../../../components/case-group/danaco-korelacje/`
- TBD: [`../../../tbd/tbd-02-portfolio-indeks.md`](../../../tbd/tbd-02-portfolio-indeks.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
