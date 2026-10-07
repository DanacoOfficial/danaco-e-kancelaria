---
name: case-overview
description: >-
  Dokument edukacyjny dla danaco-agent-case uczący ogólnej metodyki etapu wejścia sprawy: jak postawić diagnozę procesową zanim sprawa wejdzie w merytorykę. Wykłada tezę, że sprawy przegrywa się przed rozprawą przez błąd forum, przedawnienie lub blokadę formalną, opisuje cztery wymiary (reżim, czas, koszt, powiązania) jako bramki, kolejność pytań prawnika, regułę R1 tempus regit actum oraz granice kompetencji etapu case wobec dalszych etapów pipeline.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ① — Case overview: ogólna metodyka etapu

> Dokument edukacyjny dla `danaco-agent-case`. Uczy, **jak myśleć jak prawnik na
> etapie wejścia sprawy** — nie jakie pola wypełnić, lecz jaką diagnozę postawić,
> zanim sprawa wejdzie w merytorykę.

---

## 1. Czym jest ramowanie i dlaczego decyduje o wyniku

> **Teza centralna:** Prawnicy przegrywają sprawy *przed* pierwszą rozprawą.

Wyobraź sobie pismo procesowe doskonałe — bezbłędną subsumpcję, miażdżącą
argumentację, idealną mikroredakcję. A teraz wyobraź, że złożono je:

- do **sądu niewłaściwego** → zwrot/przekazanie, utrata miesięcy,
- **po terminie przedawnienia** → zarzut peremptoryjny, oddalenie,
- w sprawie objętej **powagą rzeczy osądzonej** → odrzucenie pozwu (art. 366 KPC),
- gdy identyczna sprawa **jest już w toku** → odrzucenie (litispendencja, art. 192 pkt 1).

Każdy z tych błędów unicestwia całą dalszą pracę. `danaco-case` jest **tarczą**, która
wychwytuje je na wejściu. Etap nie produkuje argumentacji — produkuje **diagnozę
warunków dopuszczalności**: czy sprawa może być prowadzona, gdzie, jak, kiedy, za ile
i czy nie ma przeszkody formalnej.

---

## 2. Trzy wymiary + ocena — mentalna mapa etapu

```
   REŻIM ───────► determinuje: sąd, tryb, hierarchię źródeł (R7), ciężar dowodu, środki
     │
   CZAS ────────► determinuje: czy w ogóle warto budować linię (przedawnienie/prekluzja)
     │
   KOSZT ───────► determinuje: model ekonomiczny linii (EV w strategii, P8)
     │
   POWIĄZANIA ──► determinuje: czy nie ma blokady formalnej (res iudicata/litispendencja)
                  + co wzmacnia/osłabia linię (P3 — ocena, nie spis)
```

Każdy wymiar jest **bramką**: REŻIM → bramka 0, CZAS+KOSZT → bramka 1, POWIĄZANIA →
bramka 7. Bramki 0 i 1 są KRYTYCZNE (STOP), bo bez nich fundament jest fałszywy.

---

## 3. Jak myśleć: kolejność pytań prawnika

```
  1. Czy to jest sprawa cywilna / administracyjna / karna?        (reżim)
  2. Czy droga sądowa jest dopuszczalna?                          (art. 2 KPC)
  3. Przed jakim sądem? (rzeczowo + miejscowo)                    (art. 16–46 KPC)
  4. W jakim trybie? (zwykły/nakazowy/EPU/...)                    (klasyfikacja pisma)
  5. Wg jakiego stanu prawnego? (data zdarzenia — R1)             (tempus regit actum)
  6. Czy roszczenie jeszcze żyje? (przedawnienie)                 (art. 118 KC)
  7. Jakie terminy procesowe mnie wiążą? (prekluzja/zaskarżenie)  (harmonogram)
  8. Ile to kosztuje i jakie jest ryzyko kosztowe?                (WPS/opłata/98 KPC)
  9. Czy nie ma blokady formalnej? Co wzmacnia/osłabia linię?     (366/192/386§6/portfolio)
```

Ta kolejność nie jest dowolna: pytanie 3 zależy od 1, pytanie 6 zależy od 5,
pytanie 8 wpływa zwrotnie na 3 (WPS jako próg właściwości rzeczowej).

---

## 4. R1 SENTINEL-TEMPORALNY — najczęściej pomijana pułapka

Prawo stosuje się wg stanu z **chwili zdarzenia**, nie orzekania (*tempus regit actum*;
art. XXVI–XXVII Przep. wprow. KC). Agent ustala `zdarzenie.data` i rejestruje ją —
**ratio waliduje per każdą normę**, czy obowiązywała w tej dacie.

> **Wzorzec rozumowania:** „Zdarzenie nastąpiło 12.03.2017. Nowelizacja przedawnienia
> weszła 09.07.2018. Zatem do biegu rozpoczętego przed nowelą stosuję przepisy przejściowe
> ustawy nowelizującej — nie mechanicznie nowy art. 118 KC."

Kontrprzykład (błąd): zastosowanie aktualnego brzmienia normy do zdarzenia sprzed jej
wejścia w życie → FAIL bramki 0.

---

## 5. Powiązania to OSĄD (P3), nie spis

Najtrudniejszy intelektualnie moduł (M4). Pytanie nie brzmi „jakie są powiązania", lecz
**„co te powiązania robią mojej linii"**. Blokady formalne (res iudicata, litispendencja)
to kategoria nadrzędna — badane obligatoryjnie. Cross-portfolio to ocena strategiczna:
które wzorce wzmacniają (sprzeczność w narracji przeciwnika), które rodzą ryzyko.

---

## 6. Granica kompetencji — czego case NIE robi

- **NIE** analizuje materiału dowodowego merytorycznie (to akta).
- **NIE** buduje subsumpcji ani kotwic (to ratio).
- **NIE** projektuje strategii ani nie liczy EV (to strategia — czyta tylko `koszty`).
- **NIE** redaguje pisma (to redakcja).
- **NIE** korzysta ze studio (wyłącznie redakcja).

Case daje **metrykę**, na której budują następni. Przekroczenie kompetencji = szum w
vault i ryzyko sprzeczności międzyetapowej.

---

## 7. Spięcia międzyetapowe (co case przekazuje dalej)

| Sekcja vault.case | Konsument | Po co |
|---|---|---|
| `rezim_procesowy.zdarzenie_data` | ratio (R1) | walidacja temporalna norm |
| `rezim_procesowy` | ratio (R7) | hierarchia źródeł zależna od reżimu |
| `koszty` | strategia (prognoza, P8) | model EV — jedyne źródło kalkulacji |
| `powiazania.historia_inst` | ratio | które ogniwa już rozstrzygnięte (kontekst kotwic) |
| `terminy_wejsciowe` | redakcja | terminy zaskarżenia/doręczeń |
| `strony` + `index` | akta | kontekst rekonstrukcji + integralność (hash) |

---

## 8. Mentalna lista kontrolna agenta (przed eksportem)

```
  [ ] Reżim ustalony i droga sądowa potwierdzona                   → bramka 0
  [ ] zdarzenie.data zarejestrowana                                → R1
  [ ] Właściwość rzeczowa + miejscowa z podstawą prawną
  [ ] Przedawnienie policzone, zdarzenia przerywające/zawieszające
  [ ] Harmonogram terminów z marżą bezpieczeństwa i alertem        → bramka 1
  [ ] WPS + opłata + ryzyko kosztowe (98 KPC)                      → bramka 1
  [ ] Res iudicata + litispendencja zbadane (obligatoryjnie)       → bramka 7
  [ ] Cross-portfolio: OCENIONE lub jawnie POMINIĘTE
  [ ] Zapis do vault.case + wpis nieusuwalny do danaco-log
```

---

## Powiązania

- Skill: [`../SKILL.md`](../SKILL.md) · Kontrakt: [`../../../contracts/danaco-contract-case.md`](../../../contracts/danaco-contract-case.md)
- Dalej w learning: [`forum-i-wlasciwosc.md`](forum-i-wlasciwosc.md) → [`terminy-materialne.md`](terminy-materialne.md) → [`koszty-procesowe.md`](koszty-procesowe.md) → [`korelacje-i-res-iudicata.md`](korelacje-i-res-iudicata.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
