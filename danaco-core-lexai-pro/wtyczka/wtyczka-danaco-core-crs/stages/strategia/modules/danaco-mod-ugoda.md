---
name: danaco-mod-ugoda
description: >-
  Specyfikacja modułu M5, ostatniego modułu etapu strategia, wyznaczającego
  widełki ugodowe na bazie EV i profilu ryzyka ogona z prognozy M4. Opisuje
  konstrukcję trzech punktów widełek (kotwica, punkt równowagi, próg
  odejścia), wyliczenie BATNA jako wartości porównawczej wariantu sądowego,
  regułę oceny oferty operatora PRZYJMIJ/NEGOCJUJ/ODRZUĆ z kontrpropozycją,
  wybór formy ugody sądowej lub pozasądowej, sprzężenie z decyzją R4 oraz
  wariant delta dla ugody ze Skarbem Państwa przy stagnacji.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — danaco-mod-ugoda (Analiza ugodowa — widełki + BATNA + ocena oferty)

> Inwariant: BATNA · próg ugodowy skorygowany o ogon (R4) · art. 98 KPC · art. 917 KC (ugoda)

---

## Przynależność

Etap: `danaco-strategia` | Sekwencja: **M5 z M5** | Bramka: **—** (operator decyduje o przyjęciu/odrzuceniu)

Piąty i ostatni moduł strategii — **oś ugodowa**. Domyka pętlę: prognoza (M4) powiedziała, ile spór wart i jak duże ryzyko; M5 przekłada to na **konkretne widełki negocjacyjne** i decyzję: walczyć czy się ułożyć.

---

## Cel

Wyznaczyć widełki ugodowe na bazie EV i profilu ogona z M4, określić BATNA i — jeśli operator wskazał ofertę — ocenić ją (PRZYJMIJ / NEGOCJUJ / ODRZUĆ).

---

## Warunek aktywacji

**ZAWSZE** (bieg bazowy). W delta: ponowna ocena widełek po przeliczeniu prognozy; klasa E (stagnacja) — ugoda ze Skarbem Państwa per art. 12 ust. 4 ustawy o przewlekłości.

---

## Metodyka — widełki, BATNA i kotwiczenie

```
WIDEŁKI UGODOWE (3 punkty per wartość EV z M4):
    KOTWICA:          otwierające żądanie ugodowe (zawyżone — punkt wyjścia do negocjacji)
    PUNKT RÓWNOWAGI:  wartość sprawiedliwa dla obu stron (realna ugoda)
    PRÓG ODEJŚCIA:    minimum — poniżej = brak ugody / powrót do sporu sądowego

BATNA — Best Alternative To Negotiated Agreement:
    co dzieje się, jeśli ugoda NIE dojdzie do skutku?
    wariant sądowy: czas (szacowany) + koszty + ryzyko per scenariusz (z M4)
    porównanie: ugoda vs. proces → rekomendacja per profil ryzyka klienta

OCENA OFERTY (jeśli operator wskazał kwotę):
    PRZYJMIJ:  kwota ≥ punkt_równowagi  AND  ryzyko_ogona wysokie
    NEGOCJUJ:  próg_odejscia < kwota < punkt_równowagi → kontrpropozycja = punkt_równowagi
    ODRZUĆ:    kwota < próg_odejscia → powrót do sporu / eskalacja
    + uzasadnienie + propozycja kontrpropozycji
```

> **Metodyka BATNA:** ugoda ma sens tylko wtedy, gdy jest lepsza od najlepszej alternatywy *bez* ugody. Jeśli BATNA (proces) daje wyższą wartość **skorygowaną o ryzyko ogona** niż oferta — odrzucamy. Jeśli niższą — przyjmujemy lub negocjujemy. Kotwica jest świadomie zawyżona, bo negocjacja przebiega w stronę środka — **kto otwiera nisko, ten kończy nisko**.

### Dlaczego BATNA, a nie samo EV

EV mówi „średnio wygram X". Ale klient nie negocjuje przeciw średniej — negocjuje przeciw **konkretnej ofercie**. BATNA przekłada cały profil M4 (EV + max_strata + p_ruina + czas) na **jedną wartość porównawczą**: „tyle realnie warta jest alternatywa procesowa po uwzględnieniu ryzyka i czasu". Dopiero względem niej oferta przeciwnika ma sens lub go nie ma.

```
                  oferta przeciwnika
                         │
      ODRZUĆ  ◀──────────┼──────────▶  PRZYJMIJ
                    │         │
            próg_odejscia  punkt_równowagi
                    └─NEGOCJUJ─┘
                  (kontrpropozycja = równowaga)
```

---

## Skille (bieg bazowy) — instrukcja krok po kroku

1. Wczytaj z M4: EV, `ryzyko_ogona` (max_strata, p_ruina, koszty_ogon), `prog_ugodowy`.
2. Wyznacz trzy punkty widełek: `prog_odejscia` (≈ prog_ugodowy), `rownowaga` (≈ EV skorygowany), `kotwica` (zawyżona o margines negocjacyjny).
3. Zbuduj BATNA: scenariusz procesowy (czas + koszty + ryzyko per M4) jako wartość porównawcza.
4. Jeśli operator podał ofertę — zastosuj regułę PRZYJMIJ/NEGOCJUJ/ODRZUĆ + uzasadnienie + kontrpropozycja.
5. Sprzęgnij z R4: jeśli M4 dało adnotację „WYSOKI PRÓG RYZYKA OGONA" → rekomendacja ugody wzmocniona (próg PRZYJMIJ łagodniejszy).

---

## Skille (delta) — weryfikacja per moduł

```
ZAWSZE: ponowna ocena widełek po przeliczeniu prognozy (nowe EV/ogon → nowe progi).
Klasa E (stagnacja procesowa):
    skarga (ustawa 17.06.2004 o skardze na przewlekłość) vs. ponaglenie (art. 37 KPA) → co daje więcej
    prognoza: szansa na uwzględnienie skargi + odszkodowanie (art. 12 ustawy)
    ugoda ze Skarbem Państwa per art. 12 ust. 4
Wynik: KORYGUJ (nowe widełki) lub UZUPEŁNIJ (ocena nowej oferty).
```

---

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-ugoda` | ANALIZA | widełki + BATNA + ocena oferty |
| `danaco-tool-prognoza` | READ | wartości z M4 (EV, ryzyko_ogona, prog_ugodowy) |

---

## Dane wejściowe modułu

```
prognoza (z M4):  EV, ryzyko_ogona {max_strata, p_ruina, koszty_ogon}, prog_ugodowy, adnotacja_ogona
vault.case.koszty: koszty procesu (do BATNA — wariant sądowy)
parametr operatora: oferta_kwota (opcjonalna)
```

---

## Dane wyjściowe modułu

```
danaco-agent-vault (strategia).ugoda:
    widelki:       {kotwica, rownowaga, prog_odejscia}   (kotwica ≥ rownowaga ≥ prog_odejscia)
    batna:         "proces: EV …, p_ruina …%, czas …" (wartość porównawcza)
    ocena_oferty:  "PRZYJMIJ|NEGOCJUJ|ODRZUĆ + uzasadnienie + kontrpropozycja" | null
```

---

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| **—** | operator decyduje o przyjęciu/odrzuceniu; moduł dostarcza widełki + BATNA + rekomendację | jeśli brak oferty operatora → `ocena_oferty = null` (NIE symuluje oceny) |

---

## Uwagi implementacyjne

- **Kotwica zawyżona, ale wiarygodna.** Zbyt wysoka kotwica zrywa negocjację (przeciwnik traci wiarę w dobrą wiarę). Margines: realistycznie powyżej równowagi, nie absurdalnie.
- **Próg odejścia spięty z prog_ugodowy (M4).** Niespójność progu odejścia z prognozą = błąd — widełki muszą wynikać z liczb, nie z intuicji.
- **BATNA uwzględnia CZAS.** Wygrana za 3 lata warta mniej niż ugoda dziś (koszt pieniądza w czasie, ryzyko zmiany okoliczności). Czas to składnik BATNA, nie przypis.
- **Ugoda sądowa vs. pozasądowa (art. 917 KC, art. 184 KPC).** Ugoda sądowa ma walor tytułu egzekucyjnego — przy ryzyku nieegzekwowalności to argument za formą sądową. Zaznacz formę w rekomendacji.
- **Sprzężenie z R4:** wysoka adnotacja ogona z M4 = silniejsza rekomendacja ugody. M5 nie odwraca decyzji R4, lecz ją operacjonalizuje w widełki.

---

## Powiązania

- Etap: [`../SKILL.md`](../SKILL.md) · Kontrakt M5: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md) (sekcja 3, M5)
- Poprzedni: [`danaco-mod-prognoza.md`](danaco-mod-prognoza.md) (EV + ogon → widełki)
- Learning: [`../learning/batna-i-ugoda.md`](../learning/batna-i-ugoda.md) · [`../learning/prognoza-ilosciowa.md`](../learning/prognoza-ilosciowa.md)
- Vault: [`../vault-schema.md`](../vault-schema.md) (`ugoda`)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
