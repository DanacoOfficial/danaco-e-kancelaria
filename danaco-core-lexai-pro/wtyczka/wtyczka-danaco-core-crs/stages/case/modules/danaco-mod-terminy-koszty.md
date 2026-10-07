---
name: danaco-mod-terminy-koszty
description: >-
  Moduł wykonawczy M3 etapu case, obliczający terminy materialne (przedawnienie
  wedle reżimu) i procesowe (prekluzja, zaskarżenie) z obowiązkową marżą
  bezpieczeństwa oraz kalkulujący koszty wejściowe: wartość przedmiotu sporu,
  opłatę sądową stałą lub stosunkową, wynagrodzenie pełnomocnika i ryzyko
  kosztowe z art. 98 KPC wraz z podstawami zwolnienia od kosztów. Sekcja
  koszty staje się jedynym źródłem danych dla modelu ekonomicznego EV w
  etapie strategia, pod rygorem bramki 1 (krytycznej).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — Terminy materialne, procesowe i koszty wejściowe

## Przynależność

Etap: `danaco-case` | Sekwencja: **M3 z M4** | Bramka: **1 (terminy + koszty — KRYTYCZNA)**

## Cel

Obliczenie terminów materialnych (przedawnienie) i procesowych (prekluzja, zaskarżenie)
z marżą bezpieczeństwa oraz kalkulacja kosztów wejściowych (WPS, opłata, wynagrodzenie,
ryzyko). Sekcja `koszty` staje się **jedynym źródłem** kalkulacji dla modelu EV strategii.

## Warunek aktywacji

ZAWSZE (bieg bazowy). W delta: weryfikacja, czy zapalnik generuje nowe terminy / koszty
(nowe pismo = nowy termin; środek zaskarżenia = nowa opłata).

---

## Metodyka (learning)

### A. Terminy — nie przedawnienie, lecz bezpieczeństwo procesowe

Obliczenie terminów to nie tylko sprawdzenie, czy roszczenie żyje. To **zmapowanie
wszystkich granic czasowych mogących unicestwić działanie procesowe**. Dwa porządki:

```
  TERMINY MATERIALNE (prawo materialne — wygaszają roszczenie)
    przedawnienie cywilne (art. 118 KC):
       zasada       6 lat
       okresowe / z działalności gospodarczej   3 lata
       koniec biegu na OSTATNI DZIEŃ ROKU KALENDARZOWEGO (art. 118 zd. 2 KC,
         dla terminów ≥ 2 lata, nowela 2018)
    administracyjne: art. 77, 79 KPA; Ordynacja podatkowa art. 70 (5 lat)
    prawo pracy: art. 291 KP (3 lata; niektóre 1 rok)

  TERMINY PROCESOWE (procedura — wygaszają czynność)
    wniesienia pisma · uzupełnienia braków (art. 130 KPC)
    prekluzja dowodowa (art. 205³ KPC — koncentracja materiału)
    zaskarżenia: apelacja 14 dni / zażalenie 7 dni / kasacja 2 mies. / skarga NSA 30 dni
```

### B. Zdarzenia modyfikujące bieg przedawnienia

```
  PRZERYWAJĄCE (art. 123 KC) — bieg liczy się OD NOWA:
     • czynność przed sądem/organem (pozew, wniosek)
     • uznanie roszczenia przez dłużnika
     • wszczęcie mediacji
  ZAWIESZAJĄCE (art. 121 KC) — bieg NIE biegnie przez czas trwania przeszkody:
     • siła wyższa · małoletniość bez przedstawiciela · czas władzy rodzicielskiej
```

### C. Przesunięcie terminów (art. 115 KC, art. 165 § 1 KPC)

Jeśli koniec terminu przypada na sobotę / niedzielę / dzień ustawowo wolny — termin
upływa **następnego dnia roboczego**. Marża bezpieczeństwa: agent rejestruje termin
z buforem i alertem wyprzedzającym (nie „na styk").

### D. Koszty — wejście do modelu ekonomicznego (EV)

```
  WPS (art. 19–24 KPC):
     pieniężne — kwota roszczenia (art. 19 §1)
     niepieniężne — art. 22–24 (np. najem: suma świadczeń za sporny okres, max 1 rok)
     administracyjne — wartość przedmiotu skargi
  OPŁATA SĄDOWA (UKSC z 28.07.2005):
     stała / stosunkowa 5% (art. 13) — min/max wg ustawy
  WYNAGRODZENIE PEŁNOMOCNIKA: stawki min. wg rozp. MS (zależne od WPS)
  RYZYKO KOSZTOWE (art. 98 KPC): zasada odpowiedzialności za wynik —
     strona przegrywająca zwraca koszty przeciwnikowi
  ZWOLNIENIE OD KOSZTÓW (art. 100–124 UKSC): sytuacja majątkowa strony
```

**Dlaczego case liczy koszty raz:** strategia (P8, formuła `S = 0.4·min(ogniwa) + 0.6·EV`)
czyta `vault.case.koszty` — gdyby liczyła od nowa, powstałby rozjazd kalkulacji. Case =
jedyne źródło prawdy kosztowej.

---

## Skille (bieg bazowy)

**Terminy materialne:**
1. Przedawnienie per reżim (art. 118 i n. KC; art. 77/79 KPA; art. 70 Ord. pod.; art. 291 KP).
2. Zdarzenia przerywające (art. 123 KC) i zawieszające (art. 121 KC).
3. Weryfikacja zachowania terminu wniesienia pisma wszczynającego.
4. Przesunięcie na dni robocze (art. 115 KC, art. 165 § 1 KPC).

**Terminy procesowe:**
5. Mapowanie terminów: wniesienia / uzupełnienia braków / prekluzji dowodowej / zaskarżenia.
6. Harmonogram z marżą bezpieczeństwa i alertem wyprzedzającym.

**Koszty:**
7. WPS per reżim (art. 19–24 KPC).
8. Opłata sądowa: stała / stosunkowa 5% (art. 13 UKSC).
9. Wynagrodzenie pełnomocnika (rozp. MS wg WPS).
10. Ryzyko kosztowe (art. 98 KPC).
11. Podstawy zwolnienia od kosztów (art. 100–124 UKSC).

## Skille (delta) — weryfikacja per moduł

- Czy zapalnik generuje nowy termin procesowy (nowe pismo → nowy termin na odpowiedź/zaskarżenie)? → `UZUPEŁNIJ`.
- Klasa C: nowe terminy zaskarżeniowe + opłata od środka zaskarżenia → `UZUPEŁNIJ`/`KORYGUJ`.
- Klasa E: weryfikacja zachowania terminu wniesienia skargi na przewlekłość.

---

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-lex-szukaj` | READ | Normy o terminach, przedawnieniu, kosztach |
| `danaco-tool-lex-pakiet` | READ | Pakiet materiałów kosztowych/terminowych per reżim |
| `danaco-tool-lex-wiernosc` | READ | Weryfikacja cytatu 1:1 (prowenancja) |
| `danaco-tool-gate-audyt` | weryfikacja | Bramka **1** (terminy + koszty) |

## Dane wejściowe modułu

```
vault.case.rezim_procesowy (z M2 — reżim determinuje normy przedawnienia/kosztów)
zdarzenie.data (z M2 — punkt startu biegu przedawnienia)
przedmiot sporu z akt (kwota roszczenia → WPS)
```

## Dane wyjściowe modułu

```
vault.case.terminy_wejsciowe {przedawnienie_typ, data_uplywu, zdarzenia_przerwane[],
                              zdarzenia_zawieszajace[], prekluzja, harmonogram[]}
vault.case.koszty {wps, oplata, wynagrodzenie_pełn, ryzyko_kosztowe, zwolnienie}
```

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| **1** | Terminy materialne i procesowe zmapowane z marżą · WPS+opłata+ryzyko wyliczone | NIE podlega pominięciu — KRYTYCZNA. FAIL = STOP eksportu |

## Uwagi implementacyjne

- **Spięcie międzyetapowe:** `koszty` → READ przez `danaco-prognoza` (strategia). Nie
  duplikować kalkulacji — case jest jedynym źródłem.
- Sprzężenie M2↔M3: zmiana WPS przez próg 100 000 zł wymusza rewizję właściwości
  rzeczowej (M2).
- Pułapka: koniec biegu przedawnienia na ostatni dzień roku (art. 118 zd. 2 KC) dotyczy
  terminów ≥ 2 lata — nie stosować mechanicznie do krótszych.
- Marża bezpieczeństwa OBOWIĄZKOWA — termin „na styk" bez bufora = FAIL bramki 1.

---

## Powiązania

- Skill: [`../SKILL.md`](../SKILL.md) · Agent: [`../agent.md`](../agent.md)
- Poprzedni: [`danaco-mod-wlasciwosc.md`](danaco-mod-wlasciwosc.md) · Następny: [`danaco-mod-korelacje.md`](danaco-mod-korelacje.md)
- Learning: [`../learning/terminy-materialne.md`](../learning/terminy-materialne.md) · [`../learning/koszty-procesowe.md`](../learning/koszty-procesowe.md)
- Konsument: `../../strategia/modules/danaco-mod-prognoza.md` (czyta `koszty`)
- Komponenty: `../../../components/case-group/danaco-terminy/` · `danaco-koszty/`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
