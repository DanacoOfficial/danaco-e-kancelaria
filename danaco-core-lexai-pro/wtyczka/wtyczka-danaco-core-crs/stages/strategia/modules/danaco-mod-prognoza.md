---
name: danaco-mod-prognoza
description: >-
  Specyfikacja modułu M4 etapu strategia budującego trzy scenariusze
  procesowe z wartością oczekiwaną EV oraz obligatoryjnym profilem ryzyka
  ogona R4 (max_strata, p_ruina, koszty_ogon) uwzględniającym koszty
  przeciwnika z art. 98 KPC. Opisuje wyliczanie scenariuszy sumujących się
  do 1,0, twardą decyzję o rekomendacji ugody przy wysokim progu ryzyka,
  wyliczenie progu ugodowego skorygowanego o ogon, dane wejściowe i
  wyjściowe modułu, warunki bramki 9 oraz wariant delta przy środku
  zaskarżenia.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — danaco-mod-prognoza (Prognoza procesowa — 3 scenariusze + EV + ryzyko ogona)

> Inwariant: **R4 — RYZYKO-OGONA** (obowiązkowy, nie opcjonalny) · art. 98 KPC · bramka **9**

---

## Przynależność

Etap: `danaco-strategia` | Sekwencja: **M4 z M5** | Bramka: **9** (werdykt zbiorczy — prognoza kompletna)

Czwarty moduł — **oś prognostyczna**. Po wyborze linii (M3) trzeba odpowiedzieć: ile ten spór realnie wart i — co ważniejsze — **ile stracimy, jeśli przegramy**. M4 wytwarza wartość oczekiwaną *i* profil ryzyka ogona, który zasila ugodę (M5).

---

## Cel

Zbudować trzy scenariusze z wartością oczekiwaną (EV), **obligatoryjny profil ryzyka ogona** (R4) i próg ugodowy uwzględniający ten profil.

---

## Warunek aktywacji

**ZAWSZE** (bieg bazowy i delta). W delta: ponowne przeliczenie scenariuszy i profilu ogona, gdy zapalnik zmienia szanse (klasa C — prognoza per zaskarżenie).

---

## Metodyka — trzy scenariusze i pułapka EV

```
SCENARIUSZ OPTYMISTYCZNY:  pełne uwzględnienie żądania / oddalenie powództwa przeciwnika
    szansa [%] + warunki konieczne + najważniejsze ryzyka
SCENARIUSZ BAZOWY:         częściowe uwzględnienie / kompromis sądu
    szansa [%] + zakres prawdopodobnego rozstrzygnięcia
SCENARIUSZ PESYMISTYCZNY:  oddalenie żądania / przegrana
    szansa [%] + konsekwencje kosztowe + ryzyko per strona

Σ szans = 1.0   (warunek twardy)

EV = Σ (szansa_N × wartość_N) − ryzyko_kosztowe

UWAGA KRYTYCZNA: EV uśrednia ryzyko ogona DO ZERA → MUSI być uzupełnione o R4.
```

---

## R4 — RYZYKO-OGONA (obowiązkowy)

```
PROFIL RYZYKA RUINY:
    max_strata:    maksymalna strata przy scenariuszu pesymistycznym
                   = żądanie + koszty sądowe + koszty pełnomocnika przeciwnika (art. 98 KPC)
    p_ruina:       prawdopodobieństwo scenariusza pesymistycznego [%]
    kosztowy_rygor: IF zasada odpowiedzialności za wynik → koszty zastępstwa strony wygrywającej
    ryzyko_nieegzekwowalnosci: IF strona przeciwna bez majątku → pustka egzekucyjna (wygrana na papierze)

FORMAT W VAULT:
    {EV: [kwota], max_strata: [kwota], p_ruina: [%], koszty_ogon: [kwota]}

OCENA STRATEGICZNA (decyzja twarda):
    IF p_ruina > 30% AND max_strata > próg_klienta:
        → OBLIGATORYJNA adnotacja: "WYSOKI PRÓG RYZYKA OGONA — rekomendacja ugody"
        → próg_klienta = parametr operatora (jeśli podany) LUB 3 × EV (default)

UZASADNIENIE: pojedyncze EV zachęca do procesów wysokiego ryzyka SPRZECZNIE z interesem klienta;
              profil ogona koryguje optymizm EV o realny profil maksymalnych strat.
```

### Próg ugodowy (uwzględniający ogon)

```
próg_min = EV − (dyskonto_ryzyka × p_ruina × max_strata)
           NIE samo "minimum akceptowalne" — minimum SKORYGOWANE o ryzyko ogona
```

---

## Skille (bieg bazowy) — instrukcja krok po kroku

1. Wczytaj koszty z `vault.case.koszty` (READ — WPS, opłata sądowa, wynagrodzenie pełnomocnika) i wartość sprawy z `danaco-tool-sprawa-projekcja`.
2. Zbuduj trzy scenariusze z szansami (Σ = 1.0) i wartością per scenariusz (wynik_pln — ujemny = strata).
3. Policz EV przez `danaco-tool-prognoza`.
4. **Obligatoryjnie** zbuduj profil ogona: `max_strata` (scenariusz pesymistyczny + art. 98 KPC), `p_ruina`, `koszty_ogon`, ryzyko nieegzekwowalności.
5. Zastosuj decyzję twardą: IF `p_ruina > 30% AND max_strata > próg_klienta` → adnotacja „WYSOKI PRÓG RYZYKA OGONA — rekomendacja ugody".
6. Wylicz `prog_ugodowy` (skorygowany o ogon) — zasila M5.

---

## Skille (delta) — weryfikacja per moduł

```
ZAWSZE: ponowne przeliczenie szans scenariuszy + profilu ogona wobec nowych faktów (R4 ponownie).
Klasa C (niekorzystny wyrok): prognoza per zaskarżenie:
    utrzymanie wyroku / zmiana / uchylenie i przekazanie
    czas postępowania II instancji + ryzyko kosztowe II instancji
    interes klienta = czas × koszty × szansa wygranej
Wynik: KORYGUJ (nowe szanse/ogon) lub DODATKOWY (prognoza per środek zaskarżenia).
```

---

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-prognoza` | ANALIZA | EV + profil ryzyka ogona (R4) |
| `danaco-tool-sprawa-projekcja` | READ | projekcja wartości sprawy (do scenariuszy) |
| `danaco-tool-gate-audyt` | bramka 9 | werdykt zbiorczy — prognoza kompletna |

---

## Dane wejściowe modułu

```
vault.case.koszty            — WPS + opłata sądowa + wynagrodzenie pełnomocnika (READ, bez ponownego przeliczania)
linia_wiodaca (z M3)         — siła linii → bazowa szansa scenariusza
kontrargumentacja (z M1)     — najgroźniejszy kontrargument → scenariusz pesymistyczny
armata (z M2)                — siła ofensywy → scenariusz optymistyczny
parametr operatora: próg_klienta (opcjonalny; default 3 × EV)
```

---

## Dane wyjściowe modułu

```
danaco-agent-vault (strategia).prognoza:
    scenariusze:    [{wariant: opt|baz|pes, opis, p, wynik_pln}]   (Σp = 1.0)
    EV:             kwota
    ryzyko_ogona:   {max_strata, p_ruina, koszty_ogon}   ← R4 obowiązkowy
    prog_ugodowy:   kwota skorygowana o ogon   ← zasila M5
    adnotacja_ogona: "WYSOKI PRÓG RYZYKA OGONA — rekomendacja ugody" | null
```

---

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| **9** | 3 scenariusze; Σp = 1.0; `ryzyko_ogona` kompletne (max_strata, p_ruina, koszty_ogon); decyzja twarda zastosowana | **NIGDY POMINIĘTA** — R4 obowiązkowy; prognoza bez profilu ogona = FAIL |

---

## Uwagi implementacyjne

- **Σp = 1.0 bezwzględnie.** Scenariusze, których szanse nie sumują się do 1.0 = błąd kalkulacji EV. Walidator to sprawdza.
- **max_strata zawiera koszty przeciwnika (art. 98 KPC).** Najczęstszy błąd: liczyć tylko własne żądanie. Strata przy przegranej = żądanie + opłaty + **zastępstwo procesowe przeciwnika**.
- **Nieegzekwowalność = wygrana na papierze.** Jeśli przeciwnik bez majątku — nawet wygrana scenariuszu optymistycznego może być bezwartościowa. Zaznacz to w warunkach scenariusza.
- **EV dodatni ≠ „idź do sądu".** Decyzja twarda R4 może rekomendować ugodę mimo dodatniego EV — i to jest poprawne. Patrz learning poniżej.

> **Jak myśleć jak prawnik na tym etapie:** EV jest narzędziem księgowego, nie obrońcy. Klient nie gra w nieskończoną liczbę procesów, w których średnia się wyrówna — gra **w ten jeden**. Dlatego ważniejsze od „ile średnio wygram" jest „ile stracę, jak przegram, i jak bardzo to prawdopodobne". R4 zmusza system do wypowiedzenia tej prawdy na głos.

---

## Powiązania

- Etap: [`../SKILL.md`](../SKILL.md) · Kontrakt M4: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md) (sekcja 3, M4)
- Poprzedni: [`danaco-mod-trigger.md`](danaco-mod-trigger.md) · Następny: [`danaco-mod-ugoda.md`](danaco-mod-ugoda.md) (próg_ugodowy → widełki)
- Learning: [`../learning/prognoza-ilosciowa.md`](../learning/prognoza-ilosciowa.md)
- Vault: [`../vault-schema.md`](../vault-schema.md) (`prognoza`)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
