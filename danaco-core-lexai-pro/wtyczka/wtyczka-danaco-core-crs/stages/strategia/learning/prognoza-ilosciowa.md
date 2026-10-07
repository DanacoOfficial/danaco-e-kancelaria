---
name: prognoza-ilosciowa
description: >-
  Dokument edukacyjny etapu strategia uczący budowy prognozy procesowej,
  która mówi prawdę o maksymalnej stracie, a nie tylko o średniej wartości
  oczekiwanej. Omawia trzy scenariusze sumujące się do 1,0, obliczanie EV,
  obowiązkowy profil ryzyka ogona R4 (max_strata, p_ruina, koszty_ogon)
  uwzględniający koszty przeciwnika z art. 98 KPC, próg ugodowy skorygowany
  o ogon, paradoks dodatniego EV przy realnym ryzyku ruiny oraz wariant
  delta prognozy przy środku zaskarżenia.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ⑤ — prognoza-ilosciowa: 3 scenariusze, EV i ryzyko ogona (R4)

> Cel: nauczyć agenta budowania prognozy procesowej, która mówi prawdę o **maksymalnej stracie**, a nie tylko o średniej — i rozumienia, dlaczego ogon ryzyka bije wartość oczekiwaną.

---

## 0. Teza dokumentu

Wartość oczekiwana (EV) jest narzędziem księgowego, nie obrońcy. EV **uśrednia ryzyko ogona do zera** — a klient gra w **ten jeden** proces, nie w tysiąc, w których średnia się wyrówna. Dlatego pytanie „ile stracę, jak przegram, i jak to prawdopodobne" (R4) jest ważniejsze niż „ile średnio wygram" (EV). Prognoza bez profilu ogona to optymistyczne kłamstwo.

---

## 1. Trzy scenariusze — siatka prawdopodobieństw

```
OPTYMISTYCZNY:  pełne uwzględnienie żądania / oddalenie powództwa przeciwnika
    szansa [%] + warunki konieczne + ryzyka resztkowe
BAZOWY:         częściowe uwzględnienie / kompromis sądu (najczęstszy realny wynik)
    szansa [%] + zakres prawdopodobnego rozstrzygnięcia
PESYMISTYCZNY:  oddalenie żądania / przegrana
    szansa [%] + konsekwencje kosztowe + ryzyko per strona

WARUNEK TWARDY: Σ szans = 1.0
```

Trzy, nie więcej — bo cztery scenariusze rozmywają decyzję, a dwa (wygram/przegram) ignorują najczęstszy wynik realny: **kompromis sądu**. Scenariusz bazowy jest sercem prognozy.

---

## 2. EV — wartość oczekiwana i jej granica

```
EV = Σ (szansa_N × wartość_N) − ryzyko_kosztowe

Przykład:
  opt  20% × 0 zł         =        0
  baz  55% × (−24 000) zł = −13 200
  pes  25% × (−125 400) zł = −31 350
  EV ≈ −32 910 zł  (po uwzględnieniu ryzyka kosztowego)
```

EV = −32 910 zł mówi: „średnio ten proces kosztuje 33 tys.". Ale to **kłamstwo o ryzyku** — bo nie widać, że w 25% przypadków strata to 125 tys. EV potraktowane samodzielnie zachęca do procesów wysokiego ryzyka **sprzecznie** z interesem klienta.

---

## 3. R4 — profil ryzyka ogona (OBOWIĄZKOWY)

```
PROFIL RYZYKA RUINY:
  max_strata:  maks. strata przy scenariuszu pesymistycznym
               = żądanie + koszty sądowe + koszty pełnomocnika przeciwnika (art. 98 KPC)
  p_ruina:     prawdopodobieństwo scenariusza pesymistycznego [%]
  koszty_ogon: składnik kosztowy ogona (zastępstwo procesowe strony wygrywającej)
  ryzyko_nieegzekwowalnosci: IF przeciwnik bez majątku → wygrana na papierze

FORMAT: {EV, max_strata, p_ruina, koszty_ogon}

DECYZJA TWARDA:
  IF p_ruina > 30% AND max_strata > próg_klienta:
     → OBLIGATORYJNA adnotacja: "WYSOKI PRÓG RYZYKA OGONA — rekomendacja ugody"
     → próg_klienta = parametr operatora LUB 3 × EV (default)
```

### Dlaczego art. 98 KPC jest sercem ogona

Zasada odpowiedzialności za wynik: strona przegrywająca zwraca koszty zastępstwa procesowego przeciwnika. To znaczy, że `max_strata` **nie jest** samym żądaniem — to żądanie **plus** opłaty **plus** wynagrodzenie pełnomocnika drugiej strony. Najczęstszy błąd prognozy: liczyć tylko własne żądanie.

```
max_strata (przykład):
  żądanie zasądzone przeciw klientowi:          100 000 zł
  opłata sądowa (poniesiona/przepadła):           5 000 zł
  zastępstwo procesowe przeciwnika (art. 98):    11 400 zł
  ───────────────────────────────────────────────────────
  max_strata =                                 −125 400 zł  (NIE −100 000!)
```

---

## 4. Próg ugodowy skorygowany o ogon

```
próg_min = EV − (dyskonto_ryzyka × p_ruina × max_strata)
```

To **nie** samo „minimum akceptowalne" — to minimum **skorygowane o ryzyko ogona**. Im wyższe p_ruina i max_strata, tym wyżej winduje się próg, przy którym ugoda staje się lepsza od procesu. Ten próg zasila widełki M5.

---

## 5. Klasyczny paradoks — dodatni EV, a odradzamy proces

> Klient: 70% szansy na +100 000 zł, 30% szansy na −250 000 zł.
> EV = 0.7×100 000 − 0.3×250 000 = 70 000 − 75 000 = **−5 000 zł**.

A nawet gdyby EV był dodatni (np. 70%/+100k, 30%/−200k → EV = +10 000):
- p_ruina = 30% (> granicy ostrożności),
- max_strata = −200 000 zł (może przekraczać cały majątek klienta).

**Racjonalny doradca odradzi proces** mimo dodatniego EV — bo 30% szansy na utratę 200 tys. to nie „średnia", to **realne ryzyko ruiny w tej jednej grze**. To jest cała istota R4: EV mówi „średnio się opłaca", ogon mówi „ale jak przegrasz, upadniesz" — i to drugie jest dla klienta ważniejsze.

---

## 6. Delta — prognoza per środek zaskarżenia (klasa C)

```
Niekorzystny wyrok → prognoza per zaskarżenie:
  utrzymanie wyroku / zmiana / uchylenie i przekazanie (szanse per wariant)
  + czas postępowania II instancji
  + ryzyko kosztowe II instancji (kolejne koszty zastępstwa)
  interes klienta = czas × koszty × szansa wygranej
```

Apelacja to **nowa gra** z własnym ogonem — nie kontynuacja starej prognozy. Liczy się osobno.

---

## 7. Kontrprzykłady — trzy błędy prognozy

| Błąd | Dlaczego zły | Poprawnie |
|---|---|---|
| Σp ≠ 1.0 | scenariusze niekompletne → EV błędne | suma szans = 1.0, walidowane |
| max_strata = samo żądanie | pomija art. 98 KPC | + opłaty + zastępstwo przeciwnika |
| „EV dodatni → do sądu" | ignoruje ogon | sprawdź p_ruina i max_strata, zastosuj decyzję twardą |

---

## 8. Jak myśleć: prognoza mówi prawdę na głos

R4 istnieje, by **zmusić system do wypowiedzenia niewygodnej prawdy**. Bez R4 prognoza pokazałaby tylko EV i klient usłyszałby „średnio się opłaca". Z R4 słyszy pełen obraz: „średnio −33 tys., ale w 25% przypadków −125 tys., a przeciwnik może być nieegzekwowalny". Dopiero ten obraz pozwala podjąć **świadomą** decyzję — i to jest obowiązek doradcy, nie uprzejmość.

---

## 9. Powiązania

- Moduł: [`../modules/danaco-mod-prognoza.md`](../modules/danaco-mod-prognoza.md) (M4)
- Ugoda (odbiorca progu): [`batna-i-ugoda.md`](batna-i-ugoda.md) · Overview: [`strategia-overview.md`](strategia-overview.md)
- Inwariant: R4 · podstawa: art. 98 KPC

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
