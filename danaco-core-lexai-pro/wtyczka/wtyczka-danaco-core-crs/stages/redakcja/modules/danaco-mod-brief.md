---
name: danaco-mod-brief
description: >-
  Moduł M1 etapu redakcja (danaco-mod-brief): pierwszy kontakt redakcji z dorobkiem sprawy, w którym agent syntetyzuje 11 elementów pisma (strona wnosząca, adresat, sygnatura, przedmiot, linia wiodąca, dowód, termin, reżim, ograniczenia, elementy fakultatywne, cel strategiczny) z materiału vault. Brief wymaga zatwierdzenia operatora jako warunku wejścia do modułów M2-M6 — bez akceptacji agent nie generuje pisma. Zawiera mapowanie źródeł vault na elementy briefu i worked example syntezy. Bramka 4.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — Brief redakcyjny (danaco-mod-brief)

> Kontrakt: [`contracts/danaco-contract-redakcja.md`](../../../contracts/danaco-contract-redakcja.md) M1 · Learning: [`../learning/redakcja-overview.md`](../learning/redakcja-overview.md)

## Przynależność

Etap: `danaco-redakcja` | Sekwencja: **M1 z 6** | Bramka: **4** (formalia + brief)

## Cel

Ustalić **11 elementów pisma** i uzyskać **zatwierdzenie operatora** (radcy/adwokata prowadzącego) —
co jest **twardym warunkiem wejścia do M2–M6**. Bez zatwierdzonego briefu agent NIE generuje pisma.

---

## CZYM JEST MATERIAŁ, KTÓRY M1 CZYTA — wejście całego etapu redakcja

M1 jest **pierwszym kontaktem redakcji z dorobkiem sprawy**, dlatego tu trzeba zrozumieć naturę
wejścia. Poprzednie etapy (case → akta → ratio → strategia → sad) zapisały do `danaco-vault` materiał
**generyczny i schematyczny** — nie prozę:

```
vault.case      → strony, reżim, terminy            (pola ewidencyjne)
vault.akta      → mapa_dowodowa: {teza→dowód→k.}     (tabela pinpointów)
vault.ratio     → subsumpcja: kotwice 5-elem.        (telegram: NORMA/PRÓG/FAKT/DOWÓD/SKUTEK)
                  orzecznictwo: pary WSKAZUJE+POPIERA (sygnatury + ratio, bez prozy)
vault.strategia → linia_wiodaca: {id_kotwicy, S}     (ranking, nie zdania)
vault.sad       → werdykt: BRONI SIĘ + próby obalenia (logi konfrontacji)
```

To są **dane robocze**: skróty, identyfikatory, struktury. **Żaden z tych zapisów nie jest pismem.**
Redakcja czyta je przez `danaco-tool-sprawa-projekcja` (obraz całości) i `danaco-tool-sprawa-odczytaj`
(sekcje punktowo) — i **transformuje** w pełny wywód (rdzeń tej pracy wykonuje M2; patrz
[`danaco-mod-jezyk.md`](danaco-mod-jezyk.md)).

**Rola M1 w tym łańcuchu:** brief jest **mapą transformacji** — ustala, *które* schematyczne elementy
vault staną się osią pisma (linia wiodąca → przedmiot i cel), *jaki* dowód poprowadzi każdą tezę
(najważniejszy dowód → pinpoint w prozie), *jaki kształt* przyjmie wywód (architektura A–G / A–D).
Brief nie tworzy prozy — **wyznacza jej granice i cel**, zanim M2 zacznie rozpisywać akapity. Bez tej
mapy transformacja byłaby zgadywaniem.

## Warunek aktywacji

**ZAWSZE** (pierwszy moduł, obligatoryjny checkpoint ludzki).

## Metodyka — dlaczego brief jest checkpointem ludzkim

Pismo procesowe **zmienia sytuację prawną klienta nieodwracalnie** — po złożeniu wiele decyzji nie
da się cofnąć (zakres żądania determinuje granice rozstrzygnięcia — art. 321 § 1 KPC „sąd nie może
wyrokować co do przedmiotu, który nie był objęty żądaniem"; cofnięcie pozwu rodzi skutki kosztowe;
zarzut raz niepodniesiony bywa prekludowany). Decyzja, **co** i **do kogo** wnosimy oraz **jaki cel
strategiczny** realizujemy, należy do **operatora** — nie do agenta. Brief jest **ostatnim punktem
kontroli ludzkiej** przed maszynową produkcją pisma. Agent przygotowuje 11 elementów (synteza z
vault); operator je **zatwierdza lub koryguje**.

> **Granica kompetencji agent ↔ operator.** Agent zna *materiał* (fakty, normy, orzecznictwo, linię
> z sadu). Operator zna *intencję klienta i ryzyko biznesowe* (czy iść na maksymalizm żądania, czy
> zostawić pole do ugody; czy wnosić zabezpieczenie i narazić się na koszty przy oddaleniu). Brief
> to punkt, w którym te dwie wiedze się spotykają. Maszyna nie podejmuje decyzji strategicznej za
> człowieka.

## 11 elementów briefu (obligatoryjne)

```
 1. STRONA WNOSZĄCA:       kto składa (powód / pozwany / interwenient / pełnomocnik)
 2. ADRESAT:               do kogo (sąd / organ / strona) — pełna nazwa + adres
 3. SYGNATURA:             sygnatura sprawy + oznaczenie postępowania
 4. PRZEDMIOT PISMA:       co wnosimy / żądamy (1-zdaniowe sformułowanie)
 5. LINIA WIODĄCA:         oś argumentacyjna (1 zdanie — synteza z vault/strategia)
 6. NAJWAŻNIEJSZY DOWÓD:   kluczowy środek dowodowy per linia + pinpoint
 7. TERMIN ZŁOŻENIA:       deadline + sposób doręczenia
 8. REŻIM I WYMAGANIA:     formalne wymagania pisma per typ i reżim (art. 126/187 KPC itd.)
 9. OGRANICZENIA:          limity stron / opłata sądowa / inne ograniczenia formalne
10. ELEMENTY FAKULTATYWNE: petitum ewentualne / wnioski dowodowe uzupełniające
11. CEL STRATEGICZNY:      co osiągamy pismem (zamknięcie etapu / otwarcie nowego)

+ ZATWIERDZENIE OPERATORA (danaco-tool-hub-brief):
    brak zatwierdzenia = etap WSTRZYMANY (agent NIE generuje pisma bez briefu)
    po zatwierdzeniu:    brief → vault.redakcja.brief jako ŹRÓDŁO PRAWDY
```

### Skąd agent czerpie każdy element (mapowanie vault → brief)

| Element | Źródło |
|---|---|
| 1 STRONA / 2 ADRESAT / 3 SYGNATURA | `vault.case.strony`, `vault.case.reżim_procesowy` |
| 4 PRZEDMIOT / 5 LINIA / 11 CEL | `vault.strategia.linia_wiodaca`, `vault.strategia.armata` |
| 6 NAJWAŻNIEJSZY DOWÓD | `vault.akta.mapa_dowodowa` (TOP środek per linia + pinpoint) |
| 7 TERMIN | `vault.case.terminy` (deadline złożenia) |
| 8 REŻIM I WYMAGANIA | `vault.case.reżim_procesowy` + typ pisma (art. 126/187/368/438/174) |
| 9 OGRANICZENIA | reżim + UKSC (opłata) + limity (np. ograniczenie stron skargi kasacyjnej) |
| 10 FAKULTATYWNE | `vault.strategia.ewentualne`, `vault.akta` (wnioski dowodowe) |

## WORKED EXAMPLE — synteza schematycznego vault w brief (przed/po)

Dane przykładowe. Pokazuje, jak agent czyta pola robocze i składa z nich 11 mierzalnych elementów
briefu — **bez** prozy (proza powstaje dopiero w M2–M5; brief jest mapą, nie pismem).

### PRZED — odczyt z vault (telegram)

```jsonc
vault.case.strony      = { powód: "DANACO Sp. z o.o.", pozwany: "Jan Kowalski, PESEL ..." }
vault.case.reżim       = { gałąź: "cywilne", tryb: "proces", właściwość: "SR Cieszyn I C" }
vault.case.terminy     = { deadline_pozew: null, przedawnienie: "2027-06-30" }
vault.strategia.linia_wiodaca = [{ id_kotwicy: "K1", S: 0.82, uzas: "odpowiedzialność 471 KC, dowód twardy" }]
vault.strategia.armata = { cios_glowny: "brak zapłaty + domniemanie winy", skutek: "zasądzenie 80.000 zł" }
vault.akta.mapa_dowodowa = [{ teza: "niewykonanie", dowód: "faktura 14/2025", k: 14 }]
vault.ratio            = { typ_pisma_sugerowany: "pozew o zapłatę" }
```

### PO — 11 elementów briefu (mierzalne, zwięzłe — do zatwierdzenia operatora)

```
 1. STRONA WNOSZĄCA:    powód — DANACO Sp. z o.o. (reprezentowany przez pełnomocnika)
 2. ADRESAT:            Sąd Rejonowy w Cieszynie, I Wydział Cywilny
 3. SYGNATURA:          brak (pismo inicjujące — nadanie sygn. po wpłynięciu)
 4. PRZEDMIOT PISMA:    pozew o zapłatę kwoty 80 000 zł z odsetkami ustawowymi za opóźnienie
 5. LINIA WIODĄCA:      odpowiedzialność odszkodowawcza pozwanego z art. 471 KC za niewykonanie
                        zobowiązania pieniężnego (K1, S=0.82)
 6. NAJWAŻNIEJSZY DOWÓD: faktura VAT nr 14/2025 (k. 14) — dowód twardy istnienia i wysokości długu
 7. TERMIN ZŁOŻENIA:    brak twardego deadline'u; przedawnienie 30.06.2027 (margines bezpieczny)
 8. REŻIM I WYMAGANIA:  proces cywilny; wymogi art. 187 § 1 KPC (oznaczenie żądania + uzasadnienie
                        + wartość przedmiotu sporu) + art. 126 KPC (wymogi ogólne)
 9. OGRANICZENIA:       opłata stosunkowa 5% WPS = 4 000 zł (art. 13 UKSC)
10. ELEMENTY FAKULTATYWNE: wniosek o zabezpieczenie (M4) — DO DECYZJI OPERATORA (ryzyko kosztów)
11. CEL STRATEGICZNY:   uzyskanie tytułu egzekucyjnego; otwarcie drogi do egzekucji
```

**Zwróć uwagę:** brief **nie zawiera ani jednego pełnego zdania uzasadnienia**. Element 5 (linia
wiodąca) to jedno zdanie-oś — *zalążek*, który M2 rozpisze w akapit z mostem (por. worked example w
[`danaco-mod-jezyk.md`](danaco-mod-jezyk.md), gdzie ta sama kotwica K1 staje się pełnym wywodem).
M1 ustala **co** i **po co**; M2–M5 budują **jak**.

## Skille (bieg bazowy)

```
1. danaco-tool-sprawa-projekcja(READ)  → pobierz syntetyczny obraz sprawy
2. danaco-tool-sprawa-odczytaj(READ)   → punktowo: strategia.linia, case.strony+terminy,
                                          akta.mapa_dowodowa, ratio (typ pisma)
3. ZŁÓŻ 11 elementów briefu (mapowanie powyżej) — każdy element zwięzły i mierzalny
4. danaco-tool-hub-brief(CHECKPOINT)   → przedstaw brief operatorowi:
     IF zatwierdzony  → zapisz brief do vault.redakcja.brief; WARUNEK WEJŚCIA M2 spełniony
     IF korekta       → nanieś korektę → ponowny checkpoint
     IF brak akceptacji → etap WSTRZYMANY (NIE generuj pisma)
5. danaco-tool-gate-audyt(bramka 4)    → kompletność 11 elem. + zgodność z vault
```

## Skille (delta) — weryfikacja per moduł

```
delta-M1: brief UPROSZCZONY (cel + środek + podstawy + termin) + ZATWIERDZENIE operatora.
  Po KROKU 0 (identyfikacja pisma per zapalnik) agent buduje brief dla NOWEGO pisma delta.
  IF pismo niewymagane (orchestrator) → UTRZYMAJ (brief nie powstaje, brak PDF).
```

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-sprawa-projekcja` | READ | syntetyczny obraz sprawy (źródło elementów) |
| `danaco-tool-sprawa-odczytaj` | READ (sekcje) | punktowe pobranie strategia/case/akta/ratio |
| `danaco-tool-hub-brief` | CHECKPOINT operatora | zatwierdzenie briefu (warunek wejścia M2) |
| `danaco-tool-gate-audyt` | bramka 4 | kompletność i zgodność briefu |

## Dane wejściowe modułu

`vault.strategia` (linia_wiodaca, armata, ewentualne) · `vault.case` (strony, reżim, terminy) ·
`vault.akta` (mapa_dowodowa) · `vault.ratio` (typ pisma / podstawa).

## Dane wyjściowe modułu

```
vault.redakcja.brief = {
  11_elementow: {...},
  zatwierdzony: true/false (operator),
  rodzaj_pisma: "pozew | apelacja | zażalenie | odpowiedź | wniosek | ...",
  architektura: "pełna A–G | krótka A–D"
}
```

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| **4** | 11 elementów kompletnych + brief zatwierdzony przez operatora + zgodność z vault | n/d (ZAWSZE aktywna) |

## Uwagi implementacyjne

- **Twardy warunek:** brak zatwierdzenia operatora = blokada M2–M6 (`BRAK_BRIEFU`). Nie omijać.
- Architektura pisma (A–G vs A–D) ustalana TU — determinuje moduł M5. **Ta sama architektura zasila
  oba kroki M5:** najpierw **Draft pisma (TYPE 5)** (spec `draft_pisma.md (A–G)`) na wspólnym brandingu
  **Danaco Core CRS** (watermark, podgląd do akceptacji operatora), a po akcepcie — **Pismo procesowe
  (TYPE 6)** na **wizualnym DOCX operatora** (papier operatora), **napisane/rozwinięte z zatwierdzonego
  Draftu pisma (nie 1:1)**. Brief nie wyznacza brandingu wprost — wyznacza ramę A–G/A–D wspólną dla obu
  strumieni; branding/szablon dobiera M5 per typ wyjścia (Danaco dla Draftu pisma, operator dla Pisma
  procesowego).
- Pułapka: brief musi być spójny z `vault.case.reżim` — adresat i typ pisma niezgodny z reżimem
  zostanie wyłapany dopiero przez bramkę 0 finału (lepiej wyłapać tu).
- TBD-brief: formalny szablon checkpointu UX w `danaco-tool-hub-brief` — patrz HUB.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
