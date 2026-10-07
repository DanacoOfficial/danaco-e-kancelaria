---
name: danaco-mod-jezyk
description: >-
  Moduł M2 etapu redakcja (danaco-mod-jezyk), rdzeń transformacyjny: przekuwa schematyczny materiał vault (kotwice subsumpcyjne, pary norma-autorytet) w pełne akapity wywodu według ośmiu zasad Legal Style, buduje most argumentacyjny P5 (ustala, wskazuje normę, popiera autorytetem, kwalifikuje, wnioskuje), eliminuje hedging i podnosi tekst do poziomu elitarnego mikroredakcji pięciopoziomowej. Zawiera pełny worked example transformacji kotwicy w akapit z antycypacją kontrargumentu. Bramka 6.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — Warstwa językowa (danaco-mod-jezyk)

> Kontrakt: [`contracts/danaco-contract-redakcja.md`](../../../contracts/danaco-contract-redakcja.md) M2 · Learning: [`../learning/most-argumentacyjny.md`](../learning/most-argumentacyjny.md), [`../learning/mikroredakcja-5poziomow.md`](../learning/mikroredakcja-5poziomow.md)

## Przynależność

Etap: `danaco-redakcja` | Sekwencja: **M2 z 6** | Bramka: **6** (warstwa językowa + most argumentacyjny)

## Cel

Zbudować **most argumentacyjny (P5 — 5 funkcji zdania)**, wyeliminować **hedging** i doprowadzić
tekst do poziomu **ELITARNEGO** (mikroredakcja 5-poziomowa). M2 nie tworzy treści merytorycznej —
**przekuwa** schematyczny materiał z vault w **pełne akapity wywodu prawniczego**, w rejestrze
najwyższym, spełniające wzorce pism sądowych.

## Warunek aktywacji

**ZAWSZE** (każde pismo przechodzi warstwę językową).

---

## RDZEŃ MODUŁU — CO JEST WEJŚCIEM, A CO WYJŚCIEM (czytaj najpierw)

To jest **najważniejsze zdanie tego modułu**: poprzednie etapy (case → akta → ratio → strategia →
sad) **nie produkują prozy**. Produkują **materiał roboczy, generyczny i schematyczny** — kotwice
5-elementowe, hipotezy P1, tezy linii wiodącej, pinpointy dowodowe, rankingi orzeczeń, werdykty sadu.
To zapis **telegraficzny**: dane wejściowe dla pisma, **nie samo pismo**. Tak ma być — wcześniejsze
etapy mają być szybkie, mierzalne i odporne na audyt, a nie ładne.

**Zadaniem M2 jest TRANSFORMACJA tego materiału w rzeczywistą prozę pisma procesowego.** Nie
„poprawienie stylu", nie „wygładzenie" — lecz **kreacja pełnego wywodu prawniczego**: każda kotwica
subsumpcyjna z vault, każda teza linii, każda para `WSKAZUJE_NORMĘ + POPIERA_AUTORYTETEM` z ratio
ma zostać **rozpisana w akapit**, w którym norma, fakt, dowód, kwalifikacja i skutek splatają się w
ciągłe, płynne zdania spełniające standard **Danaco Core CRS — Legal Style** (poziom elitarny).

```
   WEJŚCIE (vault — schematyczne)                 WYJŚCIE (M2 — proza elitarna)
   ─────────────────────────────                  ────────────────────────────────
   kotwica: {                                      "Pozwany pozostaje w zwłoce ze
     NORMA: art. 471 KC                       ──▶   spełnieniem wymagalnego świadczenia.
     PRÓG:  zwłoka dłużnika                          Zgodnie z art. 471 KC dłużnik
     FAKT:  brak zapłaty 30.06                        obowiązany jest do naprawienia
     DOWÓD: faktura k.14                              szkody wynikłej z niewykonania
     SKUTEK: odszkodowanie                            zobowiązania... [pełny akapit]"
   }
   telegram → 6 pól                                ciągły wywód → 1–N akapitów z mostem
```

> **Reguła nadrzędna modułu (z Legal Style, zasada 6):** *źródło staje się argumentem*. Pole vault
> nie jest cytowane „jako jest" — jest **przekształcane** w element argumentacji, który wykonuje
> pracę procesową. Surowa kotwica nigdy nie trafia do pisma w formie listy; trafia **rozpisana w
> zdania**. Zero surowych wypunktowań w uzasadnieniu — to **warunek bramki 6** (patrz kontrakt).

## Metodyka — dlaczego język decyduje o sile pisma

Najlepsza linia argumentacyjna **przegra**, jeśli zostanie zapisana językiem hedgingowym, bez
pinpointów, z cytatami z pamięci. Sąd nie ocenia intencji autora — ocenia **tekst**. Zdanie
„wydaje się, że pozwany mógł naruszyć umowę" nie ustala niczego; zdanie „pozwany naruszył art. 471
KC, nie wykonując zobowiązania w terminie (faktura, k. 14)" — ustala fakt, wskazuje normę i daje
pinpoint. Różnica nie jest stylistyczna, lecz **procesowa**: pierwsze zdanie nie obciąża przeciwnika
ciężarem odpowiedzi, drugie tak.

### Osiem zasad Legal Style wcielonych w transformację (silnik M2)

M2 nie jest filtrem kosmetycznym — jest **egzekutorem ośmiu zasad** standardu Danaco Core CRS — Legal
Style. Każda zasada przekłada się na konkretną operację redakcyjną na materiale vault:

| # | Zasada Legal Style | Operacja M2 na materiale vault |
|---|---|---|
| 1 | **Funkcja przed formą** | Każde zdanie wynikowe pełni funkcję (ustala fakt / wskazuje normę / kwalifikuje / wnioskuje). Zdanie bez funkcji = usuwane, nie redagowane. |
| 2 | **Most argumentacyjny** | Kotwica 5-elem. z ratio → łańcuch **teza → fakt → dowód → norma → wykładnia → subsumpcja → skutek**, domknięty bez przeskoku. To rdzeń (P5 — dwa człony). |
| 3 | **Stanowczość z materiału, nie z emocji** | Siła z gęstości faktyczno-dowodowej (pinpoint k. […]), nie z przymiotników. „rażąco naruszył" → „nie wykonał zobowiązania w terminie mimo wezwania". |
| 4 | **Precyzja ponad ozdobność** | Cięcie pustych wzmocnień i łaciny bez funkcji. Rozbudowa zdania **tylko** tam, gdzie wymaga tego argumentacja. |
| 5 | **Prowenancja i zakaz fikcji** | Żadnej normy/sygnatury z pamięci — wyłącznie z `vault.ratio.orzecznictwo` (zasilane LEX). Pole niezweryfikowane → **jawne oznaczenie**, nie pozorowanie pewności (sprzężenie z bramką 8). |
| 6 | **Źródło staje się argumentem** | Pole vault nie jest streszczane — jest przekształcane w element wywodu wzmacniający konkretną tezę (człon POPIERA AUTORYTETEM z ratio decidendi). |
| 7 | **Antycypacja kontrargumentu** | Materiał z `vault.sad` (linia przeciwnika, próby obalenia) → akapit polemiczny neutralizujący najsilniejszą linię z wyprzedzeniem. |
| 8 | **Jawność ryzyka** | Luki z `vault.akta.mapa_dowodowa` → zdanie „Z ostrożności należy wskazać, że […]; ryzyko to ogranicza […]". Przemilczenie słabości = zakaz. |

> **Dlaczego osiem zasad, a nie jedno „pisz dobrze".** Bez zrozumienia *dlaczego* danej reguły, agent
> stosuje ją mechanicznie i w niewłaściwym miejscu (np. rozbudowuje zdanie tam, gdzie precyzja
> wymaga cięcia — narusza zasadę 4 w imię „elitarności"). Transformacja jest **decyzją funkcjonalną**:
> co dane zdanie ma osiągnąć procesowo, takiej formy nabiera. Reguła wynika z funkcji sama.

## MOST ARGUMENTACYJNY — 5 funkcji zdania (P5)

```
USTALA:              fakt / twierdzenie jako przesłanka
                     FORMAT: "[podmiot] [czynność_dokonana]" — bez hedgingu
                     ZAKAZ: "wydaje się", "można twierdzić", "być może", "podnieść należy"

WSKAZUJE NORMĘ:      przepis + art./§/pkt + tekst normy + wersja temporalna
                     [sprzężone z bramką 8: norma EXACTE z bazy 1:1]
                     FORMAT: "Zgodnie z art. [X] § [Y] [ustawa]: «[brzmienie]»"

POPIERA AUTORYTETEM: orzeczenie SN/SA/NSA/TK/ETPC z RATIO DECIDENDI (pinpoint)
                     [sprzężone z bramką 8: orzeczenie istnieje 1:1 w bazie]
                     FORMAT: "Jak wskazał [SN/SA/NSA] w wyroku z [data], sygn. [X]: «[ratio]»"
                     VERBATIM: ratio decidendi NIE parafrazować

KWALIFIKUJE:         subsumpcja — podciągnięcie faktu pod normę potwierdzoną autorytetem
                     FORMAT: "Skoro [fakt] i skoro [norma], uznać należy, że [skutek]"

WNIOSKUJE:           skutek prawny — stanowczo, bez warunkowania
                     FORMAT: "[Żądanie] jest zatem uzasadnione / zasługuje na uwzględnienie"
                     ZAKAZ: "może zasługiwać", "wydaje się, że powinno"
```

> **P5 — dlaczego rozbicie monolitu na DWA człony.** Stary format „NORMA→FAKT→SUBSUMPCJA→WNIOSEK"
> traktował normę i jej autorytet jako jedno. W praktyce sądowej **norma bez autorytetu jest słaba**
> (sąd może czytać ją inaczej), a **autorytet bez normy jest pusty** (orzeczenie bez przepisu nie
> wiąże). Rozdzielenie na **WSKAZUJE NORMĘ** (co stanowi prawo) i **POPIERA AUTORYTETEM** (jak prawo
> rozumie SN/sądy) czyni każdy człon osobno **weryfikowalnym bramką 8** — i obala obie słabości naraz.
>
> **ROZJAZD KONTRAKT↔STYL — FIX:** `danaco-tool-styl-*` traktuje `{WSKAZUJE_NORMĘ, POPIERA_AUTORYTETEM}`
> jako **obowiązkowe** jednostki wywołania (nie opcjonalne). Brak jednego z członów = **FAIL** warstwy
> językowej (nie ostrzeżenie). Bramka 6 eskaluje do **BLOKUJĄCEJ**, gdy nasycenie sformułowań
> osłabiających > 2× próg.

## ELIMINACJA HEDGINGU (rejestr ekspercki)

```
"wydaje się"      → "jest" / "wynika"
"można twierdzić" → "[podmiot] twierdzi" (stanowcze)
"być może"        → usunąć lub przeformułować jako pewność (albo usunąć tezę)
"należy wskazać"  → usunąć prefiks, podać treść bezpośrednio
"warto zauważyć"  → usunąć prefiks, podać treść
OBOWIĄZEK: stanowcza teza + norma + autorytet + skutek — bez łańcucha warunkowań
```

## MIKROREDAKCJA 5-POZIOMOWA

```
SUROWY:    treść merytoryczna bez formy (notatka agenta)
BAZOWY:    poprawna gramatyka + kompletne zdania + spójniki
STANDARD:  spójna argumentacja + właściwy rejestr prawniczy
EKSPERT:   precyzja terminologiczna + zbudowany most argumentacyjny
ELITARNY:  płynność + siła przekonania + zero hedgingu + cytaty verbatim z pinpointem
CEL: zawsze ELITARNY (DO POPRAWY jeśli poniżej EKSPERT)
```

**Diagnoza poziomu — 5 pytań:** (1) Czy jest most (WSKAZUJE+POPIERA)? (2) Czy każdy fakt ma pinpoint?
(3) Czy każde orzeczenie ma sygnaturę i datę? (4) Czy tekst jest wolny od hedgingu? (5) Czy antycypuje
kontrargument? → 5/5 = ELITARNY; < EKSPERT = `DO POPRAWY`.

**Śródtytuły argumentacyjne, nie opisowe:**

| Opisowy (źle) | Argumentacyjny (dobrze) |
|---|---|
| „Fakty" | „Pozwany naruszył umowę: udowodnione okoliczności" |
| „Prawo" | „Odpowiedzialność na podstawie art. 471 KC" |
| „Podsumowanie" | „Żądanie zasadne co do zasady i wysokości" |

---

## WORKED EXAMPLE — transformacja kotwicy vault w akapit elitarny (przed/po)

To jest **wzorzec odniesienia** całego modułu. Pokazuje pełną drogę: od schematycznego pola vault,
przez kolejne poziomy mikroredakcji, do akapitu elitarnego z domkniętym mostem. Dane przykładowe;
w realnej sprawie normy i orzecznictwo czerp z `vault.ratio` (zasilane LEX), nie z pamięci.

### PRZED — surowy materiał z vault (jak wygląda wejście)

```jsonc
// vault.ratio.subsumpcja[0]  — kotwica 5-elementowa (telegram)
{
  "id": "K1",
  "NORMA":  "art. 471 KC",
  "PRÓG":   "niewykonanie/nienależyte wykonanie zobowiązania + szkoda + zwiazek",
  "FAKT":   "pozwany nie zapłacił ceny do 30.06.2025",
  "DOWÓD":  "faktura VAT 14/2025 k.14; wezwanie do zapłaty k.18 (doręcz. 03.07)",
  "SKUTEK": "odszkodowanie = niezapłacona cena 80.000 zł + odsetki"
}
// vault.ratio.orzecznictwo[K1]  — para mostu (telegram)
{
  "WSKAZUJE_NORMĘ":   "art. 471 KC: dłużnik obowiązany do naprawienia szkody...",
  "POPIERA_AUTORYTETEM": "SN III CSK 211/14: domniemanie winy dłużnika; ciężar ekskulpacji na dłużniku"
}
// vault.strategia.linia_wiodaca[0]
{ "id_kotwicy": "K1", "S": 0.82, "uzasadnienie": "dowód twardy, brak kontrdowodu zapłaty" }
```

To są **dane robocze**: pola, skróty, identyfikatory. **Tego się nie wkleja do pisma.** To trzeba
*rozpisać*.

### ŚCIEŻKA MIKROREDAKCJI — ten sam materiał na pięciu poziomach

> **Poziom SUROWY** (notatka agenta — odpowiednik telegramu vault):
> Pozwany nie zapłacił 80 tys. do 30.06, jest faktura i wezwanie, należy się odszkodowanie z 471 KC.

> **Poziom BAZOWY** (gramatyka + pełne zdania):
> Pozwany nie zapłacił kwoty 80 000 zł w terminie do 30 czerwca 2025 r. Istnieje faktura oraz
> wezwanie do zapłaty. Z tego tytułu należy się odszkodowanie na podstawie art. 471 KC.

> **Poziom STANDARD** (spójna argumentacja + rejestr prawniczy):
> Pozwany nie spełnił świadczenia pieniężnego w terminie oznaczonym na dzień 30 czerwca 2025 r.,
> mimo skierowanego do niego wezwania do zapłaty. Okoliczność ta uzasadnia odpowiedzialność
> odszkodowawczą na podstawie art. 471 KC.

> **Poziom EKSPERT** (zbudowany most — norma rozłożona na przesłanki, subsumpcja):
> Pozwany nie wykonał zobowiązania pieniężnego, którego termin wymagalności upłynął w dniu
> 30 czerwca 2025 r. Zgodnie z art. 471 KC dłużnik obowiązany jest do naprawienia szkody wynikłej
> z niewykonania zobowiązania, chyba że niewykonanie jest następstwem okoliczności, za które nie
> ponosi odpowiedzialności. Skoro pozwany nie spełnił świadczenia mimo wymagalności i uprzedniego
> wezwania (faktura VAT nr 14/2025, k. 14; wezwanie do zapłaty, k. 18), a nie wykazał żadnej
> okoliczności zwalniającej, przesłanki odpowiedzialności odszkodowawczej zostały spełnione.

### PO — poziom ELITARNY (CEL): pełny akapit wywodu z domkniętym mostem i autorytetem

> **Niewykonanie wymagalnego zobowiązania i odpowiedzialność odszkodowawcza pozwanego**
>
> Pozwany pozostaje w zwłoce ze spełnieniem wymagalnego świadczenia pieniężnego, którego termin
> upłynął bezskutecznie w dniu 30 czerwca 2025 r. Zgodnie z art. 471 k.c. dłużnik obowiązany jest
> do naprawienia szkody wynikłej z niewykonania lub nienależytego wykonania zobowiązania, chyba że
> niewykonanie jest następstwem okoliczności, za które odpowiedzialności nie ponosi. Przepis ten
> ustanawia domniemanie, że uchybienie zobowiązaniu jest następstwem okoliczności obciążających
> dłużnika; jak wskazał Sąd Najwyższy w wyroku z dnia [data], sygn. III CSK 211/14, „[ratio
> decidendi — verbatim z bazy LEX]", a zatem to na dłużniku spoczywa ciężar wykazania okoliczności
> ekskulpujących. Przenosząc powyższe na grunt niniejszej sprawy: pozwany nie spełnił świadczenia
> mimo jego wymagalności i mimo uprzedniego wezwania do zapłaty (faktura VAT nr 14/2025, k. 14;
> wezwanie wraz z dowodem doręczenia, k. 18), a jednocześnie nie przedstawił żadnej okoliczności,
> która mogłaby zwolnić go z odpowiedzialności. W tym stanie rzeczy przesłanki odpowiedzialności
> odszkodowawczej z art. 471 k.c. zostały wykazane, a żądanie zasądzenia kwoty 80 000 zł wraz z
> odsetkami ustawowymi za opóźnienie należy uznać za uzasadnione co do zasady i co do wysokości.

**Co zaszło w transformacji (mapowanie pola → ogniwo mostu):**

| Pole vault (przed) | Ogniwo mostu (po) | Funkcja zdania (P5) |
|---|---|---|
| `FAKT: brak zapłaty 30.06` | „Pozwany pozostaje w zwłoce… upłynął 30 czerwca 2025 r." | USTALA |
| `NORMA: art. 471 KC` | „Zgodnie z art. 471 k.c. dłużnik obowiązany jest…" | WSKAZUJE NORMĘ |
| `POPIERA: SN III CSK 211/14` | „jak wskazał Sąd Najwyższy… «[ratio]»" | POPIERA AUTORYTETEM |
| `DOWÓD: k.14, k.18` | „(faktura…, k. 14; wezwanie…, k. 18)" | USTALA (pinpoint) |
| `PRÓG + subsumpcja` | „Przenosząc powyższe… przesłanki zostały wykazane" | KWALIFIKUJE |
| `SKUTEK: odszkodowanie` | „żądanie… należy uznać za uzasadnione" | WNIOSKUJE |

Zauważ: **żadne pole nie zostało skopiowane** — każde zostało *rozpisane* i *wplecione* w ciągły
wywód. Sześć pól telegramu stało się jednym gęstym akapitem, w którym każde zdanie pełni funkcję
(zasada 1), most jest domknięty bez przeskoku (zasada 2), siła płynie z pinpointów, a nie z
przymiotników (zasada 3), autorytet wykonuje pracę procesową — przerzuca ciężar dowodu (zasada 6).

### Wariant z antycypacją (zasada 7) i jawnością ryzyka (zasada 8)

Gdy `vault.sad` odnotował próbę obalenia (np. zarzut spełnienia świadczenia) lub `vault.akta`
sygnalizuje lukę dowodową, M2 dopisuje akapity:

> *(antycypacja)* Nie zmienia powyższej oceny ewentualne twierdzenie pozwanego o dokonaniu zapłaty.
> Pozwany nie naprowadził bowiem żadnego dowodu wpłaty — ani potwierdzenia przelewu, ani pokwitowania
> — a ciężar wykazania spełnienia świadczenia spoczywa, zgodnie z art. 6 k.c., na tym, kto z faktu
> tego wywodzi skutki prawne, a więc na pozwanym.
>
> *(jawność ryzyka)* Z ostrożności procesowej należy wskazać, że w razie zakwestionowania daty
> doręczenia wezwania data początkowa naliczania odsetek wymagać będzie wykazania dowodem doręczenia.
> Ryzyko to ogranicza złożone do akt zwrotne potwierdzenie odbioru (k. 18).

## Skille (bieg bazowy)

```
1. danaco-tool-styl-waliduj(ANALIZA)  → poziom mikroredakcji per akapit + WSKAZUJE/POPIERA per zdanie
                                         + lista sformułowań osłabiających + brakujące elementy mostu
2. danaco-tool-styl-most(ANALIZA)     → kompletność mostu per akapit (binarnie PASS/FAIL z wyjaśnieniem)
3. danaco-tool-styl-diagnozuj(ANALIZA)→ hedging + brak autorytetu + zła subsumpcja
4. KOREKTA ITERACYJNA: poprawka jednego poziomu → ponowna walidacja → aż ELITARNY (min. EKSPERT)
5. danaco-tool-gate-audyt(bramka 6)   → warstwa językowa: most kompletny, poziom ≥ EKSPERT, zero hedgingu
```

## Skille (delta) — weryfikacja per moduł

```
delta-M2: standard ELITARNY bez kompromisu (jak w biegu bazowym). Nowe pismo delta przechodzi pełną
  warstwę językową; istniejące fragmenty (przy KORYGUJ) re-walidowane styl_waliduj.
```

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-styl-waliduj` | ANALIZA | poziom + WSKAZUJE/POPIERA per zdanie + lista hedgingu |
| `danaco-tool-styl-most` | ANALIZA | kompletność mostu per akapit (PASS/FAIL) |
| `danaco-tool-styl-diagnozuj` | ANALIZA | hedging, brak autorytetu |
| `danaco-tool-gate-audyt` | bramka 6 | finalna warstwa językowa |

## Dane wejściowe modułu

`vault.ratio.orzecznictwo` (WSKAZUJE_NORMĘ + POPIERA_AUTORYTETEM — gotowe pary) ·
`vault.ratio.subsumpcja` (kotwice 5-elem. dla KWALIFIKUJE) · materiał z M1 brief.

## Dane wyjściowe modułu

```
vault.redakcja.jezyk = {
  most_argumentacyjny: true (WSKAZUJE NORMĘ + POPIERA AUTORYTETEM per twierdzenie),
  poziom_mikroredakcji: "EKSPERT | ELITARNY",
  hedging_count: 0,
  korekty: [{akapit, przed, po, poziom_przed, poziom_po}]
}
```

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| **6** | Most kompletny (WSKAZUJE+POPIERA per twierdzenie) + poziom ≥ EKSPERT + zero hedgingu | n/d (ZAWSZE aktywna); eskaluje do BLOKUJĄCEJ gdy hedging > 2× próg |

## Uwagi implementacyjne

- **Zero surowych wypunktowań w uzasadnieniu** — każda kotwica/teza/hipoteza z vault MUSI być
  rozpisana w akapit wywodu z mostem. Lista, telegram, fragment kotwicy w treści pisma = **bramka 6
  FAIL** (warunek bramki jakości wyjścia — patrz kontrakt sekcja 4).
- **Brak POPIERA AUTORYTETEM = MOST_NIEPELNY = bramka 6 FAIL** (nie ostrzeżenie).
- Ratio decidendi cytowane **verbatim** — parafraza autorytetu rozbraja człon POPIERA.
- Pułapka: poziom STANDARD bywa mylony z EKSPERT — różnica to **obecność zbudowanego mostu**,
  nie poprawność gramatyczna. EKSPERT od ELITARNEGO odróżnia płynność, antycypacja i prowadzenie
  odbiorcy (nie tylko domknięty most).
- Pułapka transformacji: agent bywa skłonny „przepisać" pole vault zamiast je *rozpisać* — wynik to
  zdanie poprawne, lecz puste (poziom BAZOWY). Sprawdzian: czy z akapitu wynika już zarzut, ciężar
  dowodu albo skutek? Jeśli tylko „referuje" pole — transformacja niewykonana.
- Most argumentacyjny współpracuje z bramką 8 (wierność): co M2 *wskazuje* jako normę/autorytet,
  bramka 8 *weryfikuje* 1:1 z bazą LEX.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
