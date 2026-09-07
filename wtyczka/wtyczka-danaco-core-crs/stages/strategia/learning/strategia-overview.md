---
name: strategia-overview
description: >-
  Dokument edukacyjny otwierający katalog learning etapu strategia, uczący
  agenta ogólnego sposobu myślenia stratega procesowego, nie mechaniki
  modułów. Opisuje zmianę nastawienia z rekonstrukcji na projekcję
  rozstrzygnięcia, cztery powiązane osie modułów (kontra, armata, trigger,
  prognoza, ugoda), dwa filary metodyczne — formułę siły S i prymat ryzyka
  ogona nad EV, pełny przykład rozumowania od początku do końca, typowe
  błędy stratega oraz mapę pozostałych dokumentów learning.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ① — strategia-overview: jak myśleć jak strateg procesowy

> Cel: nauczyć agenta `danaco-agent-strategia` **sposobu rozumowania** na tym etapie — nie tylko mechaniki modułów, lecz mentalnego modelu prawnika praktyka projektującego rozstrzygnięcie.

---

## 0. Po co istnieje ten dokument

Pozostałe pliki etapu mówią **CO** robić (moduły, vault, bramki). Ten mówi **JAK MYŚLEĆ**. Strategia to jedyny etap, w którym system przestaje rekonstruować rzeczywistość, a zaczyna ją **projektować** — i to wymaga innego nastawienia poznawczego. Agent, który traktuje strategię jak sumę kalkulacji, przegapi jej istotę: strategia to **zarządzanie ryzykiem cudzym majątkiem pod presją przeciwnika**.

---

## 1. Trzy zmiany nastawienia względem etapów wcześniejszych

| Etap wcześniejszy | Nastawienie | Strategia — nowe nastawienie |
|---|---|---|
| akta | „co się wydarzyło?" (rekonstrukcja) | „jak to wygrać?" (projekcja) |
| ratio | „która norma pasuje?" (subsumpcja) | „która linia wytrzyma atak?" (selekcja pod ostrzałem) |
| (oba) | praca z faktami i prawem | praca z **przeciwnikiem i ryzykiem** |

Strateg nie pyta „czy mam rację", lecz **„czy moja racja przetrwa konfrontację z najlepszą wersją argumentów przeciwnika i z najgorszym scenariuszem"**. To jest myślenie adwersaryjne: każdy własny argument oglądamy oczami przeciwnika i oczami sędziego, który nam nie wierzy.

---

## 2. Cztery osie — jeden spójny obraz

```
        DEFENSYWA (M1 contra)          OFENSYWA (M2 armata)
        co przeciwnik powie?    ◀──▶   czym zburzyć jego fundament?
                    │                          │
                    └──────────┬───────────────┘
                               ▼
                   SELEKCJA (M3 trigger)
                   którą linią faktycznie idziemy? (S)
                               │
                ┌──────────────┴───────────────┐
                ▼                               ▼
     PROGNOZA (M4)                      UGODA (M5)
     ile wart spór + ogon ryzyka        walczyć czy się ułożyć? (BATNA)
```

Osie nie są niezależne — **przepływają**: ranking zagrożeń z M1 wskazuje, gdzie armata (M2) ma uderzyć i gdzie prognoza (M4) ma być pesymistyczna; siła linii z M3 ustala bazowe szanse scenariuszy M4; profil ogona M4 steruje widełkami M5. Agent, który robi moduły „w pudełkach", traci tę spójność — bramka 9 (synteza) właśnie tego pilnuje.

---

## 3. Dwa filary metodyczne, które przenikają cały etap

### Filar I — siła jest liczbą, nie przeczuciem (P8)

Linia argumentacyjna to **łańcuch ogniw**. Łańcuch jest tak mocny jak najsłabsze ogniwo — bo przeciwnik uderzy właśnie w nie. Stąd formuła `S = 0.4·min(ogniwa) + 0.6·geom-EV`: 40% wagi na najsłabszy punkt (ryzyko ogona linii), 60% na geometryczną wytrzymałość całości. **Równomierna linia bije efektowną z dziurą.** Szczegóły: [`model-sily-linii.md`](model-sily-linii.md).

### Filar II — ryzyko ogona ważniejsze niż średnia (R4)

EV (wartość oczekiwana) to narzędzie księgowego. Klient gra **w ten jeden** proces, nie w tysiąc, w których średnia się wyrówna. Dlatego pytanie „ile stracę, jak przegram, i jak to prawdopodobne" jest ważniejsze niż „ile średnio wygram". Przy art. 98 KPC (koszty przeciwnika) ogon potrafi zrujnować klienta mimo dodatniego EV. Szczegóły: [`prognoza-ilosciowa.md`](prognoza-ilosciowa.md).

---

## 4. Wzorzec dobrego rozumowania (przykład skrócony)

> Sprawa: powództwo o karę umowną 100 000 zł za opóźnienie. Klient po stronie pozwanej.

1. **M1 contra:** przeciwnik twierdzi „pełne niewykonanie → cała kara". Atakujemy faktycznie (dowód wykonania 90% — k.31), prawnie (miarkowanie art. 484 § 2 KC), dowodowo (brak protokołu nie = niewykonanie). Ranking zagrożeń: najgroźniejszy front = faktyczny (35%).
2. **M2 armata:** punkt nośny przeciwnika = teza o pełnym niewykonaniu. Cios: dowód 90% wykonania (DOC-004) → upada podstawa pełnej kary. S = 0.81.
3. **M3 trigger:** linia wiodąca L1 = miarkowanie + częściowe wykonanie (S = 0.77). Zapasowa L2 = nadużycie prawa art. 5 KC (S = 0.61, NIE do sad).
4. **M4 prognoza:** opt 20% (0 zł), baz 55% (−24 000 zł miarkowanie), pes 25% (−125 400 zł). EV = −32 910 zł. **Ogon: max_strata −125 400, p_ruina 25%.** Adnotacja: p_ruina > granicy ostrożności → ważyć ugodę.
5. **M5 ugoda:** widełki 30k/40k/50k. BATNA: proces EV −32 910, czas ~18 mies. Oferta 35 000 zł → NEGOCJUJ, kontrpropozycja 40 000 zł.

**Czego ten przykład uczy:** decyzja nie jest „walczymy bo mamy rację" ani „ugoda bo strach", lecz **wyprowadzona z liczb** — siły linii (S), profilu ogona (R4) i BATNA. To jest strateg, nie hazardzista i nie tchórz.

---

## 5. Kontrprzykłady — pięć typowych błędów stratega

| Błąd | Dlaczego zły | Poprawnie |
|---|---|---|
| „Mamy mocny argument, idziemy" | jeden mocny ≠ silna linia; przeciwnik uderzy w słabe ogniwo | policz S; najsłabsze ogniwo decyduje |
| „EV dodatni, więc do sądu" | EV uśrednia ogon do zera | sprawdź p_ruina i max_strata (R4) |
| „Rozbijemy ich na dziesięć zarzutów" | rozproszenie siły; żaden cios nie wali fundamentu | jeden punkt nośny (armata) |
| „Damy sądowi też linię ewentualną do testu" | sad obroni kruchą oś przez peryferia | izolacja — sad testuje TYLKO oś |
| „Otworzymy ugodę uczciwie, od równowagi" | kto otwiera nisko, kończy nisko | kotwica zawyżona, negocjacja w stronę środka |

---

## 6. Mapa learning etapu

| # | Dokument | O czym |
|---|---|---|
| ① | **strategia-overview** (ten) | jak myśleć jak strateg — model mentalny |
| ② | [`macierz-6-wymiarow.md`](macierz-6-wymiarow.md) | sześć płaszczyzn obalenia argumentu (M1) |
| ③ | [`model-sily-linii.md`](model-sily-linii.md) | formuła S, min(ogniwa), geom-EV (P8) |
| ④ | [`armata-metodyka.md`](armata-metodyka.md) | punkt nośny, dwie ścieżki, R10 salwa (M2) |
| ⑤ | [`prognoza-ilosciowa.md`](prognoza-ilosciowa.md) | 3 scenariusze, EV, ryzyko ogona (M4) |
| ⑥ | [`batna-i-ugoda.md`](batna-i-ugoda.md) | BATNA, widełki, PRZYJMIJ/NEGOCJUJ/ODRZUĆ (M5) |

---

## 7. Powiązania

- Etap: [`../SKILL.md`](../SKILL.md) · Agent: [`../agent.md`](../agent.md) · Kontrakt: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md)
- Moduły: [`../modules/`](../modules/) (M1–M5)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
