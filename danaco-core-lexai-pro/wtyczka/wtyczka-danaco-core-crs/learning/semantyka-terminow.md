---
name: semantyka-terminow
description: >-
  Wykład cross-etapowy dla agentów i orchestratora o terminie jako bycie zmiennym w czasie i kontekście, a nie stałej liczbie dni: w case ustala się terminy materialne i wejściowe procesowe, w akta wyczytuje się je z dokumentów i buduje harmonogram z pinpointem na kartę akt, a w delcie termin staje się wartością zarządzaną — kaskada doręczeń, monitoring portfela, przeliczenie oraz stagnacja jako brak zdarzenia (klasa E). Zawiera diagram przepływu, rejestr podstaw prawnych i listy kontrolne.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning cross-etapowy — Semantyka terminów przez etapy (case / akta / delta)

> Termin to nie pojedyncza liczba dni — to **byt zmienny w czasie i kontekście**, który w różnych
> etapach pipeline'u znaczy **co innego**. Ten dokument uczy agenta i orchestratora, że ten sam termin
> jest na etapie **case** granicą roszczenia/czynności wejściowej, na etapie **akta** punktem
> harmonogramu wyczytanym z dokumentów, a w **delcie** wartością **zarządzaną w czasie** (w tym
> stagnacją — gdy nic się nie dzieje). Bez tej semantyki agent traktuje termin statycznie i traci
> roszczenie albo środek.

---

## 1. Mapa: ten sam termin, trzy etapy, trzy role

```
  ┌──────────┬───────────────────────────────────────────────────────────────────────┐
  │ ETAP     │ CO ROBI Z TERMINEM                                                    │
  ├──────────┼───────────────────────────────────────────────────────────────────────┤
  │ case     │ USTALA terminy MATERIALNE (przedawnienie) + PROCESOWE-WEJŚCIOWE       │
  │          │ (termin do wszczęcia/wniesienia środka na starcie). Bramka 1.         │
  │ akta     │ WYCZYTUJE terminy z DOKUMENTÓW akt → buduje HARMONOGRAM (kalendarz    │
  │          │ czynności, rozpraw, doręczeń). Bramka 1 + 2 (pinpoint na źródło).     │
  │ delta    │ ZARZĄDZA terminami W CZASIE: kaskada doręczeń, monitoring, STAGNACJA  │
  │          │ (brak ruchu = zapalnik klasy E). Bramka 1.                            │
  └──────────┴───────────────────────────────────────────────────────────────────────┘
```

> **Wzorzec rozumowania.** Nowicjusz liczy „14 dni od X" raz i zapomina. Doświadczony prawnik wie, że
> ten sam termin (a) musi być **ustalony** (case), (b) **udokumentowany i osadzony w kalendarzu** (akta),
> (c) **pilnowany i przeliczany** przy każdej zmianie (delta). Trzy etapy = trzy soczewki na jeden byt.

---

## 2. Dwa porządki czasu (fundament — powtórzony z case)

```
  ┌─────────────────────────────┬──────────────────────────────────┐
  │ TERMINY MATERIALNE          │ TERMINY PROCESOWE                │
  │ prawo materialne            │ procedura                        │
  │ wygaszają ROSZCZENIE        │ wygaszają CZYNNOŚĆ               │
  │ np. przedawnienie 118 KC    │ np. apelacja 14 dni 369 KPC      │
  │ skutek: zarzut peremptoryjny│ skutek: bezskuteczność/prekluzja │
  └─────────────────────────────┴──────────────────────────────────┘
```

Pełny wykład o materialnych (przedawnienie 118 KC, przerwanie 123, zawieszenie 121, liczenie
110–116 KC / 165 KPC): [`../stages/case/learning/terminy-materialne.md`](../stages/case/learning/terminy-materialne.md).
Ten dokument scala to **w przepływ cross-etapowy**.

---

## 3. ETAP CASE — terminy materialne + procesowe-wejściowe

```
USTALA na starcie sprawy:
  • MATERIALNE:           przedawnienie roszczenia (reżim → 118 KC / 442¹ KC / 291 KP / Ord.pod. 70)
                          + zdarzenia modyfikujące (przerwanie 123, zawieszenie 121)
  • PROCESOWE-WEJŚCIOWE:  termin do wszczęcia / wniesienia środka mierzony NA WEJŚCIU
                          (np. 14 dni na apelację 369 KPC, 7 dni na zażalenie, 30 dni skarga do WSA)
REJESTRUJE:               z MARŻĄ bezpieczeństwa (np. 14 dni) + ALERTEM wyprzedzającym
BRAMKA 1:                 brak marży / brak alertu na terminie prekluzyjnym = FAIL
```

> **„Procesowe-wejściowe" — dlaczego osobno.** Na etapie case nie znamy jeszcze pełnego harmonogramu
> (to akta) — ale **już** musimy wiedzieć, czy w ogóle jest jeszcze czas na czynność wszczynającą.
> Termin wejściowy może **zamknąć sprawę** zanim ją zaczniemy (np. apelacja po terminie = prekluzja
> nie do odwrócenia). Case stawia tu **pierwszą bramkę 1**.

Przykład (skrót — pełny w terminy-materialne):
```
Roszczenie z umowy (przedsiębiorca), zdarzenie 15.03.2021:
  reżim → 3 lata (118 KC); uznanie długu 10.01.2023 → przerwanie (123 KC) → bieg OD NOWA
  → 10.01.2026 → koniec roku → 31.12.2026 + marża 14 dni + alert.
```

---

## 4. ETAP AKTA — terminy z dokumentów (harmonogram)

```
WYCZYTUJE z DOKUMENTÓW akt (OCR + ekstrakcja):
  • daty doręczeń (data na zwrotce / EPO / awizo)
  • daty rozpraw, posiedzeń, terminów wyznaczonych przez sąd
  • terminy zakreślone w wezwaniach/zarządzeniach (np. 7 dni na uzupełnienie braków, 126⁶ KPC)
BUDUJE:    HARMONOGRAM — kalendarz czynności sprawy (danaco-mod-harmonogram)
PINPOINT:  każdy termin = wskazanie KARTY akt / dokumentu, z którego pochodzi (bramka 2)
SPRZĘŻENIE: każdy wniosek dowodowy sprawdzany pod kątem terminu (prekluzja dowodowa 205³/235² KPC)
```

> **„Z dokumentów, nie z pamięci."** Na etapie akta termin musi mieć **źródło w aktach** — datę
> doręczenia czyta się ze zwrotki/EPO, nie zgaduje. Termin bez pinpointu na dokument = FAIL bramki 2
> (analogicznie do twierdzenia faktycznego bez dowodu — art. 6 KC). Harmonogram to **wierna projekcja
> czasu sprawy**, osadzona w materiale.

> **Pułapka doręczeń.** Bieg terminu procesowego startuje od **skutecznego doręczenia** — a to bywa
> sporne (awizo podwójne, doręczenie zastępcze, e-Doręczenia / PURDE). Etap akta ustala **datę
> skutecznego doręczenia**, od której etap redakcja/delta liczy termin. Patrz:
> [`../stages/redakcja/learning/doreczenia-elektroniczne.md`](../stages/redakcja/learning/doreczenia-elektroniczne.md).

---

## 5. ETAP DELTA — zarządzanie terminami w czasie + stagnacja

W delcie termin przestaje być statyczny — staje się **wartością zarządzaną**:

```
KASKADA DORĘCZEŃ:   nowe doręczenie → przeliczenie terminu od nowej daty skutecznej
                    (danaco-tool-terminy-manager-kaskada / -rejestruj-doreczenie)
MONITORING:         portfel terminów (danaco-tool-terminy-portfel) + alerty wyprzedzające
PRZELICZENIE:       zdarzenie modyfikujące (przerwanie/zawieszenie, doręczenie, zawieszenie post.)
                    → KORYGUJ termin (archiwum poprzedniej wartości)
STAGNACJA (klasa E): BRAK zdarzenia jako zdarzenie — log → ostatnia czynność → próg →
                    zwłoka nieuzasadniona? → skarga na przewlekłość (ustawa 17.06.2004 / KPA 37 / PPSA 55)
```

> **Stagnacja — termin „odwrócony".** Najtrudniejszy: zwykły termin pyta „ile zostało **nam**"; stagnacja
> pyta „ile **sąd/organ** zwleka bez powodu". Orchestrator testuje ją **proaktywnie** przy każdym wejściu
> w deltę (cisza = klasa E). Test kluczowy: zwłoka **uzasadniona** (zawieszenie 174–177 KPC, opinia
> biegłego, prejudykat) vs. **nieuzasadniona** (sąd „zapomniał"). Pełny wykład:
> [`../stages/delta/learning/stagnacja-procesowa.md`](../stages/delta/learning/stagnacja-procesowa.md).

> **Tryb wyniku delty dla terminów.** Przeliczenie istniejącego terminu → **KORYGUJ** (z archiwum).
> Nowy termin z nowego doręczenia → **UZUPEŁNIJ**. Skarga ze stagnacji → **DODATKOWY** (nowy wątek,
> oryginał UTRZYMAJ). Patrz: [`../stages/delta/learning/wyniki-delta.md`](../stages/delta/learning/wyniki-delta.md).

---

## 6. Przepływ terminu przez pipeline (diagram)

```
  CASE                         AKTA                          DELTA (re-run w czasie)
  ────                         ────                          ──────────────────────
  ustal materialny (118 KC)    wyczytaj datę doręczenia      nowe doręczenie → KASKADA
  ustal wejściowy (369 KPC)    z EPO/zwrotki (pinpoint)      → przelicz termin (KORYGUJ)
  marża + alert (bramka 1) ──► osadź w HARMONOGRAMIE    ──►  monitoruj portfel + alert
  zarejestruj                  sprzęgnij z prekluzją dow.    stagnacja? → klasa E → skarga (DODATKOWY)
                                                             zdarzenie modyfik.? → przerwanie/zawiesz.
```

**Inwariant.** Termin raz ustalony w case i osadzony w akta **nie znika** — w delcie jest
**przeliczany**, nie tworzony od zera. Wersjonowanie vault archiwizuje poprzednią wartość (audyt:
kiedy i dlaczego termin się zmienił).

---

## 7. Podstawy prawne (zwięzły rejestr cross-etapowy)

| Obszar | Podstawa | Etap dominujący |
|---|---|---|
| Przedawnienie (zasada/okresowe/gosp.) | art. 118 KC | case |
| Czyny niedozwolone (3 lata + max 10/20) | art. 442¹ KC | case |
| Przerwanie / zawieszenie biegu | art. 123 / 121 KC | case + delta |
| Liczenie terminów (dni/tyg./mies./lata; sobota/święto) | art. 110–116 KC; 165 KPC | case + akta |
| Zachowanie terminu — placówka pocztowa | art. 165 §2 KPC | akta + redakcja |
| Apelacja / zażalenie (terminy środków) | art. 369 / 394 i nast. KPC | case (wejściowy) + redakcja |
| Prekluzja dowodowa / twierdzeń | art. 205³ / 235² (d. 217 §2) KPC | akta |
| Braki formalne — termin uzupełnienia | art. 130 / 126⁶ KPC | akta |
| Zawieszenie postępowania (zwłoka uzasadniona) | art. 174–177 KPC | delta (stagnacja) |
| Skarga na przewlekłość | ustawa z 17.06.2004 | delta |
| Ponaglenie / bezczynność administracji | art. 37 KPA; art. 55 PPSA | delta |
| Przedawnienie podatkowe (5 lat) | art. 70 Ord. pod. | case |

> **Bramka 3 (prowenancja) — zawsze.** Każdą podstawę pobieraj przez `danaco-tool-lex-pakiet`
> (brzmienie 1:1 + pinpoint). Przepisy o terminach bywają nowelizowane (R1 SENTINEL-TEMPORALNY —
> sprawdź stan prawny na datę **zdarzenia**, nie na dziś). Pamięć modelu nie jest źródłem prawa.

---

## 8. Listy kontrolne

**Case:**
- [ ] reżim ustalony → właściwy termin przedawnienia
- [ ] zdarzenia modyfikujące sprawdzone (przerwanie/zawieszenie)
- [ ] termin wejściowy środka policzony (czy jest jeszcze czas?)
- [ ] marża + alert; R1 (stan prawny na datę zdarzenia)

**Akta:**
- [ ] data **skutecznego** doręczenia ustalona ze zwrotki/EPO (pinpoint)
- [ ] harmonogram zbudowany; każdy termin = karta akt
- [ ] prekluzja dowodowa sprawdzona per wniosek

**Delta:**
- [ ] kaskada przeliczona po każdym nowym doręczeniu (KORYGUJ + archiwum)
- [ ] test stagnacji wykonany **proaktywnie** (log → ostatnia czynność → próg)
- [ ] zwłoka: uzasadniona czy nie (zawieszenie? biegły? prejudykat?)
- [ ] tryb wyniku poprawny (KORYGUJ/UZUPEŁNIJ/DODATKOWY)

---

## 9. Pułapki

- **Statyczny termin** — policzony w case i nigdy nie przeliczony w delcie (kaskada doręczeń pominięta).
- **Termin bez źródła w aktach** — data doręczenia „z pamięci", nie z EPO/zwrotki (FAIL bramki 2).
- **Mechaniczne „koniec roku"** dla przedawnienia < 2 lata (nowela 2018 dotyczy ≥ 2 lat).
- **Ignorowanie R1** — aktualna reguła zastosowana do dawnego zdarzenia.
- **Stagnacja niezauważona** — bierne czekanie zamiast proaktywnego testu (utrata szansy na skargę).
- **Skarga na przewlekłość bez testu zwłoki** — skarga przy zwłoce uzasadnionej kosztuje i osłabia.
- **Mylenie przerwania z zawieszeniem** — zerowanie licznika vs. pauza.

---

## Powiązania

- Case: [`../stages/case/learning/terminy-materialne.md`](../stages/case/learning/terminy-materialne.md) · moduł [`../stages/case/modules/danaco-mod-terminy-koszty.md`](../stages/case/modules/danaco-mod-terminy-koszty.md)
- Akta: moduł [`../stages/akta/modules/danaco-mod-harmonogram.md`](../stages/akta/modules/danaco-mod-harmonogram.md) · [`../stages/akta/learning/mapa-faktow-dowodow.md`](../stages/akta/learning/mapa-faktow-dowodow.md)
- Delta: [`../stages/delta/learning/stagnacja-procesowa.md`](../stages/delta/learning/stagnacja-procesowa.md) · [`../stages/delta/learning/wyniki-delta.md`](../stages/delta/learning/wyniki-delta.md)
- Redakcja: [`../stages/redakcja/learning/doreczenia-elektroniczne.md`](../stages/redakcja/learning/doreczenia-elektroniczne.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
