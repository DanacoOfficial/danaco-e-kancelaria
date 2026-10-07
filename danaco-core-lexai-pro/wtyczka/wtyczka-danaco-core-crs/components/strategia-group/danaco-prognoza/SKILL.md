---
name: danaco-prognoza
user-invocable: false
description: >-
  Komponent prognostyczny M4 etapu strategia: buduje trzy scenariusze procesowe (optymistyczny, bazowy, pesymistyczny) o sumie szans równej 1.0, liczy wartość oczekiwaną (EV) i — obligatoryjnie — profil ryzyka ogona (R4: max strata z kosztami przeciwnika z art. 98 KPC, prawdopodobieństwo ruiny, nieegzekwowalność). Wyznacza próg ugodowy skorygowany o ten profil, zasilający moduł ugody. Bramka 9 wymaga kompletnego profilu ogona — prognoza bez niego nie przechodzi, bo EV ukrywa ryzyko ruiny.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-prognoza

> Inwariant: **R4 — RYZYKO-OGONA** (obowiązkowy, nie opcjonalny) · art. 98 KPC (odpowiedzialność za wynik) · bramka **9**

---

## Identyfikator kanonalny

`danaco-prognoza`

---

## Rola

Komponent prognostyczny etapu strategia: buduje **trzy scenariusze** procesowe (optymistyczny / bazowy / pesymistyczny) z wartością oczekiwaną (EV), **obligatoryjnym profilem ryzyka ogona** (R4 — max strata, prawdopodobieństwo ruiny, koszty przeciwnika, nieegzekwowalność) i progiem ugodowym skorygowanym o ten profil, który zasila moduł ugody.

> **Jedno zdanie roli** rozwinięte: `danaco-prognoza` to **oś prognostyczna** strategii. Po wyborze linii (M3) odpowiada na dwa pytania: „ile ten spór realnie wart" (EV) i — ważniejsze — „ile stracimy, jeśli przegramy, i jak bardzo to prawdopodobne" (R4). Komponent istnieje, by **uodpornić rekomendację na pułapkę uśredniania**: pojedyncze EV zachęca do procesów wysokiego ryzyka sprzecznie z interesem klienta; profil ogona to koryguje.

---

## Etap i moduł

Etap: `danaco-strategia` | Moduł: `danaco-mod-prognoza` (M4 z M5) | Bramka: **9** (werdykt zbiorczy — prognoza kompletna)
Plik modułu: [`../../../stages/strategia/modules/danaco-mod-prognoza.md`](../../../stages/strategia/modules/danaco-mod-prognoza.md)

---

## Warunek aktywacji

**ZAWSZE** (bieg bazowy i delta). W delcie: ponowne przeliczenie scenariuszy i profilu ogona, gdy zapalnik zmienia szanse (klasa C — prognoza per zaskarżenie).

| Ścieżka | Aktywacja | Zakres |
|---|---|---|
| **BIEG BAZOWY** | ZAWSZE (po M3 trigger) | 3 scenariusze + EV + profil ogona (R4) + próg ugodowy |
| **DELTA** | ZAWSZE | ponowne przeliczenie szans i ogona; klasa C → prognoza per środek zaskarżenia |

---

## Wywołanie

`danaco-prognoza` jest skillem domenowym wywoływanym przez `danaco-agent-strategia` jako **czwarty** krok sekwencji (M4), po `danaco-trigger` (siła linii wiodącej → bazowa szansa scenariusza).

```
agent ── KROK M4 ──▶ danaco-prognoza
    READ  vault.case.koszty               (WPS, opłata sądowa, wynagrodzenie pełnomocnika — NIE recalc)
    READ  linia_wiodaca (z M3)            (siła linii → bazowa szansa)
    READ  kontrargumentacja (z M1)        (najgroźniejszy kontrargument → scenariusz pesymistyczny)
    READ  armata (z M2)                   (siła ofensywy → scenariusz optymistyczny)
    READ  danaco-tool-sprawa-projekcja    (projekcja wartości sprawy)
    BUILD 3 scenariusze (Σ szans = 1.0; wynik_pln per scenariusz, ujemny = strata)
    CALC  danaco-tool-prognoza            → EV
    BUILD profil ogona (R4): max_strata + p_ruina + koszty_ogon + ryzyko_nieegzekwowalnosci
    APPLY decyzja twarda: IF p_ruina > 30% AND max_strata > próg_klienta → adnotacja ogona
    CALC  prog_ugodowy (skorygowany o ogon) → zasila M5
    WRITE danaco-agent-vault(strategia).prognoza
    GATE  danaco-tool-gate-audyt (bramka 9)
```

---

## Wejście / Wyjście

### Wejście (READ)

| Źródło | Klucz | Po co |
|---|---|---|
| `vault.case` | `koszty` | WPS + opłata sądowa + wynagrodzenie pełnomocnika (READ, nie recalc) |
| `danaco-trigger` (M3) | `linia_wiodaca` | siła linii → bazowa szansa scenariusza |
| `danaco-contra` (M1) | `kontrargumentacja` | najgroźniejszy kontrargument → scenariusz pesymistyczny |
| `danaco-armata` (M2) | `armata` | siła ofensywy → scenariusz optymistyczny |
| operator | `próg_klienta` | opcjonalny; default 3 × EV |

### Wyjście (WRITE → `danaco-agent-vault`, sekcja `strategia`, klucz `prognoza`)

```
prognoza:
    scenariusze:     [ { wariant: opt|baz|pes, opis, p, wynik_pln } ]   # Σp = 1.0
    EV:              kwota
    ryzyko_ogona:    { max_strata, p_ruina, koszty_ogon }   # R4 obowiązkowy
    prog_ugodowy:    kwota skorygowana o ogon   # zasila M5
    adnotacja_ogona: "WYSOKI PRÓG RYZYKA OGONA — rekomendacja ugody" | null
```

### Zależności

- **W górę:** trigger (linia), contra (M1), armata (M2), case (koszty). Koszty są **odczytywane**, nie liczone ponownie — kalkulator kosztów należy do etapu case.
- **W dół:** `prog_ugodowy` + `ryzyko_ogona` + `adnotacja_ogona` → `danaco-ugoda` (widełki + BATNA). Prognoza jest też wkładem memorandum strategicznego (PDF, STAN 1).

---

## Zasady specyficzne

### Trzy scenariusze i pułapka EV

```
OPTYMISTYCZNY:  pełne uwzględnienie żądania / oddalenie powództwa przeciwnika
                szansa [%] + warunki konieczne + najważniejsze ryzyka
BAZOWY:         częściowe uwzględnienie / kompromis sądu
                szansa [%] + zakres prawdopodobnego rozstrzygnięcia
PESYMISTYCZNY:  oddalenie żądania / przegrana
                szansa [%] + konsekwencje kosztowe + ryzyko per strona

Σ szans = 1.0   (warunek twardy — walidator sprawdza)
EV = Σ (szansa_N × wartość_N) − ryzyko_kosztowe

UWAGA KRYTYCZNA: EV uśrednia ryzyko ogona DO ZERA → MUSI być uzupełnione o R4.
```

### R4 — RYZYKO-OGONA (obowiązkowy)

```
PROFIL RYZYKA RUINY:
    max_strata:    żądanie + koszty sądowe + koszty pełnomocnika przeciwnika (art. 98 KPC)
    p_ruina:       prawdopodobieństwo scenariusza pesymistycznego [%]
    kosztowy_rygor: IF zasada odpowiedzialności za wynik → koszty zastępstwa strony wygrywającej
    ryzyko_nieegzekwowalnosci: IF przeciwnik bez majątku → pustka egzekucyjna (wygrana na papierze)

FORMAT VAULT: { EV, max_strata, p_ruina, koszty_ogon }

DECYZJA TWARDA:
    IF p_ruina > 30% AND max_strata > próg_klienta:
        → OBLIGATORYJNA adnotacja: "WYSOKI PRÓG RYZYKA OGONA — rekomendacja ugody"
        → próg_klienta = parametr operatora LUB 3 × EV (default)

PRÓG UGODOWY (uwzględniający ogon):
    próg_min = EV − (dyskonto_ryzyka × p_ruina × max_strata)
    NIE samo „minimum akceptowalne" — minimum SKORYGOWANE o ryzyko ogona
```

### Reguły brzegowe

1. **Σp = 1.0 bezwzględnie.** Scenariusze, których szanse nie sumują się do 1.0 = błąd kalkulacji EV. Walidator to sprawdza.
2. **max_strata zawiera koszty przeciwnika (art. 98 KPC).** Najczęstszy błąd: liczyć tylko własne żądanie. Strata przy przegranej = żądanie + opłaty + **zastępstwo procesowe przeciwnika**.
3. **Nieegzekwowalność = wygrana na papierze.** Przeciwnik bez majątku — nawet scenariusz optymistyczny może być bezwartościowy. Zaznacz w warunkach scenariusza.
4. **EV dodatni ≠ „idź do sądu".** Decyzja twarda R4 może rekomendować ugodę mimo dodatniego EV — i to jest poprawne.

---

## Metodyka (learning) — jak myśleć jak prawnik na tym etapie

> **EV jest narzędziem księgowego, nie obrońcy.** Klient nie gra w nieskończoną liczbę procesów, w których średnia się wyrówna — gra **w ten jeden**. Dlatego ważniejsze od „ile średnio wygram" jest „ile stracę, jak przegram, i jak bardzo to prawdopodobne". R4 zmusza system do wypowiedzenia tej prawdy na głos.

**Wzorzec rozumowania (kiedy EV kłamie).** Sprawa: żądanie 100 000 zł, szansa wygranej 70%.
- Naiwne EV: 0.7 × 100 000 = +70 000. „Idź do sądu."
- Profil ogona R4: scenariusz pesymistyczny (p_ruina = 30%) → max_strata = 100 000 (oddalone żądanie nie wpływa, ale jeśli to my pozwani) **+ koszty sądowe + zastępstwo przeciwnika** ≈ −180 000. Próg_klienta = 150 000.
- Decyzja twarda: `p_ruina 30% > 30%`? — graniczne; `max_strata 180k > 150k`? TAK → adnotacja „WYSOKI PRÓG RYZYKA OGONA".

→ Mimo dodatniego EV racjonalny doradca rekomenduje ugodę: jedna przegrana rujnuje klienta, a on nie zagra dziesięć razy, by się odkuć.

**Kontrprzykład.** Podać operatorowi samo EV = +70 000 bez `max_strata` i `p_ruina`. Operator widzi „opłaca się" i idzie do sądu — a przy 30% szansie ruiny to hazard cudzym majątkiem. **Brak profilu ogona = FAIL bramki 9, bo prognoza bez ogona wprowadza w błąd.**

---

## Powiązania

- Moduł: [`../../../stages/strategia/modules/danaco-mod-prognoza.md`](../../../stages/strategia/modules/danaco-mod-prognoza.md)
- Kontrakt wywołania: [`contract.md`](contract.md)
- Etap: [`../../../stages/strategia/SKILL.md`](../../../stages/strategia/SKILL.md) · Kontrakt etapu: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md) (sekcja 3, M4)
- Poprzedni: [`../danaco-trigger/SKILL.md`](../danaco-trigger/SKILL.md) · Następny: [`../danaco-ugoda/SKILL.md`](../danaco-ugoda/SKILL.md) (próg_ugodowy → widełki)
- Bramka: [`../../../orchestrator/gate-system.md`](../../../orchestrator/gate-system.md) (bramka 9)
- Learning: [`../../../stages/strategia/learning/prognoza-ilosciowa.md`](../../../stages/strategia/learning/prognoza-ilosciowa.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
