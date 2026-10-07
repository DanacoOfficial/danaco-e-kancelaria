---
name: danaco-flow
user-invocable: false
description: >-
  Komponent M5 etapu ratio (subsumpcja): buduje warstwę twórczą argumentów nieoczywistych ponad subsumpcją klasyczną — klauzule generalne, lex specialis ukryta, synteza międzygałęziowa, wykładnia prokonstytucyjna i proeuropejska, argumenty logiczne. Każdy argument ma oparcie (most P5: norma + autorytet) i ocenę podatności na kontrargument, a selekcja wskazuje argumenty decydujące. Wynik wzmacnia i osłania kotwice wiodące oraz zasila strategię, pod kontrolą bramek 7 (spójność) i 8 (wierność).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-flow

> Komponent **M5** etapu `danaco-ratio` — warstwa **twórcza** ponad subsumpcją klasyczną.
> Buduje argumenty, których strona przeciwna **nie przewidzi**: klauzule generalne, lex
> specialis ukryta, synteza międzygałęziowa, wykładnia prokonstytucyjna/proeuropejska,
> argumenty logiczne. Każdy argument musi mieć **oparcie (most P5)** — argument bez
> oparcia to retoryka, nie prawo (bramka 8). Sprawę wygrywa argument, którego przeciwnik
> nie wziął pod uwagę, a sąd uznał za trafny.

---

## Identyfikator kanoniczny

`danaco-flow`

## Rola

Zbudować warstwę argumentów **ponad** subsumpcją klasyczną (M4) — nieoczywistych,
osadzonych w źródle (most P5), z oceną podatności na kontrargument — wzmacniających
i osłaniających kotwice wiodące.

## Etap i moduł

Etap: `danaco-ratio` · Moduł: `danaco-mod-argumentacja` (**M5 z 6 — ostatni moduł etapu**).
Po M4 (argumenty nieoczywiste wzmacniają i osłaniają kotwice wiodące).

## Warunek aktywacji

- **bieg bazowy:** **ZAWSZE** po M4 — warstwa twórcza domyka etap ratio.
- **delta:** **WARUNKOWY** — nowy materiał otwiera nowy argument (np. nowelizacja →
  wykładnia celowościowa) → `UZUPEŁNIJ`; argument z biegu bazowego stracił oparcie
  (orzeczenie zmienione, R9) → `KORYGUJ`.

## Wywołanie

Delegowany przez orchestratora / `danaco-agent-ratio` z kontraktem `kontrakt_etap`, po M4.
Zgodnie z zasadą workflow może być prowadzony **równolegle** do subsumpcji klasycznej
(odrębne wątki agenta); wyniki obu warstw orchestrator scala dla pełnego pokrycia.

## Wejście / Wyjście

**Wejście (READ):**
```
M4: vault.ratio.subsumpcja[]        (kotwice wiodące do wzmocnienia)
M1: vault.ratio.podstawy_prawne[]   M2: orzecznictwo[]   M3: zgodnosc_konst (jeśli aktywny)
vault.akta: narracja przeciwnika    (by argument był nieoczywisty *dla niego*)
```

**Wyjście (WRITE → vault.ratio.argumentacja_niezbo[]):**
```
per argument: { typ, tresc, oparcie (most P5: norma + autorytet), podatnosc_na_kontr }
decydujace[] + rezerwa_uzasadnienie   (selekcja — bramka przejścia)
→ wzmacnia ogniwa linii wiodących (kandydaci_linia)
```

**Zależności:** wejście z M4 (+ M1/M2/M3, akta); wyjście wzmacnia `kandydaci_linia`
i zasila strategię (DanacoContra/DanacoArmata czytają argumenty + podatność).

---

## Metodyka (learning)

### Sprawę wygrywa argument, którego druga strona nie przewidziała

Subsumpcja klasyczna (M4) buduje trzon na oczywistych podstawach. Sprawy rozstrzygają się
jednak często na argumentach **nieoczywistych** — których przeciwnik nie wziął pod uwagę,
a sąd uznaje za trafne. M5 nie zastępuje M4; wzmacnia ją i zabezpiecza, otwierając drogi
tam, gdzie droga główna może zostać zamknięta. Wymaga dyscypliny: argument nieoczywisty
musi być **prawniczo poprawny i zakotwiczony w źródle** — nie efektowny, lecz pusty.

### Pięć rejestrów argumentacji nieoczywistej

```
1. KLAUZULE GENERALNE
   art. 5 KC — zasady współżycia społecznego, nadużycie prawa podmiotowego, dobra wiara;
   uzasadnione oczekiwania (art. 2 Konstytucji — ochrona zaufania)
   → stosuj IN CONCRETO: przełóż abstrakt na fakty sprawy (nie powołuj abstrakcyjnie)

2. LEX SPECIALIS UKRYTA
   normy szczególne pomijane przez przeciwnika (wymagają lex-szukaj);
   często przesądzają wynik — przeciwnik buduje na lex generalis

3. SYNTEZA MIĘDZYGAŁĘZIOWA
   prawo pracy ↔ cywilne · cywilne ↔ administracyjne · cywilne ↔ karne (prejudykat)
   argument z jednej gałęzi wzmacnia tezę w drugiej

4. WYKŁADNIA PROKONSTYTUCYJNA I PROEUROPEJSKA
   art. 91 Konstytucji (pierwszeństwo umowy ratyfikowanej / prawa UE);
   wykładnia zgodna z Konstytucją i z prawem UE; wykładnia celowościowa (ratio legis)

5. ARGUMENTY LOGICZNE
   a contrario · a maiori ad minus · a fortiori · a simili (analogia legis / iuris)
```

### Zasada mostu (P5) obowiązuje także tu

Każdy argument nieoczywisty musi mieć **oparcie**: WSKAZUJE NORMĘ + POPIERA AUTORYTETEM
(norma + orzeczenie/doktryna). Argument bez oparcia jest retoryką, nie prawem — bramka 8 FAIL.

### Selekcja jest bramką, nie wolumen

Liczba propozycji to **podłoga przeciw lenistwu**, nie miara jakości. Po zebraniu propozycji
**wskazujesz te, które realnie zmieniają wynik** (`decydujace`), uzasadniasz każdą i wyjaśniasz,
czemu reszta to `rezerwa_uzasadnienie`. Wiele argumentów bez wskazania nośnych = praca
niedokończona; kilka celnych z uzasadnieniem przechodzi.

### Ocena podatności na kontrargument

Każdy argument twórczy oznaczamy `podatnosc_na_kontr` (niska/średnia/wysoka). Argument
o wysokiej podatności bywa pułapką (przeciwnik obróci go przeciw nam) — to **ostrzeżenie**
dla strategii (DanacoContra/DanacoArmata), nie powód do automatycznego usunięcia.

---

## Schemat

```
        M4 kotwice (klasyka) ──┐
                               ├─► M5 ARGUMENTACJA NIEOCZYWISTA
   klauzule gen. / lex spec.   │     każdy argument: { typ, treść, oparcie(most P5), podatność }
   synteza / wykładnia / logika┘     ▼
                                  selekcja: decydujace[] + rezerwa_uzasadnienie
                                     ▼
                                  kandydaci_linia (wzmocnienie ogniw linii wiodącej)
```

---

## Instrukcje krok-po-kroku

### Tryb bazowy

1. Per teza wiodąca → poszukaj **klauzul generalnych** (art. 5 KC, art. 2 Konstytucji);
   stosuj in concreto (przełóż na fakty sprawy).
2. `danaco-tool-lex-szukaj` → **lex specialis ukryta** (normy pomijane przez przeciwnika).
3. Zbuduj **syntezy międzygałęziowe** (argument z innej gałęzi wzmacnia tezę).
4. **Wykładnia** prokonstytucyjna/proeuropejska + celowościowa (ratio legis).
5. **Argumenty logiczne** (a contrario / a maiori / a fortiori / a simili).
6. Per argument → **oparcie (most P5)** + `danaco-tool-lex-wzmocnij`; oceń `podatnosc_na_kontr`.
7. **Selekcja:** wskaż `decydujace[]` (realnie zmieniające wynik) + `rezerwa_uzasadnienie`.
8. Cytaty → `danaco-tool-lex-wiernosc` (bramka 8); `gate-audyt(ktore=[7,8])`.

### Tryb delta

- Nowy materiał otwiera nowy argument (nowelizacja → wykładnia celowościowa) → `UZUPEŁNIJ`.
- Argument z biegu bazowego stracił oparcie (orzeczenie zmienione — R9) → `KORYGUJ`.

---

## Narzędzia

| Narzędzie | Wywołanie | Cel w komponencie |
|---|---|---|
| `danaco-tool-lex-szukaj` | per argument | lex specialis ukryta, orzecznictwo wspierające |
| `danaco-tool-lex-wzmocnij` | per argument | most: norma + autorytet |
| `danaco-tool-lex-komentarz` | per klauzula | teza doktrynalna (klauzule generalne) |
| `danaco-tool-lex-wiernosc` | per cytat | bramka 8 — wierność |
| `danaco-tool-gate-audyt` | `ktore=[7,8]` | bramki 7 (spójność), 8 (wierność) |

---

## Bramki jakości

| Bramka | Warunek | Waga | Gdy FAIL |
|---|---|---|---|
| 7 — spójność | argument spójny z grafem i kotwicami | Wysoka | Retry |
| 8 — wierność | most P5 kompletny (oparcie: norma + autorytet) | Wysoka | Retry |

---

## Reguły specyficzne i reguły brzegowe

- Argument bez oparcia (sama retoryka) = bramka 8 FAIL — **nie zapisywać jako „nieoczywisty"**.
- Klauzulę generalną stosuj **in concreto** — przełóż abstrakt na fakty sprawy.
- `podatnosc_na_kontr: wysoka` to **ostrzeżenie** dla strategii, nie powód do usunięcia.
- M5 **nie tworzy** nowych kotwic klasycznych (to M4) — wzmacnia i osłania istniejące.
- Wolumen bez selekcji nie przechodzi — bramką przejścia jest **trafność wyboru**.

## Pułapki (kontrprzykłady)

- ❌ „Sąd uzna, bo to słuszne" bez normy i orzeczenia → retoryka, bramka 8 FAIL.
- ❌ Powołanie art. 5 KC abstrakcyjnie, bez odniesienia do faktów → klauzula bez konkretyzacji.
- ❌ 20 argumentów, ale żadnego wskazanego jako nośny → praca niedokończona (selekcja).
- ❌ Usunięcie mocnego argumentu tylko dlatego, że ma wysoką podatność → to ostrzeżenie, nie wyrok.

## Zakazy bezwzględne

- Argument nieoczywisty bez zakotwiczenia w źródle (cytat z pamięci).
- Klauzula generalna powołana abstrakcyjnie, bez zastosowania do faktów.
- Zaliczanie pracy objętością bez wskazania (i uzasadnienia) argumentów decydujących.
- Zakończenie bez zapisu `argumentacja_niezbo[]` i wpisu do `danaco-log`.

---

## Powiązania

- Kontrakt wywołania: [`contract.md`](contract.md)
- Moduł etapu: [`../../../stages/ratio/modules/danaco-mod-argumentacja.md`](../../../stages/ratio/modules/danaco-mod-argumentacja.md)
- Poprzedni komponent (M4 KEYSTONE): [`../danaco-subsumpcja/SKILL.md`](../danaco-subsumpcja/SKILL.md)
- Skill etapu: [`../../../stages/ratio/SKILL.md`](../../../stages/ratio/SKILL.md)
- Konsument: `../../strategia-group/` (DanacoContra/DanacoArmata — argumenty + podatność)
- Learning: `../../../stages/ratio/learning/argumentacja-tworcza.md` · `../../../stages/ratio/learning/hierarchia-zrodel.md`
- Rejestr komponentów: [`../../registry.md`](../../registry.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
