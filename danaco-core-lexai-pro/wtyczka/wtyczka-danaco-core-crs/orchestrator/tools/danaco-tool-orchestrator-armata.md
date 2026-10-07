---
name: danaco-tool-orchestrator-armata
description: >-
  Narzędzie orchestratora liczące siłę linii argumentacyjnej wg formuły P8:
  S = 0,4·min(ogniwa) + 0,6·EV_geom (średnia geometryczna siły ogniw). Działa
  w dwóch trybach: RANKING_ZAPASOWE — wybór najsilniejszej linii zapasowej po
  3× FAIL w pętli sąd (wariant A vs B) oraz OCENA_ARMATY — siła najmocniejszego
  ogniwa przed konfrontacją. Opisuje algorytm krok po kroku, korektę kontekstową
  R7, reguły brzegowe AR-1..AR-6 oraz powiązania z takeover.md, gate-system.md
  i kontraktem orchestratora.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-orchestrator-armata

> Inwariant: **P8 — formuła siły** · **R7 — RANKING-SIŁY-KONTEKSTOWY** · **R10 — ARMATA-SALWA**

---

## 1. Rola i cel

Narzędzie **kalkulacji siły linii argumentacyjnej**. Orchestrator używa go w dwóch
momentach:
- **ranking linii zapasowych** po 3× FAIL w pętli sad (WARIANT A — wybór najsilniejszej zapasowej),
- **ocena siły armaty** (najmocniejszego ogniwa) przed konfrontacją.

Siła nie jest „przeczuciem" — jest **liczbą** wyprowadzoną z dwóch składników: najsłabszego
ogniwa linii (bo łańcuch jest tak silny jak jego najsłabsze ogniwo) i wartości oczekiwanej
(geometrycznej) całości. To realizacja modelu P8.

### Metodyka prawnicza

Linia argumentacyjna to **łańcuch ogniw** (przesłanek/twierdzeń subsumpcyjnych). Dwie
prawdy procesowe:
1. **Najsłabsze ogniwo decyduje** — przeciwnik uderzy właśnie w nie (zasada „łańcucha"). Stąd składnik `min(ogniwa)`.
2. **Całość ma wartość oczekiwaną** — nie wystarczy jedno mocne ogniwo, liczy się iloczynowa (geometryczna, nie arytmetyczna) wytrzymałość całego ciągu. Stąd składnik `geom-EV`.

Średnia geometryczna (a nie arytmetyczna) karze za skrajną słabość pojedynczego ogniwa —
jedno ogniwo bliskie zeru ściąga geom-EV ku zeru, odzwierciedlając, że linia z jedną
fatalną luką jest procesowo bezwartościowa, choćby reszta była mocna.

---

## 2. Formuła siły (P8)

```
S = 0.4 · min(ogniwa)  +  0.6 · EV_geom

gdzie:
  ogniwa     = [o₁, o₂, …, oₙ]   — siła każdego ogniwa linii w [0,1]
  min(ogniwa) = najsłabsze ogniwo (punkt, w który uderzy przeciwnik)
  EV_geom    = (∏ oᵢ)^(1/n)      — średnia geometryczna ogniw (wartość oczekiwana całości)
  wagi:       0.4 (najsłabsze ogniwo)  +  0.6 (wartość oczekiwana całości)
```

**Interpretacja wag:** 0.6 dla geom-EV (dominanta: całość linii) i 0.4 dla min (korekta:
ryzyko ogona — najsłabszy punkt). Suma wag = 1.0, więc S ∈ [0,1].

```
Przykład:
  ogniwa = [0.9, 0.8, 0.3, 0.85]
  min = 0.3
  EV_geom = (0.9·0.8·0.3·0.85)^(1/4) = (0.1836)^0.25 ≈ 0.654
  S = 0.4·0.3 + 0.6·0.654 = 0.12 + 0.392 = 0.512

Porównanie — linia bez słabego ogniwa:
  ogniwa = [0.7, 0.7, 0.7, 0.7]
  min = 0.7 ; EV_geom = 0.7
  S = 0.4·0.7 + 0.6·0.7 = 0.7
```

Druga linia (równomierna 0.7) jest **silniejsza** (0.70 vs 0.51) mimo niższego maksimum —
bo nie ma fatalnej luki. To istota modelu: **równomierna wytrzymałość bije nierówną z dziurą**.

---

## 3. Wejście (input)

```json
{
  "tryb": "RANKING_ZAPASOWE | OCENA_ARMATY",
  "linie": [
    {
      "nazwa": "linia_wiodaca | linia_zapasowa_1 | ...",
      "ogniwa": [0.9, 0.8, 0.3, 0.85],
      "kontekst": "string — stan faktyczny / reżim (do R7)"
    }
  ]
}
```

## 4. Wyjście (output)

```json
{
  "wyniki": [
    { "nazwa": "...", "min": 0.3, "EV_geom": 0.654, "S": 0.512, "najslabsze_ogniwo_idx": 2 }
  ],
  "ranking": ["linia_X", "linia_Y", "..."],
  "rekomendacja": "nazwa najsilniejszej linii",
  "uwaga_kontekstowa": "string — R7: korekta siły wg reżimu/stanu faktycznego"
}
```

---

## 5. Algorytm (krok-po-kroku)

```
1. Per linia:
   a. min = min(ogniwa)
   b. EV_geom = (iloczyn ogniw)^(1/liczba_ogniw)
   c. S = 0.4·min + 0.6·EV_geom
   d. najslabsze_ogniwo_idx = index(min)   # wskazanie punktu ataku przeciwnika
2. R7 (RANKING-SIŁY-KONTEKSTOWY): skoryguj S o kontekst:
   ta sama liczba S może znaczyć różną siłę w różnym reżimie / stanie faktycznym
   (np. ogniwo dowodowe mocne in abstracto, słabe przy konkretnym ciężarze dowodu).
3. Sortuj linie malejąco po S (po korekcie kontekstowej).
4. tryb RANKING_ZAPASOWE:
     rekomendacja = najsilniejsza, ALE tylko jeśli S(zapasowa) > S(bieżąca po 3×FAIL).
     IF żadna zapasowa nie przewyższa bieżącej → sygnał WARIANT B (PRZEPUŚĆ).
   tryb OCENA_ARMATY:
     zwróć S armaty + wskazanie najsłabszego ogniwa (do wzmocnienia przed PETL).
```

---

## 6. Kontekst użycia w pętli sad (3× FAIL → WARIANT A)

```
Po 3× FAIL linii wiodącej w PETL:
  → orchestrator: danaco-tool-orchestrator-armata(RANKING_ZAPASOWE, [wiodąca, zapasowe…])
  → warunek WARIANT A: S(najsilniejsza_zapasowa) > S(wiodąca_po_3×FAIL)
  → IF spełniony: nowy PETL CYCLE dla linii zapasowej (iteracja_zap_1..3)
  → IF żadna nie przewyższa: WARIANT B (PRZEPUŚĆ z checkpointem operatora)
```

Patrz kontrakt SEKCJA 3 (SCENARIUSZ 3×FAIL — WARIANTY A/B/C).

---

## 7. Reguły brzegowe

| # | Reguła |
|---|---|
| AR-1 | EV_geom = średnia GEOMETRYCZNA (iloczyn^(1/n)), nie arytmetyczna — karze za fatalne ogniwo. |
| AR-2 | Wagi 0.4/0.6 są stałe (P8) — min(ogniwa) waży 0.4, EV_geom waży 0.6. |
| AR-3 | S ∈ [0,1]; ogniwa muszą być znormalizowane do [0,1] przed obliczeniem. |
| AR-4 | WARIANT A wymaga ŚCISŁEJ przewagi zapasowej nad bieżącą (>), nie remisu. |
| AR-5 | R7: surowe S koryguje się o kontekst reżimu/stanu faktycznego przed rankingiem. |
| AR-6 | Narzędzie wskazuje najsłabsze ogniwo (idx) — to cel wzmocnienia, nie tylko liczba. |

---

## 8. Treść learningowa — jak myśleć o sile linii

**Wzorzec „łańcucha":** przeciwnik nie atakuje średniej Twojej linii — atakuje jej
najsłabsze ogniwo. Dlatego min(ogniwa) ma realną wagę (0.4): linia z jednym fatalnym
ogniwem jest podatna, choćby reszta lśniła. Stąd po werdykcie UPADA wzmacnia się
**dokładnie zaatakowane ogniwo**, nie linię „ogólnie".

**Wzorzec „geometrii":** dlaczego nie średnia arytmetyczna? Bo arytmetyka maskuje dziury:
[1.0, 1.0, 0.1] ma średnią arytmetyczną 0.7 (wygląda dobrze!), ale geom-EV ≈ 0.46
(prawda: linia z ogniwem 0.1 jest słaba). Geometria mówi prawdę o łańcuchu.

**Pułapka „najwyższe maksimum wygrywa":** nie. Linia [0.95, 0.95, 0.2] przegra z [0.7,
0.7, 0.7] — bo to nie konkurs najmocniejszego ogniwa, lecz wytrzymałości całości pod
ostrzałem. Ranking siły patrzy na całość, nie na szczyt.

**Kontrprzykład decyzji WARIANT A/B:** po 3× FAIL wiodąca ma S=0.45, najlepsza zapasowa
S=0.44. Pokusa: „przerzuć się na zapasową, jest świeża". Błąd — zapasowa NIE przewyższa
(0.44 < 0.45), więc to WARIANT B (PRZEPUŚĆ z checkpointem), nie A. Przerzucanie na słabszą
linię nie ma sensu procesowego.

---

## 9. Powiązania

- `../takeover.md` — armata przed PETL (R-ARMATA-SALWA, bramki 3/8).
- `../gate-system.md` — §6 (R-ARMATA-SALWA jako warunek wejścia do sad).
- `../../contracts/danaco-contract-orchestrator.md` — SEKCJA 3 (WARIANT A: ranking zapasowych).
- `../SKILL.md` — narzędzie #2 (armata).
- Komponent siły linii: `../../components/strategia-group/` (per registry) + inwariant P8.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
