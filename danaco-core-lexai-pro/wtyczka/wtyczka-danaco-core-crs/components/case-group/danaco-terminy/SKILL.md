---
name: danaco-terminy
user-invocable: false
description: >
  Komponent czasu procesowego na etapie case (M3, warstwa czasowa modułu terminy-koszty): mapuje terminy materialne (przedawnienie) i procesowe (prekluzja, zaskarżenie, uzupełnienie braków) z marżą bezpieczeństwa i alertem wyprzedzającym, uwzględniając zdarzenia przerywające i zawieszające bieg (art. 121, 123 KC) oraz przesunięcie na dni robocze (art. 115 KC, 165 § 1 KPC). Czyta zdarzenie.data z forum jako start biegu. Współstrzeże bramkę 1 z komponentem kosztów.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-terminy

## Identyfikator kanonalny

```
danaco-terminy
```

Alias: `skill` · Etap macierzysty: `danaco-case` · Moduł: `danaco-mod-terminy-koszty`
Kontrakt wywołania: [`contract.md`](contract.md)

> **Uwaga architektoniczna.** Komponenty `danaco-terminy` i `danaco-koszty` współdzielą
> jeden moduł (`danaco-mod-terminy-koszty`, M3), realizując dwie jego warstwy:
> `danaco-terminy` = warstwa czasowa (przedawnienie, prekluzja, zaskarżenie),
> `danaco-koszty` = warstwa ekonomiczna (WPS, opłata, ryzyko, EV). Oba strzegą wspólnie
> **bramki 1**.

---

## Rola

Komponent **czasu procesowego**: mapuje terminy materialne (przedawnienie) i procesowe
(prekluzja, zaskarżenie, uzupełnienie braków) z **marżą bezpieczeństwa** i alertem
wyprzedzającym, uwzględniając zdarzenia przerywające/zawieszające bieg oraz przesunięcie
na dni robocze — tak, by żadna granica czasowa nie unicestwiła działania procesowego.

---

## Etap i moduł

Etap: `danaco-case` | Moduł: `danaco-mod-terminy-koszty` (M3 z M4, warstwa terminowa)

Komponent czyta `zdarzenie.data` z forum (M2) jako punkt startu biegu przedawnienia i
reżim procesowy jako wyznacznik norm terminowych. Współpracuje z `danaco-koszty` (ten sam
moduł, warstwa kosztowa) i razem strzegą **bramki 1**.

---

## Warunek aktywacji

| Wywołanie | Aktywacja | Zakres |
|---|---|---|
| **BAZOWE** (nowa sprawa) | ZAWSZE | Pełne zmapowanie terminów materialnych i procesowych z marżą |
| **DELTA** | ZAWSZE | Czy zapalnik generuje nowy termin? (nowe pismo → nowy termin na odpowiedź/zaskarżenie) |

---

## Wywołanie

```
BIEG BAZOWY:
  danaco-agent-case → [danaco-terminy / M3 warstwa czasowa]
    1. READ vault.case.rezim_procesowy + zdarzenie.data (z M2)
    2. terminy materialne: przedawnienie per reżim (art. 118 KC; KPA; Ord.pod.; KP)
    3. zdarzenia przerywające (art. 123 KC) / zawieszające (art. 121 KC)
    4. terminy procesowe: wniesienie/uzupełnienie(130)/prekluzja(205³)/zaskarżenie
    5. przesunięcie na dni robocze (art. 115 KC, 165 §1 KPC) + marża + alert
    6. współudział w danaco-tool-gate-audyt → BRAMKA 1

DELTA:
  danaco-agent-case → [danaco-terminy / M3 weryfikacja]
    1. czy zapalnik tworzy nowy termin procesowy? → UZUPEŁNIJ
    2. klasa C: nowe terminy zaskarżeniowe → UZUPEŁNIJ/KORYGUJ
```

---

## Wejście / Wyjście

### Wejście
```
vault.case.rezim_procesowy   (z M2 — reżim → normy przedawnienia/zaskarżenia)
zdarzenie.data               (z M2 — start biegu przedawnienia)            (obowiązkowe)
akta.zdarzenia_procesowe     (doręczenia, pisma — bieg terminów procesowych)
vault.case.terminy_wejsciowe (delta — READ)
```

### Wyjście
```
vault.case.terminy_wejsciowe {
  przedawnienie_typ        : 6lat|3lata|KPA|Ord|KP + podstawa
  data_uplywu              : YYYY-MM-DD (po przesunięciu na dzień roboczy)
  zdarzenia_przerwane[]    : [{typ, data, podstawa art.123 KC}]
  zdarzenia_zawieszajace[] : [{typ, okres, podstawa art.121 KC}]
  prekluzja                : {opis, podstawa art.205³ KPC}
  harmonogram[]            : [{czynnosc, termin, marza, alert_data}]
}
```

### Zależności
| Kierunek | Element | Relacja |
|---|---|---|
| Konsumuje | `vault.case.rezim_procesowy`, `zdarzenie.data` (M2) | reżim + start biegu |
| Współpracuje | `danaco-koszty` (ten sam moduł M3) | wspólna bramka 1 |
| Produkuje dla | etap `strategia` / `danaco-prognoza` | harmonogram → ryzyko czasowe scenariuszy |
| Narzędzia | `danaco-tool-lex-szukaj/-pakiet/-wiernosc`, `danaco-tool-gate-audyt` | READ + bramka 1 |

---

## Zasady specyficzne

1. **Dwa porządki terminowe.** MATERIALNE wygaszają roszczenie (przedawnienie); PROCESOWE
   wygaszają czynność (prekluzja, zaskarżenie). Komponent mapuje OBA — przedawnienie żywego
   roszczenia nie chroni przed prekluzją dowodową.

2. **Koniec biegu na ostatni dzień roku (art. 118 zd. 2 KC).** Dotyczy terminów ≥ 2 lata
   (nowela 2018). NIE stosować mechanicznie do terminów krótszych (np. 3-letnich liczonych
   inaczej) — pułapka częsta.

3. **Zdarzenia modyfikujące bieg.** PRZERYWAJĄCE (art. 123 KC: pozew, uznanie roszczenia,
   mediacja) → bieg liczy się OD NOWA. ZAWIESZAJĄCE (art. 121 KC: siła wyższa,
   małoletniość) → bieg nie biegnie przez czas przeszkody. Każde zdarzenie z podstawą.

4. **Przesunięcie na dzień roboczy (art. 115 KC, 165 § 1 KPC).** Koniec terminu w
   sobotę/niedzielę/dzień wolny → następny dzień roboczy. Marża OBOWIĄZKOWA — termin „na
   styk" bez bufora = FAIL bramki 1.

5. **R1 SENTINEL-TEMPORALNY w tle.** Normy przedawnienia stosuje się wg stanu z daty
   zdarzenia — komponent nie używa znowelizowanej reguły bez analizy przepisów przejściowych.

6. **Bramka 1 wspólna z kosztami.** PASS wymaga: terminy materialne i procesowe zmapowane
   z marżą ORAZ (warstwa kosztowa) WPS+opłata+ryzyko wyliczone. FAIL = STOP eksportu.

---

## Metodyka (learning) — myślenie o czasie procesowym

```
PYTANIE 1  Czy roszczenie ŻYJE?       → przedawnienie materialne (art. 118 KC i n.)
PYTANIE 2  Czy bieg był modyfikowany? → przerwanie (123) / zawieszenie (121)
PYTANIE 3  Czy zachowano termin pisma?→ wniesienie + uzupełnienie braków (130)
PYTANIE 4  Czy grozi prekluzja?       → koncentracja materiału (205³)
PYTANIE 5  Jakie terminy zaskarżenia? → apelacja 14d / zażalenie 7d / kasacja 2mc / NSA 30d
PYTANIE 6  Czy jest MARŻA?            → bufor + alert wyprzedzający (nie „na styk")
```

Wzorzec: termin to nie data, lecz **okno bezpieczeństwa**. Agent rejestruje termin
graniczny + datę alertu (wyprzedzenie), bo czynność „w ostatnim dniu" jest ryzykiem
operacyjnym (awaria doręczenia, błąd liczenia dni roboczych).

Kontrprzykład: zapisać „przedawnienie: 2026-12-31" bez sprawdzenia zdarzeń przerywających
— jeśli w 2024 r. dłużnik uznał roszczenie (art. 123 KC), bieg ruszył od nowa, a data jest
fałszywa. Błąd terminu = utrata roszczenia.

---

## Powiązania

- Moduł źródłowy: [`../../../stages/case/modules/danaco-mod-terminy-koszty.md`](../../../stages/case/modules/danaco-mod-terminy-koszty.md)
- Learning: [`../../../stages/case/learning/terminy-materialne.md`](../../../stages/case/learning/terminy-materialne.md)
- Komponent siostrzany: [`../danaco-koszty/SKILL.md`](../danaco-koszty/SKILL.md) (wspólna bramka 1)
- Poprzedni: [`../danaco-forum/SKILL.md`](../danaco-forum/SKILL.md) · Kontrakt wywołania: [`contract.md`](contract.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
