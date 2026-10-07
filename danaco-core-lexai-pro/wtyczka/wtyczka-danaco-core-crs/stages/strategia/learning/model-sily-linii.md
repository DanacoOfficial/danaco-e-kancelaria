---
name: model-sily-linii
description: >-
  Dokument edukacyjny etapu strategia uczący liczenia siły linii
  argumentacyjnej formułą S = 0,4·min(ogniwa) + 0,6·geom-EV zamiast oceny
  na wyczucie. Wyjaśnia pojęcie ogniwa jako przesłanki subsumpcyjnej, sens
  wagi na najsłabsze ogniwo i geometrycznej kary za słabość, pełny przykład
  liczbowy porównujący linię z dziurą i linię równomierną, korektę
  kontekstową R7, zastosowania formuły w modułach armaty i triggera oraz
  typowe pułapki interpretacyjne.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ③ — model-sily-linii: formuła S, min(ogniwa) i geom-EV (P8)

> Cel: nauczyć agenta **liczenia** siły linii argumentacyjnej zamiast jej zgadywania, oraz rozumienia, dlaczego formuła ma akurat taki kształt.

---

## 0. Teza dokumentu

Siła linii argumentacyjnej **nie jest przeczuciem** — jest liczbą wyprowadzoną z dwóch prawd procesowych: (1) łańcuch jest tak mocny jak najsłabsze ogniwo, bo przeciwnik uderzy właśnie w nie; (2) całość ma wartość oczekiwaną, która geometrycznie karze za każde słabe ogniwo. Formuła P8 łączy obie:

```
S = 0.4 · min(ogniwa)  +  0.6 · geom-EV(ogniwa)
```

---

## 1. Co to jest „ogniwo"

Linia argumentacyjna = **łańcuch ogniw**. Ogniwo to pojedyncza przesłanka/twierdzenie subsumpcyjne, której pewność da się ocenić w skali [0, 1]:

```
LINIA „miarkowanie kary umownej":
  ogniwo 1: norma art. 484 §2 KC daje sądowi prawo miarkowania   → 0.90 (ugruntowane)
  ogniwo 2: dowód wykonania zobowiązania w 90% (DOC-004)         → 0.70 (protokół częściowy)
  ogniwo 3: orzecznictwo SN potwierdza miarkowanie przy częśc.   → 0.85 (linia stabilna)
```

Każde ogniwo musi być spełnione, by linia zadziałała — to **koniunkcja**, nie alternatywa. Stąd matematyka iloczynowa (geometryczna), nie sumacyjna.

---

## 2. Dwa składniki formuły

### Składnik 1 — min(ogniwa), waga 0.4

```
min(ogniwa) = najsłabsze ogniwo = punkt, w który uderzy przeciwnik
```

Przeciwnik nie atakuje średniej Twojej linii — atakuje jej **najsłabsze ogniwo**. Dlatego min ma realną wagę (40%): linia z jednym fatalnym ogniwem jest podatna, choćby reszta lśniła. Min **odsłania Achillesa** — nie wolno go ukrywać, bo to cel wzmocnienia po FAIL w sad.

### Składnik 2 — geom-EV, waga 0.6

```
geom-EV = (o₁ · o₂ · … · oₙ)^(1/n)   ← średnia GEOMETRYCZNA, nie arytmetyczna
```

Geometria karze za skrajną słabość pojedynczego ogniwa: jedno ogniwo bliskie zeru ściąga geom-EV ku zeru. To odzwierciedla prawdę, że linia z jedną fatalną luką jest procesowo bezwartościowa, choćby reszta była mocna.

```
DLACZEGO NIE ARYTMETYCZNA:
  ogniwa [1.0, 1.0, 0.1]
  średnia arytmetyczna = 0.70   ← KŁAMIE: wygląda dobrze
  geom-EV = (1.0·1.0·0.1)^(1/3) = 0.464   ← PRAWDA: linia z ogniwem 0.1 jest słaba
```

---

## 3. Pełny przykład liczbowy

```
LINIA A (z dziurą):       ogniwa = [0.9, 0.8, 0.3, 0.85]
  min = 0.3
  geom-EV = (0.9·0.8·0.3·0.85)^(1/4) = (0.1836)^0.25 ≈ 0.654
  S = 0.4·0.3 + 0.6·0.654 = 0.12 + 0.392 = 0.512

LINIA B (równomierna):    ogniwa = [0.7, 0.7, 0.7, 0.7]
  min = 0.7 ; geom-EV = 0.7
  S = 0.4·0.7 + 0.6·0.7 = 0.70
```

**Wynik: Linia B (0.70) bije Linię A (0.51)** mimo że A ma wyższe maksimum (0.9 vs 0.7). To istota modelu: **równomierna wytrzymałość bije nierówną z dziurą.** Przeciwnik uderzy w ogniwo 0.3 linii A i ją obali; linia B nie ma takiego słabego punktu.

---

## 4. Interpretacja wag 0.4 / 0.6

```
0.6 dla geom-EV  → DOMINANTA: całość linii (czy łańcuch jako całość wytrzymuje)
0.4 dla min      → KOREKTA: ryzyko ogona linii (najsłabszy punkt ataku)
suma = 1.0       → S ∈ [0, 1]
```

Wagi są **stałe** (P8) — nie wolno ich dostrajać per sprawa. To gwarancja porównywalności rankingu linii między sprawami.

---

## 5. R7 — korekta kontekstowa (RANKING-SIŁY-KONTEKSTOWY)

Surowe S koryguje się o kontekst reżimu/stanu faktycznego: ta sama liczba S może znaczyć różną siłę w różnym układzie. Przykład: ogniwo dowodowe wycenione 0.8 in abstracto może być realnie słabsze, jeśli ciężar dowodu (art. 6 KC) spoczywa na nas i brak nam dokumentu. `danaco-tool-orchestrator-armata` zwraca `uwaga_kontekstowa` — agent uwzględnia ją **przed** finalnym rankingiem, ale nie zmienia samej formuły.

---

## 6. Zastosowania formuły w etapie

| Gdzie | Tryb narzędzia | Po co |
|---|---|---|
| M2 armata | `OCENA_ARMATY` | siła ciosu + wskazanie najsłabszego ogniwa do wzmocnienia |
| M3 trigger | `RANKING_ZAPASOWE` | ranking kandydatów → wybór 1–2 linii wiodących |
| sad (po 3×FAIL) | `RANKING_ZAPASOWE` | WARIANT A: czy zapasowa ściśle przewyższa wiodącą (`>`) |

---

## 7. Kontrprzykłady — trzy pułapki

| Pułapka | Błąd | Prawda |
|---|---|---|
| „najwyższe maksimum wygrywa" | [0.95, 0.95, 0.2] wydaje się mocne | przegra z [0.7,0.7,0.7] — to nie konkurs szczytu, lecz wytrzymałości całości |
| „średnia arytmetyczna wystarczy" | maskuje dziury | geom-EV obnaża ogniwo bliskie zeru |
| „przerzućmy się na świeżą zapasową" (po FAIL) | zapasowa S=0.44 < wiodąca S=0.45 | WARIANT B (PRZEPUŚĆ), nie A — nie przerzucaj się na słabszą |

---

## 8. Jak myśleć: dyscyplina łańcucha

Po werdykcie sad **UPADA** wzmacnia się **dokładnie zaatakowane ogniwo**, nie linię „ogólnie". Sad mówi, które ogniwo pękło; min(ogniwa) zwykle wskazuje to samo miejsce. Wzmocnienie = podniesienie pewności tego konkretnego ogniwa (nowy dowód, mocniejszy autorytet, lepsza wykładnia) → przeliczenie S → ponowna konfrontacja. To zamyka pętlę strategia ⇄ sad w sposób **mierzalny**, nie życzeniowy.

---

## 9. Powiązania

- Moduły: [`../modules/danaco-mod-armata.md`](../modules/danaco-mod-armata.md) (M2) · [`../modules/danaco-mod-trigger.md`](../modules/danaco-mod-trigger.md) (M3)
- Narzędzie: [`../../../orchestrator/tools/danaco-tool-orchestrator-armata.md`](../../../orchestrator/tools/danaco-tool-orchestrator-armata.md) (implementacja P8)
- Overview: [`strategia-overview.md`](strategia-overview.md) · Inwariant: P8 · R7

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
