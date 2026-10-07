---
name: danaco-koszty
user-invocable: false
description: >
  Komponent ekonomii sprawy na etapie case (M3, warstwa ekonomiczna modułu terminy-koszty): oblicza wartość przedmiotu sporu, opłatę sądową, wynagrodzenie pełnomocnika, ryzyko kosztowe (art. 98 KPC) i podstawy zwolnienia od kosztów. Sekcja vault.case.koszty jest jedynym źródłem prawdy kosztowej systemu — strategia czyta ją bez ponownego liczenia. WPS sprzęga się zwrotnie z forum (próg art. 17 pkt 4 KPC). Współstrzeże bramkę 1 z komponentem terminów.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-koszty

## Identyfikator kanonalny

```
danaco-koszty
```

Alias: `skill` · Etap macierzysty: `danaco-case` · Moduł: `danaco-mod-terminy-koszty`
Kontrakt wywołania: [`contract.md`](contract.md)

> **Uwaga architektoniczna.** `danaco-koszty` realizuje warstwę ekonomiczną modułu M3
> (`danaco-mod-terminy-koszty`), siostrzaną wobec warstwy czasowej (`danaco-terminy`).
> Oba komponenty strzegą wspólnie **bramki 1**.

---

## Rola

Komponent **ekonomii sprawy**: oblicza wartość przedmiotu sporu (WPS), opłatę sądową,
wynagrodzenie pełnomocnika, ryzyko kosztowe (art. 98 KPC) i podstawy zwolnienia od
kosztów. Sekcja `vault.case.koszty` jest **jedynym źródłem prawdy kosztowej** systemu —
strategia (formuła siły linii P8) czyta ją bez ponownego liczenia.

---

## Etap i moduł

Etap: `danaco-case` | Moduł: `danaco-mod-terminy-koszty` (M3 z M4, warstwa ekonomiczna)

WPS jest jednocześnie wejściem ekonomicznym (opłata, ryzyko, EV) i **progiem właściwości
rzeczowej** (art. 17 pkt 4 KPC) — stąd sprzężenie zwrotne z forum (M2): zmiana WPS przez
próg 100 000 zł wymusza rewizję sądu.

---

## Warunek aktywacji

| Wywołanie | Aktywacja | Zakres |
|---|---|---|
| **BAZOWE** (nowa sprawa) | ZAWSZE | Pełna kalkulacja WPS, opłaty, wynagrodzenia, ryzyka, zwolnienia |
| **DELTA** | ZAWSZE | Czy zapalnik generuje nowy koszt? (środek zaskarżenia → nowa opłata) |

---

## Wywołanie

```
BIEG BAZOWY:
  danaco-agent-case → [danaco-koszty / M3 warstwa ekonomiczna]
    1. READ vault.case.rezim_procesowy (reżim → reguły WPS/opłaty)
    2. WPS per reżim (art. 19–24 KPC)
    3. opłata sądowa: stała / stosunkowa 5% (art. 13 UKSC)
    4. wynagrodzenie pełnomocnika (rozp. MS wg WPS)
    5. ryzyko kosztowe (art. 98 KPC — odpowiedzialność za wynik)
    6. zwolnienie od kosztów (art. 100–124 UKSC)
    7. SPRZĘŻENIE: jeśli WPS przekracza 100 000 zł → sygnał do forum (M2)
    8. współudział danaco-tool-gate-audyt → BRAMKA 1

DELTA:
  danaco-agent-case → [danaco-koszty / M3 weryfikacja]
    1. czy zapalnik generuje nowy koszt? (zaskarżenie → opłata) → UZUPEŁNIJ/KORYGUJ
```

---

## Wejście / Wyjście

### Wejście
```
vault.case.rezim_procesowy   (z M2 — reżim → reguły WPS/opłaty)         (obowiązkowe)
akta.przedmiot_sporu         kwota roszczenia → WPS                     (obowiązkowe)
akta.waluta                  waluta roszczenia (domyślnie: PLN)          (opcjonalne)
vault.case.koszty            (delta — READ)
```

### Wyjście
```
vault.case.koszty {
  wps                : {kwota: decimal≥0, waluta: PLN|EUR|USD|GBP|...,
                        kwota_pln: decimal≥0,        ← przeliczenie na PLN (kurs NBP)
                        podstawa: art.19-24 KPC,
                        typ: pieniezne|niepieniezne|admin}
  oplata             : {kwota: decimal≥0,             ← min. 30 zł (art. 13 ust. 2 UKSC)
                        typ: stala|stosunkowa_5pct,
                        podstawa: art.13 UKSC}
  wynagrodzenie_peln : {kwota: decimal≥0, podstawa: rozp. MS}
  ryzyko_kosztowe    : {opis, podstawa: art.98 KPC, scenariusz_przegranej}
  zwolnienie         : {podstawa: art.100-124 UKSC, dostepne: bool}
}
```

### Walidacja kwot

| Reguła | Warunek | Błąd |
|---|---|---|
| WPS nieujemne | `wps.kwota_pln ≥ 0` | E-KOSZT-01 |
| Opłata min. 30 zł | `oplata.kwota ≥ 30` (stosunkowa) | E-KOSZT-07 |
| Opłata max. 200 000 zł | `oplata.kwota ≤ 200_000` (stosunkowa, art. 13 ust. 1 UKSC) | E-KOSZT-07 |
| Waluta obca → przeliczenie | `waluta ≠ PLN` → kurs NBP (tabela A, ostatni dzień roboczy) | E-KOSZT-06 |
| Próg SO | `wps.kwota_pln > 100_000` → sygnał forum (art. 17 pkt 4 KPC) | E-KOSZT-02 |
| Ryzyko kosztowe wyliczone | `ryzyko_kosztowe.scenariusz_przegranej` niepuste | E-KOSZT-03 |

### Zależności
| Kierunek | Element | Relacja |
|---|---|---|
| Konsumuje | `vault.case.rezim_procesowy` (M2) | reżim → reguły WPS/opłaty |
| Sprzężenie zwrotne | `danaco-forum` (M2) | WPS > 100 000 zł → rewizja właściwości rzeczowej |
| Współpracuje | `danaco-terminy` (ten sam moduł) | wspólna bramka 1 |
| Produkuje dla | etap `strategia` / `danaco-prognoza` | `koszty` → formuła S = 0.4·min(ogniwa) + 0.6·EV (P8) |
| Narzędzia | `danaco-tool-lex-szukaj/-pakiet/-wiernosc`, `danaco-tool-gate-audyt` | READ + bramka 1 |

---

## Zasady specyficzne

1. **Case liczy koszty RAZ — jedyne źródło prawdy.** Strategia (P8, `danaco-prognoza`)
   czyta `vault.case.koszty`. Gdyby liczyła od nowa, powstałby rozjazd kalkulacji EV.
   Duplikacja kalkulacji kosztowej w innym etapie jest zakazana.

2. **WPS = próg właściwości (sprzężenie M2↔M3).** Pieniężne: kwota roszczenia (art. 19 § 1);
   niepieniężne: art. 22–24 (np. najem — suma świadczeń za sporny okres, max 1 rok).
   Przekroczenie 100 000 zł → sygnał do forum o rewizję SR→SO.

3. **Ryzyko kosztowe (art. 98 KPC) wchodzi do EV.** Zasada odpowiedzialności za wynik:
   strona przegrywająca zwraca koszty przeciwnikowi. Komponent szacuje scenariusz
   przegranej (koszt własny + zwrot przeciwnikowi) — to składnik modelu ekonomicznego.

4. **Zwolnienie od kosztów (art. 100–124 UKSC)** oceniane gdy sytuacja majątkowa strony
   to uzasadnia — wpływa na dostępność drogi i strategię.

5. **Prowenancja stawek.** Stawki opłat (UKSC) i wynagrodzeń (rozp. MS) cytowane z bazy
   LEX z weryfikacją wierności — nie z pamięci (mogą się zmieniać nowelizacjami; R1).

6. **Bramka 1 wspólna z terminami.** PASS wymaga: WPS+opłata+ryzyko wyliczone ORAZ
   (warstwa czasowa) terminy zmapowane z marżą. FAIL = STOP eksportu.

7. **Waluty obce.** Roszczenie wyrażone w walucie innej niż PLN wymaga przeliczenia na
   PLN wg kursu średniego NBP (tabela A) z ostatniego dnia roboczego przed datą wniesienia
   pisma wszczynającego. Pole `wps.kwota_pln` jest wartością miarodajną dla opłaty sądowej
   i progu właściwości rzeczowej. Brak kursu NBP → E-KOSZT-06 (eskalacja).

8. **Zwolnienie od kosztów — pole `dostepne`.** Wartość `true` sygnalizuje, że sytuacja
   majątkowa strony uprawdopodabnia wniosek (art. 102 UKSC). Pole `podstawa` cytuje konkretny
   przepis. Wartość `false` nie blokuje pipeline — komponent odnotowuje brak przesłanek.

---

## Metodyka (learning) — koszty jako wejście do EV

```
WPS ──┬─→ próg właściwości rzeczowej (art. 17)      → sprzężenie z forum (M2)
      ├─→ opłata stosunkowa 5% (art. 13 UKSC)
      └─→ stawka wynagrodzenia pełnomocnika (rozp. MS)

RYZYKO KOSZTOWE (art. 98) → scenariusz przegranej → składnik EV strategii (P8)

  EV ≈ P(wygrana)·korzyść − P(przegrana)·(koszt_własny + zwrot_przeciwnikowi)
  S = 0.4·min(ogniwa) + 0.6·EV     ← strategia czyta vault.case.koszty
```

Wzorzec myślenia: koszt nie jest „opłatą do zapłaty" — jest **parametrem decyzji
strategicznej**. Wysokie ryzyko kosztowe przy słabej linii (niskie min(ogniwa)) może
przesunąć rekomendację z procesu na ugodę (BATNA). Dlatego case liczy je rzetelnie i raz.

Kontrprzykład: policzyć tylko opłatę od pozwu, pomijając ryzyko zwrotu kosztów
przeciwnikowi (art. 98) — strategia dostanie zafałszowane EV i może rekomendować proces
ekonomicznie nieracjonalny.

---

## Powiązania

- Moduł źródłowy: [`../../../stages/case/modules/danaco-mod-terminy-koszty.md`](../../../stages/case/modules/danaco-mod-terminy-koszty.md)
- Learning: [`../../../stages/case/learning/koszty-procesowe.md`](../../../stages/case/learning/koszty-procesowe.md)
- Komponent siostrzany: [`../danaco-terminy/SKILL.md`](../danaco-terminy/SKILL.md) (wspólna bramka 1)
- Sprzężenie: [`../danaco-forum/SKILL.md`](../danaco-forum/SKILL.md) (WPS ↔ właściwość rzeczowa)
- Konsument: `../../../stages/strategia/modules/danaco-mod-prognoza.md` (czyta `koszty`)
- Kontrakt wywołania: [`contract.md`](contract.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
