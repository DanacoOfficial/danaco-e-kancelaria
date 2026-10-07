---
name: danaco-ugoda
user-invocable: false
description: >-
  Komponent ugodowy M5 etapu strategia — domknięcie pętli strategii. Wyznacza widełki negocjacyjne (kotwica, punkt równowagi, próg odejścia) na bazie EV i profilu ogona z prognozy (M4), określa BATNA jako wartość procesową skorygowaną o ryzyko i czas (art. 98 KPC, art. 917 KC, art. 184 KPC) i — gdy operator poda ofertę — ocenia ją (PRZYJMIJ, NEGOCJUJ, ODRZUĆ) z uzasadnieniem i kontrpropozycją. Nie ma bramki audytowej: dostarcza widełki, BATNA i rekomendację, a decyzję o ugodzie podejmuje operator.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-ugoda

> Inwariant: **BATNA** · próg ugodowy skorygowany o ogon (R4) · art. 98 KPC (koszty) · art. 917 KC + art. 184 KPC (ugoda) · bramka **—** (operator decyduje)

---

## Identyfikator kanonalny

`danaco-ugoda`

---

## Rola

Komponent ugodowy etapu strategia: wyznacza **widełki negocjacyjne** (kotwica / punkt równowagi / próg odejścia) na bazie EV i profilu ogona z prognozy (M4), określa **BATNA** (najlepszą alternatywę bez ugody = wartość procesowa skorygowana o ryzyko i czas) i — jeśli operator wskazał ofertę — ocenia ją (PRZYJMIJ / NEGOCJUJ / ODRZUĆ) z uzasadnieniem i kontrpropozycją.

> **Jedno zdanie roli** rozwinięte: `danaco-ugoda` to **oś ugodowa** i zarazem domknięcie pętli strategii. Prognoza (M4) powiedziała, ile spór wart i jak duże ryzyko; M5 przekłada to na **konkretne liczby negocjacyjne** i decyzję: walczyć czy się ułożyć. Komponent nie podejmuje decyzji za operatora — **dostarcza widełki, BATNA i rekomendację**, operator decyduje o przyjęciu/odrzuceniu.

---

## Etap i moduł

Etap: `danaco-strategia` | Moduł: `danaco-mod-ugoda` (M5 z M5) | Bramka: **—** (operator decyduje o przyjęciu/odrzuceniu)
Plik modułu: [`../../../stages/strategia/modules/danaco-mod-ugoda.md`](../../../stages/strategia/modules/danaco-mod-ugoda.md)

---

## Warunek aktywacji

**ZAWSZE** (bieg bazowy). W delcie: ponowna ocena widełek po przeliczeniu prognozy; klasa E (stagnacja) — ugoda ze Skarbem Państwa per art. 12 ust. 4 ustawy o przewlekłości.

| Ścieżka | Aktywacja | Zakres |
|---|---|---|
| **BIEG BAZOWY** | ZAWSZE (po M4 prognoza) | widełki + BATNA + ocena oferty (jeśli operator podał kwotę) |
| **DELTA** | ZAWSZE | ponowna ocena widełek po nowym EV/ogonie; klasa E → ugoda ze Skarbem Państwa |

---

## Wywołanie

`danaco-ugoda` jest skillem domenowym wywoływanym przez `danaco-agent-strategia` jako **piąty i ostatni** krok sekwencji (M5), po `danaco-prognoza` (EV + ogon → widełki).

```
agent ── KROK M5 ──▶ danaco-ugoda
    READ  prognoza (z M4): EV, ryzyko_ogona{max_strata,p_ruina,koszty_ogon}, prog_ugodowy, adnotacja_ogona
    READ  vault.case.koszty                  (do BATNA — wariant sądowy)
    READ  operator: oferta_kwota             (opcjonalna)
    BUILD widełki: { prog_odejscia ≈ prog_ugodowy, rownowaga ≈ EV skorygowany, kotwica zawyżona }
    BUILD BATNA: scenariusz procesowy (czas + koszty + ryzyko per M4) = wartość porównawcza
    IF oferta_kwota:
        EVAL PRZYJMIJ | NEGOCJUJ | ODRZUĆ + uzasadnienie + kontrpropozycja
    SPRZĘŻENIE R4: IF adnotacja_ogona → rekomendacja ugody wzmocniona (próg PRZYJMIJ łagodniejszy)
    WRITE danaco-agent-vault(strategia).ugoda
    (brak bramki audytowej — decyzja należy do operatora)
```

---

## Wejście / Wyjście

### Wejście (READ)

| Źródło | Klucz | Po co |
|---|---|---|
| `danaco-prognoza` (M4) | `prognoza` | EV, ryzyko_ogona, prog_ugodowy, adnotacja_ogona — baza widełek |
| `vault.case` | `koszty` | koszty procesu → wariant sądowy BATNA |
| operator | `oferta_kwota` | opcjonalna — przedmiot oceny PRZYJMIJ/NEGOCJUJ/ODRZUĆ |

### Wyjście (WRITE → `danaco-agent-vault`, sekcja `strategia`, klucz `ugoda`)

```
ugoda:
    widelki:      { kotwica, rownowaga, prog_odejscia }   # kotwica ≥ rownowaga ≥ prog_odejscia
    batna:        "proces: EV …, p_ruina …%, czas …"   (wartość porównawcza)
    ocena_oferty: "PRZYJMIJ|NEGOCJUJ|ODRZUĆ + uzasadnienie + kontrpropozycja" | null
```

### Zależności

- **W górę:** prognoza (M4) — EV, ogon, prog_ugodowy; case (koszty). Bez prognozy widełki nie mają liczbowej podstawy.
- **W dół:** `ugoda` jest **końcowym** produktem strategii (M5). Zasila memorandum strategiczne (PDF, STAN 1) i decyzję operatora. Nie jest czytana przez sad.

---

## Zasady specyficzne

### Widełki, BATNA i kotwiczenie

```
WIDEŁKI (3 punkty per wartość EV z M4):
    KOTWICA:         otwierające żądanie ugodowe (zawyżone — punkt wyjścia)
    PUNKT RÓWNOWAGI: wartość sprawiedliwa dla obu stron (realna ugoda)
    PRÓG ODEJŚCIA:   minimum — poniżej = brak ugody / powrót do sporu sądowego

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

```
                  oferta przeciwnika
                         │
      ODRZUĆ  ◀──────────┼──────────▶  PRZYJMIJ
                    │         │
            próg_odejscia  punkt_równowagi
                    └─NEGOCJUJ─┘
                  (kontrpropozycja = równowaga)
```

### Reguły brzegowe

1. **Kotwica zawyżona, ale wiarygodna.** Zbyt wysoka kotwica zrywa negocjację (przeciwnik traci wiarę w dobrą wiarę). Margines: realistycznie powyżej równowagi, nie absurdalnie. **Kto otwiera nisko, ten kończy nisko.**
2. **Próg odejścia spięty z prog_ugodowy (M4).** Niespójność progu odejścia z prognozą = błąd — widełki muszą wynikać z liczb, nie z intuicji.
3. **BATNA uwzględnia CZAS.** Wygrana za 3 lata warta mniej niż ugoda dziś (koszt pieniądza w czasie, ryzyko zmiany okoliczności). Czas to składnik BATNA, nie przypis.
4. **Ugoda sądowa vs. pozasądowa (art. 917 KC, art. 184 KPC).** Ugoda sądowa ma walor tytułu egzekucyjnego — przy ryzyku nieegzekwowalności to argument za formą sądową. Zaznacz formę w rekomendacji.
5. **Sprzężenie z R4.** Wysoka adnotacja ogona z M4 = silniejsza rekomendacja ugody. M5 **nie odwraca** decyzji R4, lecz ją operacjonalizuje w widełki.

---

## Metodyka (learning) — jak myśleć jak prawnik na tym etapie

> **Ugoda ma sens tylko wtedy, gdy jest lepsza od najlepszej alternatywy bez ugody.** EV mówi „średnio wygram X" — ale klient nie negocjuje przeciw średniej, negocjuje przeciw **konkretnej ofercie**. BATNA przekłada cały profil M4 (EV + max_strata + p_ruina + czas) na **jedną wartość porównawczą**: „tyle realnie warta jest alternatywa procesowa". Dopiero względem niej oferta przeciwnika ma sens lub go nie ma.

**Wzorzec rozumowania (ocena oferty).** Prognoza M4: EV = 70 000, p_ruina = 30%, max_strata = 180 000, czas procesu ≈ 3 lata. Przeciwnik oferuje 55 000.
- BATNA (proces): EV 70 000, ale skorygowane o ogon i czas: `70 000 − (dyskonto × 0.30 × 180 000) − koszt 3 lat` ≈ realna wartość ~40 000.
- Widełki: prog_odejscia ≈ 38 000, równowaga ≈ 55 000, kotwica ≈ 75 000.
- Oferta 55 000 = punkt równowagi, a ryzyko ogona wysokie → **PRZYJMIJ** (lekko: można spróbować NEGOCJUJ do kotwicy, ale 55k bije BATNA ~40k).

→ Mimo EV = 70 000 oferta 55 000 jest **lepsza niż realna BATNA**, bo proces niesie ryzyko ruiny i 3 lata zwłoki.

**Kontrprzykład.** Odrzucić ofertę 55 000, „bo EV mówi 70 000". To porównanie oferty ze **średnią**, nie z **alternatywą skorygowaną o ryzyko**. Klient gra w ten jeden proces — 30% szansy straty 180 000 czyni „średnią" 70 000 iluzoryczną. **BATNA, nie EV, jest właściwym punktem odniesienia oferty.**

---

## Powiązania

- Moduł: [`../../../stages/strategia/modules/danaco-mod-ugoda.md`](../../../stages/strategia/modules/danaco-mod-ugoda.md)
- Kontrakt wywołania: [`contract.md`](contract.md)
- Etap: [`../../../stages/strategia/SKILL.md`](../../../stages/strategia/SKILL.md) · Kontrakt etapu: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md) (sekcja 3, M5)
- Poprzedni: [`../danaco-prognoza/SKILL.md`](../danaco-prognoza/SKILL.md) (EV + ogon → widełki)
- Delta klasy E (stagnacja): [`../../delta-group/danaco-event/SKILL.md`](../../delta-group/danaco-event/SKILL.md) · egzekucja/nieegzekwowalność: [`../../delta-group/danaco-egzekucja/SKILL.md`](../../delta-group/danaco-egzekucja/SKILL.md)
- Learning: [`../../../stages/strategia/learning/batna-i-ugoda.md`](../../../stages/strategia/learning/batna-i-ugoda.md) · [`../../../stages/strategia/learning/prognoza-ilosciowa.md`](../../../stages/strategia/learning/prognoza-ilosciowa.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
