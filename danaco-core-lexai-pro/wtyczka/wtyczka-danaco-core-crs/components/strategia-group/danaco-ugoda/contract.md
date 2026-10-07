---
name: danaco-ugoda-contract
description: >-
  Kontrakt wywołania komponentu danaco-ugoda — moduł M5 (z M5) etapu danaco-strategia.
  Wyznacza widełki negocjacyjne (kotwica/punkt równowagi/próg odejścia) na bazie EV
  i profilu ogona prognozy oraz określa BATNA jako wartość procesową skorygowaną
  o ryzyko i czas. Wywołujący: danaco-agent-strategia (skill domenowy, krok M5). Bramka
  własna: brak (operator decyduje o przyjęciu/odrzuceniu). Inwariant: BATNA, próg
  skorygowany o ogon (R4), art. 98 KPC, art. 917 KC + art. 184 KPC.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania komponentu `danaco-ugoda`

> Kontrakt **WYWOŁANIA komponentu**. Etapowy: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md).

---

## 2. Warunek aktywacji — BIEG BAZOWY i DELTA

```
BIEG BAZOWY:
    AKTYWACJA: ZAWSZE (po M4 prognoza).
    WARUNEK WEJŚCIA: prognoza (M4): EV + ryzyko_ogona + prog_ugodowy + adnotacja_ogona.

DELTA:
    AKTYWACJA: ZAWSZE.
    ZADANIE: re-ocena widełek po recalc prognozy (nowe EV/ogon → nowe progi).
    Klasa E (stagnacja procesowa):
        skarga (ustawa 17.06.2004 o przewlekłości) vs. ponaglenie (art. 37 KPA) → co daje więcej;
        prognoza: szansa uwzględnienia skargi + odszkodowanie (art. 12 ustawy);
        ugoda ze Skarbem Państwa per art. 12 ust. 4.
    Wynik: KORYGUJ (nowe widełki) lub UZUPEŁNIJ (ocena nowej oferty).
```

---

## 3. Kontrakt I/O

### WEJŚCIE (READ)

| Źródło | Klucz | Wymagalność |
|---|---|---|
| `danaco-prognoza` (M4) | `prognoza` (EV, ryzyko_ogona, prog_ugodowy, adnotacja_ogona) | **wymagane** (baza widełek) |
| `vault.case` | `koszty` | wymagane (wariant sądowy BATNA) |
| operator | `oferta_kwota` | opcjonalne (przedmiot oceny) |

### WYJŚCIE (WRITE → `danaco-agent-vault`, sekcja `strategia`, klucz `ugoda`)

```
ugoda: {
    widelki: { kotwica, rownowaga, prog_odejscia },   # kotwica ≥ rownowaga ≥ prog_odejscia
    batna:   "proces: EV …, p_ruina …%, czas …",
    ocena_oferty: "PRZYJMIJ|NEGOCJUJ|ODRZUĆ + uzasadnienie + kontrpropozycja" | null
}
```

---

## 4. Bramki per-modułowe

| Bramka | Warunek | Status |
|---|---|---|
| **—** | operator decyduje o przyjęciu/odrzuceniu; moduł dostarcza widełki + BATNA + rekomendację | brak bramki audytowej. IF brak oferty operatora → `ocena_oferty = null` (NIE symuluje oceny) |

> Komponent nie ma bramki PASS/FAIL — decyzja ugodowa należy do operatora. Walidacja spójności widełek (kotwica ≥ rownowaga ≥ prog_odejscia; prog_odejscia spięty z prog_ugodowy M4) odbywa się w ramach syntezy bramki 9 etapu (M3/M4).

---

## 5. Narzędzia

| Narzędzie | Tryb | Cel |
|---|---|---|
| `danaco-tool-ugoda` | ANALIZA | widełki + BATNA + ocena oferty |
| `danaco-tool-prognoza` | READ | wartości z M4 (EV, ryzyko_ogona, prog_ugodowy) |

---

## 6. Zależności

```
W GÓRĘ:  prognoza (M4) + case (koszty)
W DÓŁ:   produkt końcowy strategii (M5) → memorandum strategiczne (PDF, STAN 1) + decyzja operatora
         NIE czytana przez sad (oś ugodowa poza WEJŚCIEM A do PETL)
SPRZĘŻENIE: adnotacja_ogona (R4) wzmacnia rekomendację ugody — M5 operacjonalizuje, nie odwraca R4
```

---

## 7. Błędy i przypadki brzegowe

| Sytuacja | Reakcja |
|---|---|
| Brak `oferta_kwota` | `ocena_oferty = null` (NIE symuluje oceny) |
| Kotwica < równowaga lub równowaga < próg_odejscia | błąd porządku widełek — korekta |
| prog_odejscia niespójny z prog_ugodowy (M4) | błąd — widełki muszą wynikać z liczb prognozy |
| Ryzyko nieegzekwowalności (przeciwnik bez majątku) | rekomenduj formę **sądową** ugody (tytuł egzekucyjny, art. 184 KPC) |
| BATNA bez składnika czasu | niedoszacowanie — wygrana odległa w czasie warta mniej |
| Wysoka `adnotacja_ogona` + oferta ≥ równowaga | wzmocniona rekomendacja PRZYJMIJ |

---

## 8. Powiązania

- SKILL: [`SKILL.md`](SKILL.md) · Moduł: [`../../../stages/strategia/modules/danaco-mod-ugoda.md`](../../../stages/strategia/modules/danaco-mod-ugoda.md)
- Kontrakt etapu: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md)
- Poprzedni: [`../danaco-prognoza/contract.md`](../danaco-prognoza/contract.md)
- Delta klasy E: [`../../delta-group/danaco-event/contract.md`](../../delta-group/danaco-event/contract.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
