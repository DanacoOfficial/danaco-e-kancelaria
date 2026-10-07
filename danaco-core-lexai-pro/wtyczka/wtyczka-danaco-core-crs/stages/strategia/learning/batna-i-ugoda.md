---
name: batna-i-ugoda
description: >-
  Dokument edukacyjny etapu strategia uczący oceny ugody przez pryzmat BATNA,
  czyli najlepszej alternatywy bez ugody, zamiast oceny intuicyjnej. Wykłada
  budowę widełek negocjacyjnych (kotwica, punkt równowagi, próg odejścia)
  zakotwiczonych w EV i profilu ryzyka ogona z prognozy M4, regułę decyzyjną
  PRZYJMIJ/NEGOCJUJ/ODRZUĆ, rolę czasu jako składnika BATNA, formę ugody
  sądowej wobec pozasądowej (art. 917 KC, 184 KPC) oraz sprzężenie z decyzją
  R4 i wariant delta dla sprawy ze Skarbem Państwa.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ⑥ — batna-i-ugoda: BATNA, widełki i decyzja PRZYJMIJ/NEGOCJUJ/ODRZUĆ

> Cel: nauczyć agenta oceny ugody **przez najlepszą alternatywę** (BATNA), a nie „na czucie" — oraz konstrukcji widełek negocjacyjnych zakotwiczonych w liczbach M4.

---

## 0. Teza dokumentu

Ugoda ma sens **tylko wtedy**, gdy jest lepsza od najlepszej alternatywy *bez* ugody. Tą alternatywą jest proces, a jego wartość to nie EV, lecz EV **skorygowane o ryzyko ogona i czas** (BATNA). Oceniać ofertę przeciwnika „czy to dużo?" to błąd — pyta się: „czy to więcej niż realnie warta jest alternatywa procesowa?".

---

## 1. BATNA — Best Alternative To Negotiated Agreement

```
BATNA = wartość najlepszej alternatywy, jeśli ugoda NIE dojdzie do skutku
      = wariant sądowy: EV (z M4) + profil ogona (R4) + czas + ryzyko nieegzekwowalności
```

BATNA przekłada cały profil M4 na **jedną wartość porównawczą**. Względem niej — i tylko niej — ocenia się ofertę przeciwnika.

```
Przykład BATNA:
  proces: EV −32 910 zł, p_ruina 25%, max_strata −125 400 zł, czas ~18 mies.
  → BATNA mówi: "alternatywa procesowa jest ujemna i ryzykowna"
  → każda ugoda lepsza niż −32 910 zł (z marginesem na ryzyko) bije proces
```

### Dlaczego BATNA, nie samo EV

EV mówi „średnio wygram X". Ale klient negocjuje przeciw **konkretnej ofercie**, nie przeciw średniej. BATNA daje punkt odniesienia: „tyle realnie warta alternatywa". Bez BATNA ocena oferty jest bezkotwiczna — „35 tys. to dużo czy mało?" nie ma sensu bez „mało/dużo **względem czego**".

---

## 2. Widełki ugodowe — trzy punkty

```
KOTWICA:          otwierające żądanie (zawyżone — punkt wyjścia do negocjacji)
PUNKT RÓWNOWAGI:  wartość sprawiedliwa dla obu stron (realna ugoda; ≈ EV skorygowane)
PRÓG ODEJŚCIA:    minimum — poniżej = brak ugody / powrót do sporu (≈ prog_ugodowy z M4)

Niezmiennik: kotwica ≥ punkt_równowagi ≥ próg_odejscia
```

```
                  oferta przeciwnika
                         │
      ODRZUĆ  ◀──────────┼──────────▶  PRZYJMIJ
                    │         │
            próg_odejscia  punkt_równowagi        kotwica
                    └─NEGOCJUJ─┘                   (otwarcie)
                  (kontrpropozycja = równowaga)
```

### Zasada kotwiczenia

Kotwica jest **świadomie zawyżona**, bo negocjacja przebiega w stronę środka: **kto otwiera nisko, ten kończy nisko**. Ale zbyt wysoka kotwica zrywa rozmowę (przeciwnik traci wiarę w dobrą wiarę) — margines ma być realistycznie powyżej równowagi, nie absurdalny.

---

## 3. Ocena oferty — reguła decyzyjna

```
PRZYJMIJ:  kwota ≥ punkt_równowagi  AND  ryzyko_ogona wysokie
           → ugoda bije proces; bierz, póki dają
NEGOCJUJ:  próg_odejscia < kwota < punkt_równowagi
           → kontrpropozycja = punkt_równowagi + uzasadnienie
ODRZUĆ:    kwota < próg_odejscia
           → powrót do sporu / eskalacja (BATNA lepsza niż oferta)
```

Każda decyzja wymaga **uzasadnienia** i — przy NEGOCJUJ — kontrpropozycji. Brak oferty operatora → `ocena_oferty = null` (NIE symuluj oceny nieistniejącej oferty).

---

## 4. Czas jako składnik BATNA

Wygrana za 3 lata warta mniej niż ugoda dziś:
- **koszt pieniądza w czasie** (kwota dziś > kwota za 3 lata),
- **ryzyko zmiany okoliczności** (przeciwnik może stać się niewypłacalny),
- **koszt zaangażowania** (czas klienta, stres, niepewność).

Czas to **składnik** BATNA, nie przypis. Prognoza M4 podaje szacowany czas postępowania — M5 wpisuje go do BATNA jako realny dyskontujący czynnik.

---

## 5. Forma ugody — sądowa vs. pozasądowa (art. 917 KC, art. 184 KPC)

```
Ugoda pozasądowa (art. 917 KC):   umowa cywilna; brak waloru egzekucyjnego z urzędu
Ugoda sądowa (art. 184, 223 KPC): tytuł egzekucyjny → klauzula wykonalna
```

Przy **ryzyku nieegzekwowalności** (przeciwnik bez majątku lub skłonny do uchylania się) forma sądowa jest przewagą — ugoda sądowa ma walor tytułu egzekucyjnego. Rekomendacja M5 powinna wskazywać formę, nie tylko kwotę.

---

## 6. Sprzężenie z R4 — ugoda operacjonalizuje decyzję ogona

```
M4 adnotacja "WYSOKI PRÓG RYZYKA OGONA" → M5 wzmacnia rekomendację ugody:
   próg PRZYJMIJ łagodniejszy (akceptuj niższą kwotę, byle uniknąć ogona)
```

M5 **nie odwraca** decyzji R4 — operacjonalizuje ją w konkretne widełki. Jeśli M4 powiedziało „ryzyko ruiny realne", M5 nie może rekomendować twardej walki — przekłada ostrzeżenie na progi negocjacyjne.

---

## 7. Delta — ugoda ze Skarbem Państwa (klasa E, stagnacja)

```
Stagnacja procesowa → strategia per skarga na przewlekłość:
  skarga (ustawa z 17.06.2004 o skardze na przewlekłość) vs. ponaglenie (art. 37 KPA)
  → co daje więcej (odszkodowanie art. 12 ustawy)
  ugoda ze Skarbem Państwa per art. 12 ust. 4 ustawy
```

---

## 8. Wzorzec i kontrprzykład

**Wzorzec (ocena przez BATNA):**
> Widełki 30k/40k/50k. BATNA: proces EV −32 910 zł, czas 18 mies., p_ruina 25%. Oferta przeciwnika 35 000 zł → mieści się między progiem (30k) a równowagą (40k) → **NEGOCJUJ**, kontrpropozycja 40 000 zł (forma sądowa — ryzyko nieegzekwowalności średnie). Uzasadnienie: oferta lepsza niż BATNA, ale poniżej wartości sprawiedliwej.

**Kontrprzykład (ocena „na czucie"):**
> „35 tysięcy to mało, walczmy." — bez BATNA. Tymczasem BATNA procesu jest **ujemna** (−33 tys.) i ryzykowna (25% szansy na −125 tys.). Odrzucenie 35 tys. „bo mało" to odrzucenie pewnej korzyści na rzecz ryzykownej straty. Błąd kosztujący klienta majątek.

---

## 9. Powiązania

- Moduł: [`../modules/danaco-mod-ugoda.md`](../modules/danaco-mod-ugoda.md) (M5)
- Prognoza (źródło EV/ogon/progu): [`prognoza-ilosciowa.md`](prognoza-ilosciowa.md) · Overview: [`strategia-overview.md`](strategia-overview.md)
- Podstawy: art. 98 KPC (koszty), art. 917 KC + 184 KPC (ugoda), ustawa 17.06.2004 (przewlekłość)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
