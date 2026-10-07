---
name: koszty-procesowe
description: >-
  Dokument edukacyjny (learning) etapu case, uczący agenta liczyć koszty procesowe
  jako wejście do modelu EV strategii. Wyjaśnia wartość przedmiotu sporu (WPS,
  art. 19–24 KPC) jako próg właściwości rzeczowej, opłatę sądową stałą i
  stosunkową 5% z UKSC, wynagrodzenie pełnomocnika wedle stawek minimalnych,
  ryzyko kosztowe z art. 98 KPC oraz zwolnienie od kosztów. Ustanawia case
  jedynym źródłem kalkulacji kosztowej w pipeline, by uniknąć rozjazdu przy
  ponownym liczeniu w strategii.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ④ — Koszty procesowe: WPS, opłaty, ryzyko kosztowe

> Studium ekonomii procesu. Uczy agenta liczyć koszty jako **wejście do modelu EV**
> strategii — case jest jedynym źródłem kalkulacji kosztowej w całym pipeline.

---

## 1. Dlaczego koszty liczy się raz, na wejściu

```
   vault.case.koszty  ──READ──►  danaco-prognoza (strategia)
                                  formuła S = 0.4·min(ogniwa) + 0.6·EV  (P8)
```

Gdyby strategia liczyła koszty od nowa, powstałby rozjazd. Dlatego **case jest jedynym
źródłem prawdy kosztowej**. Każdy element ekonomiczny linii wywodzi się stąd.

---

## 2. Wartość przedmiotu sporu (WPS) — fundament

```
  PIENIĘŻNE (art. 19 §1 KPC):    kwota dochodzonego roszczenia (bez odsetek, kosztów)
  NIEPIENIĘŻNE (art. 22–24 KPC):
     najem/dzierżawa — suma świadczeń za sporny okres, max 1 rok (art. 23)
     o własność/posiadanie nieruchomości — wartość przedmiotu (art. 24 — wg ceny rynkowej)
  ADMINISTRACYJNE:               wartość przedmiotu skargi
```

> **WPS = próg właściwości rzeczowej** (100 000 zł → SO, art. 17 pkt 4). Dlatego
> błąd WPS może oznaczać błędny sąd — sprzężenie M3↔M2.

---

## 3. Opłata sądowa (UKSC z 28.07.2005)

```
  STAŁA          — kwoty określone ustawowo dla typów spraw
  STOSUNKOWA 5%  — art. 13 UKSC: 5% WPS, min 30 zł, max 200 000 zł
  ────────────────────────────────────────────────────────────
  Przykład: WPS 150 000 zł → opłata stosunkowa 5% = 7 500 zł
  Postępowanie sądowoadministracyjne — wpis stały/stosunkowy wg rozp.
```

Opłaty szczególne: od apelacji (jak od pozwu), od zażalenia (1/5), od skargi kasacyjnej.

---

## 4. Wynagrodzenie pełnomocnika

Stawki minimalne wg rozporządzeń Ministra Sprawiedliwości (radcy prawni / adwokaci),
zależne od WPS. Przykładowa progresja (stawki minimalne — ilustracyjnie, weryfikuj LEX):

```
  WPS do 500 zł          → niska stawka stała
  WPS 50 000–200 000 zł  → stawka rosnąca progowo
  WPS > 200 000 zł       → stawka maksymalna w przedziale
  Instancja odwoławcza: % stawki I instancji (zależnie od reprezentacji w I inst.)
```

---

## 5. Ryzyko kosztowe — art. 98 KPC (kluczowe dla EV)

> **Zasada odpowiedzialności za wynik procesu (art. 98 § 1 KPC):** strona przegrywająca
> zwraca przeciwnikowi koszty niezbędne do celowego dochodzenia praw.

```
  RYZYKO KOSZTOWE = opłata przeciwnika + jego wynagrodzenie pełnomocnika + wydatki
  To kwota, którą RYZYKUJESZ przy przegranej — wchodzi do EV jako składnik straty.
  Modyfikacje: art. 100 (stosunkowe rozdzielenie przy częściowej wygranej),
               art. 101–103 (zawinione koszty), art. 102 (zasady słuszności).
```

Bez tego składnika model EV strategii jest niepełny — przeszacowuje wartość linii.

---

## 6. Zwolnienie od kosztów (art. 100–124 UKSC)

```
  Przesłanka: sytuacja majątkowa uniemożliwiająca poniesienie kosztów bez uszczerbku
              dla utrzymania siebie/rodziny (osoba fizyczna)
              osoba prawna — brak dostatecznych środków
  Zakres: całkowite / częściowe; obejmuje opłaty i/lub wydatki
  Uwaga: zwolnienie NIE zwalnia z ryzyka zwrotu kosztów przeciwnikowi (art. 108 UKSC)
```

---

## 7. Pełny model kosztowy linii (eksport do strategii)

```
  koszty = {
    wps:                     150 000 zł
    oplata:                    7 500 zł   (5%, art. 13 UKSC)
    wynagrodzenie_pełn:       10 800 zł   (stawka min. wg WPS)
    ryzyko_kosztowe:          18 300 zł   (opłata + wynagr. przeciwnika, art. 98)
    zwolnienie:               false
  }
  → strategia: EV = P(wygrana)·(WPS odzyskane − koszty własne)
                  − P(przegrana)·(koszty własne + ryzyko_kosztowe)
```

---

## 8. Wzorzec rozumowania

> WPS 150 000 zł, brak podstaw zwolnienia.
> 1. Opłata: 5% × 150 000 = 7 500 zł (art. 13 UKSC) ✓
> 2. Wynagrodzenie własne: stawka min. dla przedziału ~10 800 zł
> 3. Ryzyko 98 KPC: przy przegranej zwracam ~18 300 zł przeciwnikowi
> 4. Łączna ekspozycja przy przegranej: 7 500 + 10 800 + 18 300 = 36 600 zł
> 5. Eksport do strategii — NIE liczę EV tutaj, tylko dostarczam składniki

---

## 9. Pułapki

- Wliczanie odsetek/kosztów do WPS (art. 20 KPC — nie wlicza się).
- Pominięcie ryzyka 98 KPC → przeszacowanie EV w strategii.
- Mylenie zwolnienia od kosztów z brakiem ryzyka zwrotu przeciwnikowi (art. 108 UKSC).
- Liczenie kosztów ponownie w strategii (rozjazd — case jest jedynym źródłem).

---

## Powiązania

- Moduł: [`../modules/danaco-mod-terminy-koszty.md`](../modules/danaco-mod-terminy-koszty.md)
- Poprzednio: [`terminy-materialne.md`](terminy-materialne.md) · Dalej: [`korelacje-i-res-iudicata.md`](korelacje-i-res-iudicata.md)
- Konsument: `../../strategia/learning/prognoza-ilosciowa.md`
- Komponent: `../../../components/case-group/danaco-koszty/`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
