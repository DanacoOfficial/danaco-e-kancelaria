---
name: danaco-mod-trigger
description: >-
  Specyfikacja modułu M3 etapu strategia dokonującego wyboru jednej lub
  dwóch linii wiodących oraz uszeregowania linii zapasowych na podstawie
  ważonej siły S (formuła P8) i korekty kontekstowej R7. Opisuje krok po
  kroku obliczanie i ranking kandydatów z ratio, jawny checkpoint składowych
  siły dla operatora, izolację linii ewentualnej i zapasowych od testu w
  etapie sad, dane wejściowe i wyjściowe, warunki bramek 7 i 9 oraz zasady
  zmiany linii wiodącej po porażce w sad.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — danaco-mod-trigger (Trigger — synteza i wybór linii wiodącej)

> Inwariant: **P8 — formuła siły S** · **R7 — RANKING-SIŁY-KONTEKSTOWY** · izolacja WEJŚCIA A do PETL · bramki **7 · 9**

---

## Przynależność

Etap: `danaco-strategia` | Sekwencja: **M3 z M5** | Bramki: **7** (spójność i siła linii — Wysoka), **9** (synteza)

Trzeci moduł strategii — **moment decyzji**. M1 dał obronę, M2 dał ofensywę; M3 wybiera, **którą linią faktycznie pójdziemy**. To moduł selekcji: spośród kandydatów (z ratio) wybiera 1–2 linie wiodące formułą ważonej siły S i szereguje resztę jako zapasowe.

---

## Cel

Wybrać **1–2 linie wiodące** i uszeregować linie zapasowe na podstawie **ważonej siły S** (P8), z jawnymi składowymi na checkpoincie operatora, izolując linię ewentualną od testu sad.

---

## Warunek aktywacji

**ZAWSZE** (bieg bazowy). W delta: weryfikacja, czy linia wiodąca pozostaje aktualna i o wystarczającej sile S wobec nowych faktów.

---

## Metodyka — dlaczego formuła ważona, a nie intuicja

Wybór linii „na czucie" prowadzi do błędu **przeceniania linii efektownej** — takiej, która ma jeden mocny argument i kilka kruchych. Formuła S celowo **karze najsłabsze ogniwo** (waga 0.4 na `min`), bo linia jest tak silna, jak jej najsłabsze ogniwo — przeciwnik uderzy właśnie w nie. Komponent geometryczny (`geom-EV`, waga 0.6) dodatkowo karze rozproszoną niepewność. Razem: linia z jednym mocnym i jednym słabym ogniwem **przegra w rankingu** z linią równomiernie solidną — i słusznie.

```
S = 0.4 × min(ogniwa) + 0.6 × geom-EV(pewności_węzłów)

CHECKPOINT PER LINIA (jawne składowe dla operatora):
    {min_ogniwo: [nazwa], val_min: [0..1], geom_ev: [0..1], S_wynik: [0..1]}
    → operator WIDZI, co ciągnie linię w dół i dlaczego → decyzja informowana
```

### R7 — RANKING-SIŁY-KONTEKSTOWY

Surowe S koryguje się o **kontekst** reżimu i stanu faktycznego: ta sama liczba S może znaczyć różną siłę w różnym reżimie (np. ogniwo dowodowe mocne in abstracto, słabe przy konkretnym rozkładzie ciężaru dowodu — art. 6 KC). `danaco-tool-orchestrator-armata` zwraca `uwaga_kontekstowa` — agent uwzględnia ją przed finalnym rankingiem.

---

## Skille (bieg bazowy) — instrukcja krok po kroku

1. Dla każdego kandydata z `vault.ratio.kandydaci_linia[]` policz S (`danaco-tool-orchestrator-armata`, tryb `RANKING_ZAPASOWE` lub `OCENA_ARMATY`).
2. Uszereguj kandydatów malejąco po S (po korekcie kontekstowej R7).
3. Wybierz **1–2 linie wiodące** (górny ranking) + **uzasadnienie wyboru** (dlaczego ta, nie tamta — odwołaj się do składowych S).
4. Pozostałe linie zapisz jako **linie zapasowe** (ranking S) — gotowe dla PETL WARIANT A, gdy główna 3×FAIL.
5. Argumentację ewentualną / petitum ewentualne zapisz w sekcji `ewentualne` — **NIE przekazywanej do sad** (izolacja WEJŚCIA A: sad testuje wyłącznie oś, nie peryferia).

> **Reguła brzegowa (izolacja):** linia ewentualna i petitum ewentualne istnieją po to, by pismo miało rezerwę, ale **nie wolno ich mieszać z linią wiodącą w teście sad**. Sad ma uderzyć w OŚ — gdyby dostał peryferia, „obroniłby" linię, która naprawdę jest krucha. To sens architektonicznej izolacji.

```
KANDYDACI (ratio) ──S──▶ RANKING ──▶ ┌─ linia_wiodaca (1–2)  ──▶ sad (WEJŚCIE A)
                                      ├─ linie_zapasowe       ──▶ rezerwa PETL WARIANT A
                                      └─ ewentualne           ──▶ pismo, NIE sad (izolacja)
```

---

## Skille (delta) — weryfikacja per moduł

```
ZAWSZE: czy linia wiodąca nadal ma najwyższe S po nowych faktach (ponowna kalkulacja S wszystkich kandydatów).
IF nowa linia zapasowa przewyższa wiodącą → KORYGUJ (zmiana linii wiodącej).
IF nowy fakt rujnuje fundament linii (np. prejudykat przesądzający przegraną) → WYCOFANIE (R5).
Klasa C: DODATKOWY — nowa linia per zaskarżenie obok strategii głównej.
```

---

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-orchestrator-armata` | ANALIZA — `RANKING_ZAPASOWE`/`OCENA_ARMATY` | S per linia + ranking + R7 korekta kontekstowa |
| `danaco-tool-gate-audyt` | bramki 7, 9 | spójność/siła linii + synteza |
| `danaco-tool-sprawa-zapisz` | WRITE — linia/zapasowe/ewentualne → vault | utrwalenie decyzji selekcyjnej |

---

## Dane wejściowe modułu

```
vault.ratio.kandydaci_linia   — kandydaci na linię (produkt ratio M4)
armata (z M2)                 — siła ofensywy do oceny ogniwa „cios"
kontrargumentacja (z M1)      — ryzyka ripost (do oceny ogniw obronnych)
vault.ratio.orzecznictwo      — autorytety wspierające ogniwa
```

---

## Dane wyjściowe modułu

```
danaco-agent-vault (strategia):
    linia_wiodaca:   [{id, teza, id_kotwicy, ogniwa[], model_sily{min_ogniwa,geom_EV,S}, ogniwo_najslabsze, uzasadnienie}]  (1–2)
                     [READ przez danaco-agent-sad]
    linie_zapasowe:  [{id, id_kotwicy, teza, S, uzasadnienie}]   ← PETL WARIANT A (NIE do sad)
    ewentualne:      [{id_kotwicy, opis}]                        ← pismo, NIE do sad
```

---

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| **7** | każda linia wiodąca ma `ogniwa[]` i `model_sily` z S wyprowadzonym (P8); 1–2 linie; uzasadnienie wyboru obecne; izolacja zachowana | NIGDY POMINIĘTA (selekcja jest sednem etapu) |
| **9** | synteza: linia wiodąca spójna z armatą (M2) i prognozą (M4) | — |

---

## Uwagi implementacyjne

- **Maksimum 2 linie wiodące.** Trzy „główne" linie = brak decyzji. Jeśli kusi trzecia — to linia zapasowa.
- **S wyprowadzona, nie wpisana.** Bramka 7 sprawdza, czy `S = 0.4·min + 0.6·geom_EV` zgadza się z `ogniwa[]`. Ręcznie wpisane S bez pokrycia w ogniwach = FAIL.
- **Izolacja egzekwowana na poziomie zapisu.** `linie_zapasowe` i `ewentualne` zapisywane są tak, by interfejs sad ich nie widział — to nie konwencja, to twardy kontrakt (av-strategia §5).
- **Po 3×FAIL — WARIANT A vs B.** Linia zapasowa zastępuje wiodącą **tylko** jeśli jej S ściśle przewyższa S wiodącej po FAIL (`>`, nie remis) — inaczej WARIANT B (PRZEPUŚĆ z checkpointem operatora).

---

## Powiązania

- Etap: [`../SKILL.md`](../SKILL.md) · Kontrakt M3: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md) (sekcja 3, M3)
- Poprzedni: [`danaco-mod-armata.md`](danaco-mod-armata.md) · Następny: [`danaco-mod-prognoza.md`](danaco-mod-prognoza.md)
- Narzędzie S: [`../../../orchestrator/tools/danaco-tool-orchestrator-armata.md`](../../../orchestrator/tools/danaco-tool-orchestrator-armata.md)
- Learning: [`../learning/model-sily-linii.md`](../learning/model-sily-linii.md)
- Odbiorca izolowanej linii: [`../../sad/`](../../sad/)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
