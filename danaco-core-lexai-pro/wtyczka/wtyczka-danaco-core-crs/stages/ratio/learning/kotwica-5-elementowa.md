---
name: kotwica-5-elementowa
description: >-
  Dokument edukacyjny modułu M4 (KEYSTONE) etapu ratio, wykładający budowę kompletnej kotwicy
  subsumpcyjnej złożonej z pięciu koniecznych elementów: normy, progu przesłanek, faktu, dowodu
  i skutku prawnego. Wyjaśnia zasadę siły najsłabszego ogniwa zasilającą formułę siły linii S w
  strategii, pokazuje pełny przykład kotwicy z art. 471 KC, definiuje warunki niekompletności
  blokującej bramkę 2, warianty A/B/C ścieżek subsumpcji oraz format zapisu w vault.ratio.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ④ — Kotwica 5-elementowa (norma / próg / fakt / dowód / skutek)

> **Dokument edukacyjny** · Etap: ratio — M4 (KEYSTONE). Uczy budować kompletne kotwice
> subsumpcyjne — atom każdej linii argumentacyjnej.

---

## 1. Pięć elementów — każdy konieczny

Kotwica to **minimum logiczne** pełnego rozumowania prawniczego. Brak jednego elementu
tworzy lukę, którą strona przeciwna lub sąd wypełnią na swoją niekorzyść.

```
   ┌─────────┬────────────────────────────────────────────────────────┐
   │ NORMA   │ przepis z pełnym oznaczeniem i brzmieniem               │
   │         │ + R1: brzmienie z chwili zdarzenia (tempus regit actum) │
   │ PRÓG    │ rozłożenie normy na PRZESŁANKI (warunki konieczne)      │
   │ FAKT    │ który ustalony fakt wypełnia daną przesłankę (pinpoint W2)│
   │ DOWÓD   │ czym fakt udowodniony (pinpoint: dok:str:pkt)           │
   │ SKUTEK  │ jaki skutek prawny wynika ze spełnienia przesłanek      │
   └─────────┴────────────────────────────────────────────────────────┘
```

**Dlaczego PRÓG i DOWÓD są osobnymi ogniwami (najczęściej pomijane):**
- **PRÓG** — bez rozpisania przesłanek subsumpcja jest życzeniowa. Sąd sprawdza *każdą*
  przesłankę hipotezy; jeśli nie pokażemy spełnienia każdej — argument upada.
- **DOWÓD** — bez wskazania środka dowodowego teza jest gołosłowna. Art. 6 KC: ciężar
  dowodu obciąża tego, kto z faktu wywodzi skutki prawne.

---

## 2. Siła kotwicy = najsłabsze ogniwo (model min)

Kotwica jest tak mocna, jak jej najsłabsze ogniwo. Mocna norma + mocny skutek, ale brak
dowodu faktu = kotwica **słaba**. To nie ocena pesymistyczna — to realizm procesowy:
przeciwnik uderzy właśnie w najsłabsze ogniwo.

`ogniwo_najslabsze` jest danymi wejściowymi do **formuły siły linii** w strategii:
`S = 0.4·min(ogniwa) + 0.6·EV` (P8). Dlatego M4 *musi* oznaczyć najsłabsze ogniwo per kotwicę.

---

## 3. Przykład kompletnej kotwicy (art. 471 KC)

```
NORMA:    art. 471 KC „Dłużnik obowiązany jest do naprawienia szkody wynikłej
          z niewykonania lub nienależytego wykonania zobowiązania…"
          (data wejścia 1.01.1965; zdarzenie 2024 → R1 OK)
PRÓG:     (a) istnienie zobowiązania
          (b) niewykonanie / nienależyte wykonanie
          (c) szkoda
          (d) związek przyczynowy adekwatny (art. 361 § 1 KC)
FAKT:     (a) umowa dostawy z 15.01.2024 (D-1)
          (b) brak dostawy do umownego terminu 20.02.2024 (D-5)
          (c) utrata kontraktu z klientem X = 47 800 zł (D-9)
          (d) chronologia: brak dostawy (D-5) → utrata kontraktu (D-9)
DOWÓD:    D-1:str.3:pkt.4 (termin dostawy); D-5:str.1 (brak WZ);
          D-9:str.2 (nota obciążeniowa od klienta X)
SKUTEK:   zasądzenie odszkodowania 47 800 zł + odsetki ustawowe za opóźnienie
          od 21.02.2024 (art. 481 KC)
```

Najsłabsze ogniwo w przykładzie: **(d) związek przyczynowy** — jeśli klient X mógł
zerwać kontrakt z innego powodu, ogniwo DOWÓD/(d) jest podatne. To wyznacza siłę kotwicy.

---

## 4. Kotwica niekompletna = bramka 2 FAIL

```
   brak FAKTU lub DOWODU → FAKT_NIEUDOWODNIONY → bramka 2 BLOKADA
   Wymóg P2: ≥ 3 KOMPLETNE kotwice per teza wiodąca
             ≥ 1 pinpoint dowodowy z W2 per kotwica
```

Niekompletność ≠ słabość. Kotwica słaba (mocna norma, słaby dowód) *wchodzi* do analizy
(z niską siłą). Kotwica niekompletna (brak ogniwa) jest **blokowana** — nie wolno jej
zapisać jako kandydatkę linii.

---

## 5. Warianty A/B/C — ten sam fakt, różne ścieżki

| Wariant | Charakter | Ryzyko | Pułap |
|---|---|---|---|
| A — ostrożny | najsilniejsze przesłanki, najwęższy zakres | niskie | niższy |
| B — zrównoważony | kompromis pewność / ambicja roszczenia | średnie | średni |
| C — ofensywny | korzystniejsza interpretacja, szerszy zakres | wyższe | wyższy |

Warianty to **świadoma decyzja strategiczna**, nie ozdoba. Dają prowadzącemu (DanacoTrigger
w strategii) wybór ścieżki przed syntezą.

---

## 6. Kontrprzykłady

- **Kotwica bez PROGU:** „art. 471 KC + nie dostarczył + niech płaci" — sąd zapyta, którą
  przesłankę fakt wypełnia i czy wszystkie. Argument rozsypie się.
- **Kotwica bez DOWODU:** „szkoda wyniosła 47 800 zł" bez pinpointu noty — gołosłowne,
  art. 6 KC.
- **Kotwica na uchylonej normie:** R1 odrzuca ją zanim wejdzie do linii wiodącej.

---

## 7. Format vault

`vault.ratio.subsumpcja[].kotwice_5el[]`: `{id, norma, sentinel_temporalny, prog[], fakt[],
dowod[], skutek, ogniwo_najslabsze, sila_ogniw, status: KOMPLETNA|NIEKOMPLETNA|SPORNA}`.
DanacoRatio zapisuje; DanacoStrategia czyta przy wyborze linii (formuła S).

---

## Powiązania

- Moduł: [`../modules/danaco-mod-subsumpcja.md`](../modules/danaco-mod-subsumpcja.md)
- Learning: [`metryki-temporalne.md`](metryki-temporalne.md) · [`prowenancja-cytatu.md`](prowenancja-cytatu.md) · [`ratio-overview.md`](ratio-overview.md)
- Schemat: [`../vault-schema.md`](../vault-schema.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
