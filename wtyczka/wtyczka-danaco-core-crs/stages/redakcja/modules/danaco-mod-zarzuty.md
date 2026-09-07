---
name: danaco-mod-zarzuty
description: >-
  Warunkowy moduł M3 etapu redakcja (danaco-mod-zarzuty), aktywny wyłącznie dla środków zaskarżenia: budowa zarzutów w formacie trójelementowym (norma naruszona, sposób naruszenia, cytat z zaskarżonego orzeczenia — R3 pinpoint-adwersaryjny) z wykazaniem wpływu na wynik, ułożonych w obligatoryjnej hierarchii wg macierzy reżim-podstawa (KPC, KPK, PPSA). Zawiera worked example przekładu schematu zarzutu z vault w petitum i akapit uzasadnienia z domkniętym mostem. Bramka 5, krytyczna.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — Zarzuty zaskarżeniowe (danaco-mod-zarzuty) [WARUNKOWY]

> Kontrakt: [`contracts/danaco-contract-redakcja.md`](../../../contracts/danaco-contract-redakcja.md) M3 · Learning: [`../learning/zarzuty-zaskarżeniowe.md`](../learning/zarzuty-zaskarżeniowe.md)

## Przynależność

Etap: `danaco-redakcja` | Sekwencja: **M3 z 6** | Bramka: **5** (zarzuty — KRYTYCZNA/Wysoka) | **[WARUNKOWY]**

## Cel

Skonstruować zarzuty zaskarżeniowe w **formacie 3-elementowym** z **cytatem z zaskarżonego
orzeczenia** (R3 PINPOINT-ADWERSARYJNY) i ułożyć je w **obligatoryjnej hierarchii** per reżim
(macierz reżim × podstawa — P6).

## Warunek aktywacji

```
WARUNKOWY: pismo = ŚRODEK ZASKARŻENIA
           (apelacja / zażalenie / skarga kasacyjna / skarga do WSA lub NSA)
JEŚLI NIEAKTYWNY → moduł POMINIĘTY, bramka 5 POMINIĘTA z jawną adnotacją (NIE symuluje PASS)
```

## Metodyka — dlaczego cytat z zaskarżonego jest sercem zarzutu

Zarzut zaskarżeniowy twierdzi, że **sąd się pomylił**. Bez **dowodu pomyłki — verbatim cytatu z
uzasadnienia** — zarzut jest gołosłowny i strona przeciwna obali go jednym zdaniem: „tego sąd nie
stwierdził / cytat wyrwany z kontekstu". R3 PINPOINT-ADWERSARYJNY wymaga, by każdy zarzut wskazywał
**dokładne miejsce** w zaskarżonym orzeczeniu (str./akapit) i przytaczał je **dosłownie**. Zarzut
bez pinpointu jest **procesowo bezbronny**.

## MACIERZ REŻIM × PODSTAWA ZASKARŻENIA (P6)

```
REŻIM CYWILNY (KPC):
    art. 368 § 1 KPC — wymogi apelacji + art. 369 KPC (termin 2 tygodnie od doręczenia uzasadnienia)
    Podstawy (art. 368 § 1 pkt 2 KPC w zw. z art. 386 § 2):
      1. NIEWAŻNOŚĆ POSTĘPOWANIA (art. 379 KPC) — ZAWSZE PIERWSZA, badana z urzędu
         bezwzględna — powołanie choćby incydentalne = wystarczające
      2. NARUSZENIE PRAWA MATERIALNEGO:
         błędna wykładnia: sąd rozumie przepis inaczej niż wynika z treści
         błędne zastosowanie: sąd stosuje przepis do stanu, który go nie obejmuje
      3. NARUSZENIE PRAWA PROCESOWEGO + TEST KAUZALNOŚCI (wpływ na wynik)
         nie każde uchybienie = podstawa; musi mieć wpływ na rozstrzygnięcie
      4. BŁĄD W USTALENIACH FAKTYCZNYCH: sprzeczność z treścią zebranego materiału

REŻIM KARNY (KPK):
    art. 438 KPK — względne + art. 439 KPK — bezwzględne (ZAWSZE NA PIERWSZYM MIEJSCU)
      art. 439 KPK: bezwzględne przyczyny odwoławcze (np. nienależyta obsada sądu)
      art. 438 pkt 1: naruszenie prawa materialnego (gdy fakty ustalone trafnie)
      art. 438 pkt 2: naruszenie przepisów postępowania + test wpływu
      art. 438 pkt 3: błąd w ustaleniach faktycznych → nieprawidłowy wyrok
      art. 438 pkt 4: rażąca niewspółmierność kary (zarzut wymiaru)

REŻIM ADMINISTRACYJNY / SĄDOWOADMINISTRACYJNY (PPSA):
    art. 174 PPSA — podstawy skargi kasacyjnej do NSA:
      pkt 1: naruszenie prawa materialnego (błędna wykładnia / niewłaściwe zastosowanie)
      pkt 2: naruszenie przepisów postępowania — jeśli mogło istotnie wpłynąć na wynik
    art. 145 § 1 PPSA — skarga na decyzję / postanowienie (do WSA):
      pkt 1a: naruszenie prawa materialnego z wpływem na wynik
      pkt 1b: naruszenie procedury z wpływem na wynik
      pkt 1c: naruszenie dające podstawę wznowienia postępowania administracyjnego
```

## FORMAT 3-ELEMENTOWY ZARZUTU + CYTAT Z ZASKARŻONEGO

```
① NORMA NARUSZONA:
    precyzyjny przepis (art./§/pkt/zdanie — bez skrótów, bez parafraz)
    WSKAZUJE_NORMĘ: przepis + brzmienie + wersja temporalna (jak w M2)

② SPOSÓB NARUSZENIA:
    "[Sąd / organ] naruszył art. [X] przez [błędną wykładnię / niezastosowanie /
     zastosowanie mimo braku przesłanek / pominięcie bez uzasadnienia]"

③ CYTAT Z ZASKARŻONEGO (R3 — PINPOINT-ADWERSARYJNY):
    verbatim fragment wyroku / uzasadnienia wykazujący naruszenie
    FORMAT: "[Sąd] stwierdził/orzekł: «[verbatim]» — uzasadnienie str. [X], akapit [Y]"
    ZASADA: brak pinpointu = zarzut PROCESOWO BEZBRONNY
            (str. przeciwna: "tego nie stwierdzono / wyrwane z kontekstu")

+ WPŁYW NA WYNIK:
    "Naruszenie miało istotny/bezpośredni wpływ na wynik sprawy, albowiem
     [gdyby nie naruszenie, wynik byłby X]"
```

## HIERARCHIA ZARZUTÓW (obligatoryjna kolejność w piśmie)

| Reżim | Kolejność |
|---|---|
| KPC | nieważność (art. 379) → prawo materialne → prawo procesowe → fakty |
| KPK | art. 439 (bezwzględne) → 438 pkt 1 → pkt 2 → pkt 3 → pkt 4 |
| PPSA | art. 174 pkt 1 (prawo materialne) → pkt 2 (procedura z testem wpływu) |

> **Dlaczego ta kolejność.** Nieważność i bezwzględne przyczyny odwoławcze sąd bada **z urzędu** i
> mają skutek najdalej idący (uchylenie niezależnie od reszty) — dlatego idą pierwsze. Prawo
> materialne przed procesowym, bo gdy fakty ustalono trafnie, błąd materialny prowadzi wprost do
> zmiany wyroku, a procesowy wymaga jeszcze testu wpływu. Fakty na końcu, bo są najtrudniejsze do
> podważenia (swobodna ocena dowodów — art. 233 KPC).

## WORKED EXAMPLE — transformacja schematu zarzutu w pełny zarzut z prozą (przed/po)

Zarzut zaskarżeniowy też podlega transformacji: vault dostarcza **schemat** (norma + sposób + cytat +
wpływ jako pola), redakcja rozpisuje go w **petitum zarzutu** (zwięzłe, lecz pełne) oraz **akapit
uzasadnienia zarzutu** z domkniętym mostem. Dane przykładowe; cytat zaskarżonego weryfikowany 1:1.

### PRZED — schemat zarzutu z vault (telegram)

```jsonc
vault.redakcja.zarzuty.zarzuty[0] = {
  norma_naruszona: "art. 233 § 1 KPC",
  sposob: "ocena dowolna — ustalenie oparte tylko na zeznaniach świadka X",
  cytat_zaskarzonego: { verbatim: "Sąd dał wiarę zeznaniom świadka X w całości", str: 7, akapit: 2 },
  wplyw: "od terminu wydania rzeczy zależała zasadność roszczenia o karę umowną"
}
```

### PO — zarzut w petitum + akapit uzasadnienia (poziom elitarny)

> *(w petitum apelacji — sekcja E pisma, zwięźle, lecz kompletnie)*
> 1. naruszenie przepisów postępowania, tj. art. 233 § 1 k.p.c., przez dokonanie oceny materiału
>    dowodowego w sposób dowolny, a nie swobodny, polegające na oparciu ustalenia o terminie wydania
>    rzeczy wyłącznie na zeznaniach świadka X, z pominięciem dokumentu przewozowego (k. […]), co miało
>    istotny wpływ na wynik sprawy, albowiem od terminu wydania rzeczy zależała zasadność roszczenia
>    o karę umowną;
>
> *(w uzasadnieniu apelacji — rozpisany akapit z mostem)*
> Sąd pierwszej instancji ustalił termin wydania rzeczy, opierając się wyłącznie na zeznaniach świadka
> X, czemu dał wyraz w uzasadnieniu, stwierdzając wprost: „Sąd dał wiarę zeznaniom świadka X w całości"
> (uzasadnienie, s. 7, akapit 2). Tymczasem zgodnie z art. 233 § 1 k.p.c. sąd ocenia wiarygodność i moc
> dowodów według własnego przekonania, na podstawie wszechstronnego rozważenia zebranego materiału.
> Ocena dokonana z pominięciem dowodu przeciwnego — dokumentu przewozowego (k. […]) — i bez wyjaśnienia,
> dlaczego odmówiono mu znaczenia, wykracza poza granice swobodnej oceny i przybiera postać oceny
> dowolnej. Uchybienie to miało istotny wpływ na treść rozstrzygnięcia, ponieważ od terminu wydania
> rzeczy zależała ocena zasadności roszczenia o karę umowną — a więc sama podstawa zaskarżonego
> rozstrzygnięcia.

**Co zaszło:** cztery pola schematu (`norma / sposob / cytat / wplyw`) stały się: (1) numerowanym
zarzutem w petitum — gdzie numeracja jest dozwolona (wyliczenie zarzutów) — oraz (2) **ciągłym
akapitem uzasadnienia** z mostem: norma (art. 233 § 1) → cytat adwersaryjny z pinpointem (R3) →
subsumpcja (ocena dowolna, nie swobodna) → wpływ na wynik. Pole `wplyw` nie zostało wklejone — zostało
rozpisane jako domknięcie mostu, bo zarzut procesowy bez wykazania wpływu jest niedokończony.

## Skille (bieg bazowy)

```
1. danaco-tool-lex-szukaj(READ)     → podstawy zaskarżenia per reżim (368/438/174/145)
2. danaco-tool-lex-pakiet(READ)     → pakiet zaskarżeniowy (orzecznictwo per podstawa)
3. ZBUDUJ zarzuty: ① norma + ② sposób + ③ cytat z zaskarżonego (verbatim + pinpoint) + wpływ
4. UŁÓŻ w hierarchii per reżim (nieważność/bezwzględne PIERWSZE)
5. danaco-tool-lex-wiernosc(READ)   → cytat normy 1:1 + cytat zaskarżonego (pinpoint zgodny)
6. danaco-tool-gate-audyt(bramka 5) → format 3-elem. + cytat + pinpoint + hierarchia + wpływ
```

## Skille (delta) — weryfikacja per moduł

```
delta-M3: jeśli zapalnik = WYROK NIEKORZYSTNY (klasa C) → moduł AKTYWNY: pełny zestaw zarzutów
  per zaskarżone orzeczenie. Jeśli pismo delta nie jest środkiem zaskarżenia → POMINIĘTY.
```

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-lex-szukaj` | READ | podstawy zaskarżenia per reżim |
| `danaco-tool-lex-pakiet` | READ | pakiet zaskarżeniowy (orzecznictwo per podstawa) |
| `danaco-tool-lex-wiernosc` | READ | cytat normy 1:1 + cytat zaskarżonego |
| `danaco-tool-gate-audyt` | bramka 5 | format, cytat, pinpoint, hierarchia, wpływ |

## Dane wejściowe modułu

Zaskarżone orzeczenie (treść uzasadnienia z `vault.akta` lub akt) · `vault.case.reżim_procesowy`
(wybór macierzy) · `vault.ratio` (norma naruszona).

## Dane wyjściowe modułu

```
vault.redakcja.zarzuty = {
  aktywny: true,
  rezim: "KPC | KPK | PPSA",
  zarzuty: [{ norma_naruszona, sposob, cytat_zaskarzonego: {verbatim, str, akapit}, wplyw }],
  hierarchia_zachowana: true
}
```

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| **5** | Każdy zarzut: format 3-elem. + cytat z zaskarżonego (verbatim+pinpoint) + wpływ + hierarchia | **POMINIĘTA** gdy pismo NIE jest środkiem zaskarżenia: „bramka 5 POMINIĘTA — pismo nie jest środkiem zaskarżenia" |

## Uwagi implementacyjne

- **Zarzut bez cytatu i pinpointu = ZARZUT_BEZ_PINPOINTU = bramka 5 FAIL.**
- POMINIĘTA × bramka KRYTYCZNA: tu bramka 5 jest KRYTYCZNA/Wysoka — POMINIĘTA legalna (nie flaga),
  bo brak zarzutów to **stan naturalny** dla pism niezaskarżeniowych.
- Termin zaskarżenia (art. 369 KPC / odpowiedniki) weryfikowany bramką 1 (M6/finał) — nie tu.
- Pułapka: zarzut procesowy bez testu wpływu na wynik = niekompletny (sąd uzna za bezskuteczny).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
