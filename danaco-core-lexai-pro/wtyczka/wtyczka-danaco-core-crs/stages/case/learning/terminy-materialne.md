---
name: terminy-materialne
description: >-
  Dokument edukacyjny (learning) etapu case, uczący agenta liczenia terminów
  materialnych jako mapy granic mogących unicestwić roszczenie. Omawia
  przedawnienie cywilne z art. 118 KC (zasada 6 lat, wyjątki 3-letnie), regułę
  końca biegu na ostatni dzień roku dla terminów od 2 lat po noweli z 2018 r.,
  inne reżimy (administracyjny, podatkowy, pracowniczy), przerwanie i
  zawieszenie biegu oraz zasady liczenia terminów z KC i KPC wraz z marżą
  bezpieczeństwa i alertem wyprzedzającym dla operatora.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ③ — Terminy materialne: przedawnienie, zawieszenie, przerwanie

> Studium czasu w procesie. Uczy agenta liczyć terminy nie jako rachunek arytmetyczny,
> lecz jako **mapę granic, które mogą unicestwić roszczenie lub czynność**.

---

## 1. Dwa porządki czasu

```
  ┌─────────────────────────────┬──────────────────────────────────┐
  │ TERMINY MATERIALNE          │ TERMINY PROCESOWE                │
  │ prawo materialne            │ procedura                        │
  │ wygaszają ROSZCZENIE        │ wygaszają CZYNNOŚĆ               │
  │ np. przedawnienie 118 KC    │ np. apelacja 14 dni 369 KPC      │
  │ skutek: zarzut peremptoryjny│ skutek: bezskuteczność/prekluzja │
  └─────────────────────────────┴──────────────────────────────────┘
```

Ten dokument koncentruje się na materialnych (przedawnienie). Procesowe szczegółowo:
[`../modules/danaco-mod-terminy-koszty.md`](../modules/danaco-mod-terminy-koszty.md).

---

## 2. Przedawnienie cywilne (art. 118 KC)

```
  ZASADA:                          6 lat
  Roszczenia OKRESOWE              3 lata   (np. czynsz, odsetki, renta)
  Roszczenia z DZIAŁALNOŚCI GOSP.  3 lata
  ────────────────────────────────────────────────────────────────
  KONIEC BIEGU na OSTATNI DZIEŃ ROKU KALENDARZOWEGO
     (art. 118 zd. 2 KC, nowela 09.07.2018; dotyczy terminów ≥ 2 lata)
```

> **Pułapka noweli 2018:** koniec biegu „na ostatni dzień roku" dotyczy terminów
> **2 lata i dłuższych**. Dla terminów krótszych (np. rocznych) liczymy klasycznie.
> Nadto — do biegów rozpoczętych przed 09.07.2018 stosuje się przepisy przejściowe
> (R1 — zawsze sprawdź datę zdarzenia!).

Terminy szczególne (przykłady):
- roszczenia z rękojmi / gwarancji (art. 568 KC),
- roszczenia z czynów niedozwolonych (art. 442¹ KC — 3 lata od dowiedzenia się, max 10 lat),
- roszczenia ze stosunku pracy (art. 291 KP — 3 lata).

---

## 3. Inne reżimy

```
  ADMINISTRACYJNY:  art. 77, 79 KPA (terminy załatwienia); przedawnienie ścigania/karalności
                    Ordynacja podatkowa art. 70 — 5 lat (zobowiązanie podatkowe)
  PRAWO PRACY:      art. 291 KP — 3 lata (zasada); 1 rok (niektóre roszczenia pracodawcy)
```

---

## 4. Zdarzenia modyfikujące bieg

### A. Przerwanie (art. 123 KC) — bieg liczy się OD NOWA

```
  • czynność przed sądem/organem zmierzająca do dochodzenia roszczenia (pozew, wniosek)
  • uznanie roszczenia przez dłużnika (właściwe / niewłaściwe)
  • wszczęcie mediacji
  Po przerwaniu (art. 124 KC): bieg rozpoczyna się NA NOWO; w trakcie postępowania
  nie biegnie (art. 124 §2).
```

### B. Zawieszenie (art. 121 KC) — bieg NIE biegnie przez czas przeszkody

```
  • roszczenia dzieci wobec rodziców — przez czas władzy rodzicielskiej
  • roszczenia osób bez przedstawiciela (małoletniość/ubezwłasnowolnienie)
  • siła wyższa uniemożliwiająca dochodzenie
```

Różnica kluczowa: **przerwanie** zeruje licznik, **zawieszenie** go pauzuje.

---

## 5. Liczenie terminów (art. 110–116 KC, art. 165 KPC)

```
  Termin oznaczony w DNIACH:  nie wlicza się dnia zdarzenia (art. 111 §1 KC)
  Termin w TYGODNIACH/MIES./LATACH: koniec w dniu odpowiadającym nazwą/datą (art. 112)
  KONIEC na sobotę/niedzielę/dzień wolny:
     → upływa NASTĘPNEGO dnia roboczego (art. 115 KC; art. 165 §1 KPC)
  W postępowaniu: oddanie pisma w placówce pocztowej operatora = zachowanie terminu
     (art. 165 §2 KPC)
```

---

## 6. Marża bezpieczeństwa — zasada agenta

Termin „na styk" to ryzyko. Agent rejestruje termin **z buforem** i **alertem
wyprzedzającym**:

```
  data_uplywu = 31.12.2026
  marza_bezpieczenstwa = 14 dni
  alert = TRUE → operator powiadamiany 14 dni przed
```

Brak marży / brak alertu na terminie prekluzyjnym = FAIL bramki 1.

---

## 7. Wzorzec rozumowania (pełny przykład)

> Roszczenie z umowy sprzedaży (przedsiębiorca), zdarzenie 15.03.2021.
>
> 1. Reżim: cywilny, z działalności gospodarczej → przedawnienie **3 lata** (art. 118 KC)
> 2. R1: stan prawny po noweli 2018 — koniec biegu na ostatni dzień roku
> 3. Bieg startuje 15.03.2021 → 3 lata → 15.03.2024 → koniec roku → **31.12.2024**
> 4. Czy było uznanie długu? Tak, 10.01.2023 → **przerwanie** (art. 123 §1 pkt 2 KC)
> 5. Bieg OD NOWA od 10.01.2023 → 3 lata → 10.01.2026 → koniec roku → **31.12.2026**
> 6. Marża 14 dni + alert; rejestracja w harmonogramie

---

## 8. Pułapki

- Mylenie przerwania z zawieszeniem (zerowanie vs pauza).
- Mechaniczne „koniec roku" dla terminów < 2 lata.
- Ignorowanie R1 — stosowanie aktualnej reguły do dawnego zdarzenia.
- Pominięcie art. 442¹ KC (czyny niedozwolone — dwa terminy: 3 lata + max 10/20).
- Brak marży bezpieczeństwa.

---

## Powiązania

- Moduł: [`../modules/danaco-mod-terminy-koszty.md`](../modules/danaco-mod-terminy-koszty.md)
- Poprzednio: [`forum-i-wlasciwosc.md`](forum-i-wlasciwosc.md) · Dalej: [`koszty-procesowe.md`](koszty-procesowe.md)
- Komponent: `../../../components/case-group/danaco-terminy/`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
