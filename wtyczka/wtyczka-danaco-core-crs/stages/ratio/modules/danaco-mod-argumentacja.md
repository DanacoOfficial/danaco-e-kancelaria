---
name: danaco-mod-argumentacja
description: >-
  Moduł wykonawczy M5 etapu ratio budujący warstwę argumentów ponad
  subsumpcją klasyczną — takich, których strona przeciwna nie przewidzi.
  Opisuje pięć rejestrów argumentacji nieoczywistej (klauzule generalne, lex
  specialis ukryta, synteza międzygałęziowa, wykładnia prokonstytucyjna i
  proeuropejska, argumenty logiczne), wymóg oparcia argumentu na moście P5
  oraz ocenę podatności na kontrargument. Definiuje dane wejściowe/wyjściowe,
  narzędzia, bramki 7 i 8 oraz zasady weryfikacji delta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — Argumentacja nieoczywista (warstwa twórcza)

## Przynależność

Etap: `danaco-ratio` | Sekwencja: **M5 z 6** | Aktywacja: **ZAWSZE**

## Cel

Zbudować warstwę argumentów **ponad** subsumpcją klasyczną — takich, których strona
przeciwna nie przewidzi i nie przygotuje odpowiedzi. Wynik: `vault.ratio.argumentacja_niezbo[]`.

## Warunek aktywacji

ZAWSZE (po M4 — argumenty nieoczywiste wzmacniają i osłaniają kotwice wiodące).

## Metodyka prawnicza (learning)

Argumentacja nieoczywista to **nie opis przepisu**, lecz argument zdolny *zaskoczyć*.
Pięć rejestrów:

```
1. KLAUZULE GENERALNE
   art. 5 KC — zasady współżycia społecznego, nadużycie prawa podmiotowego
   dobra wiara; uzasadnione oczekiwania (art. 2 Konstytucji — ochrona zaufania)

2. LEX SPECIALIS UKRYTA
   normy szczególne pomijane przez stronę przeciwną (wymagają lex-szukaj);
   często przesądzają wynik — przeciwnik buduje na lex generalis

3. SYNTEZA MIĘDZYGAŁĘZIOWA
   prawo pracy ↔ cywilne · cywilne ↔ administracyjne · cywilne ↔ karne (prejudykat)
   argument z jednej gałęzi wzmacnia tezę w drugiej

4. WYKŁADNIA PROKONSTYTUCYJNA I PROEUROPEJSKA
   art. 91 Konstytucji (pierwszeństwo umowy ratyfikowanej / prawa UE);
   wykładnia zgodna z Konstytucją i z prawem UE; wykładnia celowościowa (ratio legis)

5. ARGUMENTY LOGICZNE
   a contrario (z przeciwieństwa) · a maiori ad minus (z większego na mniejsze)
   · a fortiori (tym bardziej) · a simili (analogia legis / iuris)
```

**Zasada mostu (P5) obowiązuje także tu.** Każdy argument nieoczywisty musi mieć
**oparcie**: WSKAZUJE NORMĘ + POPIERA AUTORYTETEM (norma + orzeczenie/doktryna). Argument
bez oparcia jest retoryką, nie prawem — bramka 8 FAIL.

**Ocena podatności na kontrargument.** Każdy argument twórczy oznaczamy `podatnosc_na_kontr`
(niska/średnia/wysoka) — argument o wysokiej podatności bywa pułapką (przeciwnik obróci go
przeciw nam). To dane dla strategii (DanacoContra/DanacoArmata).

## Schemat

```
        M4 kotwice (klasyka) ──┐
                               ├─► M5 ARGUMENTACJA NIEOCZYWISTA
   klauzule gen. / lex spec.   │     każdy argument: {typ, treść, oparcie(most), podatność}
   synteza / wykładnia / logika┘     ▼
                                  kandydaci_linia (wzmocnienie ogniw linii wiodącej)
```

## Skille (bieg bazowy)

1. Per teza wiodąca → poszukaj klauzul generalnych mających zastosowanie (art. 5 KC, art. 2
   Konstytucji).
2. `danaco-tool-lex-szukaj` → lex specialis ukryta (normy pomijane przez przeciwnika).
3. Zbuduj syntezy międzygałęziowe (gdzie argument z innej gałęzi wzmacnia tezę).
4. Wykładnia prokonstytucyjna/proeuropejska + celowościowa (ratio legis).
5. Argumenty logiczne (a contrario / a maiori / a fortiori / a simili).
6. Per argument → **oparcie (most P5)** + `danaco-tool-lex-wzmocnij`; oceń `podatnosc_na_kontr`.
7. Cytaty → `danaco-tool-lex-wiernosc` (bramka 8).

## Skille (delta) — weryfikacja per moduł

- Czy nowy materiał otwiera nowy argument nieoczywisty (np. nowelizacja → wykładnia
  celowościowa) → `UZUPEŁNIJ`.
- Czy argument z biegu bazowego nie stracił oparcia (orzeczenie zmienione — R9)? → `KORYGUJ`.

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-lex-szukaj` | per argument | lex specialis ukryta, orzecznictwo wspierające |
| `danaco-tool-lex-wzmocnij` | per argument | most: norma + autorytet |
| `danaco-tool-lex-komentarz` | per klauzula | teza doktrynalna (klauzule generalne) |
| `danaco-tool-lex-wiernosc` | per cytat | bramka 8 — wierność |
| `danaco-tool-gate-audyt` | `ktore=[7,8]` | bramki 7 (spójność), 8 (wierność) |

## Dane wejściowe modułu

`vault.ratio.subsumpcja[]` (M4) · `podstawy_prawne[]` · `orzecznictwo[]` · `zgodnosc_konst`
(jeśli aktywny) · `vault.akta` (narracja przeciwnika — by argument był nieoczywisty *dla niego*).

## Dane wyjściowe modułu

`vault.ratio.argumentacja_niezbo[]`: per argument `{typ, tresc, oparcie[], podatnosc_na_kontr}`.
Wzmacnia ogniwa linii wiodących (`kandydaci_linia`).

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| 7 (spójność) | argument spójny z grafem i kotwicami | nie |
| 8 (wierność) | most P5 kompletny (oparcie: norma + autorytet) | nie |

## Uwagi implementacyjne

- Argument bez oparcia (sama retoryka) = bramka 8 FAIL — nie zapisywać jako „nieoczywisty".
- `podatnosc_na_kontr: wysoka` to ostrzeżenie dla strategii, nie powód do usunięcia.
- M5 nie tworzy nowych kotwic klasycznych (to M4) — wzmacnia i osłania istniejące.

## Powiązania

- Poprzedni: [`danaco-mod-subsumpcja.md`](danaco-mod-subsumpcja.md) (ostatni moduł etapu)
- Learning: [`../learning/argumentacja-tworcza.md`](../learning/argumentacja-tworcza.md) · [`../learning/hierarchia-zrodel.md`](../learning/hierarchia-zrodel.md)
- Kontrakt: [`../../../contracts/danaco-contract-ratio.md`](../../../contracts/danaco-contract-ratio.md) (M5)
- Konsument: `../../strategia/` (DanacoContra/DanacoArmata czytają argumenty + podatność)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
