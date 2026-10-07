---
name: danaco-trigger
user-invocable: false
description: >-
  Komponent selekcyjny M3 etapu strategia — moment decyzji, którą linią pójdziemy. Spośród kandydatów na linię z ratio wybiera 1–2 linie wiodące formułą ważonej siły S = 0.4·min(ogniwa) + 0.6·geom-EV (P8), z kontekstową korektą reżimową (R7), szereguje linie zapasowe i izoluje argumentację ewentualną od testu próbnego sądu (wejście A do PETL). Ujawnia operatorowi jawne składowe siły każdej linii. Pracuje pod bramkami 7 (spójność i siła linii — S wyprowadzona, nie wpisana) oraz 9 (synteza).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-trigger

> Inwariant: **P8 — formuła siły S = 0.4·min(ogniwa) + 0.6·EV** · **R7 — RANKING-SIŁY-KONTEKSTOWY** · izolacja WEJŚCIA A do PETL · bramki **7 · 9**

---

## Identyfikator kanonalny

`danaco-trigger`

---

## Rola

Komponent selekcyjny etapu strategia: spośród kandydatów na linię (z ratio) wybiera **1–2 linie wiodące** formułą ważonej siły **S = 0.4·min(ogniwa) + 0.6·EV** (P8), szereguje linie zapasowe, izoluje argumentację ewentualną od testu próbnego sądu i ujawnia operatorowi jawne składowe siły każdej linii.

> **Jedno zdanie roli** rozwinięte: `danaco-trigger` to **moment decyzji** strategii. M1 (contra) dał obronę, M2 (armata) dał ofensywę; M3 (trigger) rozstrzyga, **którą linią faktycznie pójdziemy**. To nie jest moduł twórczy — to moduł **selekcji i rankingu**, który zamienia portfel kandydatów w jedną decyzję strategiczną z policzalnym uzasadnieniem.

---

## Etap i moduł

Etap: `danaco-strategia` | Moduł: `danaco-mod-trigger` (M3 z M5) | Bramki: **7** (spójność i siła linii — Wysoka), **9** (synteza)
Plik modułu: [`../../../stages/strategia/modules/danaco-mod-trigger.md`](../../../stages/strategia/modules/danaco-mod-trigger.md)

---

## Warunek aktywacji

**ZAWSZE** (bieg bazowy). W delcie: weryfikacja, czy linia wiodąca pozostaje aktualna i o wystarczającej sile S wobec nowych faktów.

| Ścieżka | Aktywacja | Zakres |
|---|---|---|
| **BIEG BAZOWY** | ZAWSZE (po M2 armata) | ranking S wszystkich kandydatów, wybór 1–2 wiodących, izolacja ewentualnych |
| **DELTA** | ZAWSZE | ponowne przeliczenie S; jeśli zapasowa przewyższa wiodącą → KORYGUJ; fundament zrujnowany → WYCOFANIE (R5) |

---

## Wywołanie

`danaco-trigger` jest skillem domenowym wywoływanym przez `danaco-agent-strategia` jako **trzeci** krok sekwencji (M3), po `danaco-armata` (siła ofensywy do oceny ogniwa „cios").

```
agent ── KROK M3 ──▶ danaco-trigger
    READ  vault.ratio.kandydaci_linia[]   (kandydaci — produkt ratio M4)
    READ  armata (z M2)                   (siła ofensywy → ocena ogniwa „cios")
    READ  kontrargumentacja (z M1)        (ryzyka ripost → ocena ogniw obronnych)
    READ  vault.ratio.orzecznictwo        (autorytety wspierające ogniwa)
    FOR każdy kandydat:
        CALC danaco-tool-orchestrator-armata(RANKING_ZAPASOWE | OCENA_ARMATY)
             → { min_ogniwo, val_min, geom_ev, S, uwaga_kontekstowa }
        APPLY R7 — korekta kontekstowa S (reżim × rozkład ciężaru dowodu)
    RANK malejąco po S
    SELECT linia_wiodaca (1–2) + uzasadnienie odwołujące się do składowych S
    SET    linie_zapasowe (ranking S) → rezerwa PETL WARIANT A (NIE do sad)
    SET    ewentualne → pismo, NIE do sad (izolacja WEJŚCIA A)
    WRITE  danaco-agent-vault(strategia)
    GATE   danaco-tool-gate-audyt (bramki 7, 9)
```

---

## Wejście / Wyjście

### Wejście (READ)

| Źródło | Klucz | Po co |
|---|---|---|
| `vault.ratio` | `kandydaci_linia[]` | kandydaci na linię (produkt ratio M4) |
| `danaco-armata` (M2) | `armata` | siła ofensywy → ocena ogniwa „cios" linii |
| `danaco-contra` (M1) | `kontrargumentacja` | ryzyka ripost → ocena ogniw obronnych |
| `vault.ratio` | `orzecznictwo` | autorytety wspierające ogniwa |

### Wyjście (WRITE → `danaco-agent-vault`, sekcja `strategia`)

```
linia_wiodaca:  [ { id, teza, id_kotwicy, ogniwa[], model_sily{ min_ogniwa, geom_EV, S },
                    ogniwo_najslabsze, uzasadnienie } ]   # 1–2  [READ przez danaco-agent-sad]
linie_zapasowe: [ { id, id_kotwicy, teza, S, uzasadnienie } ]   # PETL WARIANT A (NIE do sad)
ewentualne:     [ { id_kotwicy, opis } ]                        # pismo, NIE do sad (izolacja)
```

### Zależności

- **W górę:** ratio (kandydaci), armata (M2), contra (M1). Bez kandydatów ratio M3 nie ma czego rankować.
- **W dół:** `linia_wiodaca` → `danaco-prognoza` (bazowa szansa scenariusza) i `danaco-agent-sad` (WEJŚCIE A). `linie_zapasowe` → rezerwa PETL WARIANT A.

---

## Zasady specyficzne

### Formuła S — dlaczego ważona, a nie intuicja

```
S = 0.4 × min(ogniwa) + 0.6 × geom-EV(pewności_węzłów)

CHECKPOINT PER LINIA (jawne składowe dla operatora):
    { min_ogniwo: [nazwa], val_min: [0..1], geom_ev: [0..1], S_wynik: [0..1] }
    → operator WIDZI, co ciągnie linię w dół i dlaczego → decyzja informowana
```

Wybór „na czucie" prowadzi do **przeceniania linii efektownej** (jeden mocny argument + kilka kruchych). Formuła celowo **karze najsłabsze ogniwo** (waga 0.4 na `min`) — linia jest tak silna, jak jej najsłabsze ogniwo, bo przeciwnik uderzy właśnie w nie. Komponent geometryczny (`geom-EV`, waga 0.6) karze rozproszoną niepewność.

### R7 — RANKING-SIŁY-KONTEKSTOWY

Surowe S koryguje się o **kontekst** reżimu i stanu faktycznego: ta sama liczba S znaczy różną siłę w różnym reżimie (ogniwo dowodowe mocne in abstracto, słabe przy konkretnym rozkładzie ciężaru dowodu — art. 6 KC). `danaco-tool-orchestrator-armata` zwraca `uwaga_kontekstowa` — agent uwzględnia ją **przed** finalnym rankingiem.

### Izolacja WEJŚCIA A do PETL

```
KANDYDACI (ratio) ──S──▶ RANKING ──▶ ┌─ linia_wiodaca (1–2)  ──▶ sad (WEJŚCIE A)
                                      ├─ linie_zapasowe       ──▶ rezerwa PETL WARIANT A
                                      └─ ewentualne           ──▶ pismo, NIE sad (izolacja)
```

> **Reguła brzegowa (izolacja):** linia ewentualna i petitum ewentualne istnieją, by pismo miało rezerwę, ale **nie wolno ich mieszać z linią wiodącą w teście sad**. Sad ma uderzyć w OŚ — gdyby dostał peryferia, „obroniłby" linię naprawdę kruchą. To sens architektonicznej izolacji, egzekwowany na poziomie zapisu (av-strategia §5), nie konwencji.

### Reguły brzegowe

1. **Maksimum 2 linie wiodące.** Trzy „główne" = brak decyzji. Kusząca trzecia → linia zapasowa.
2. **S wyprowadzona, nie wpisana.** Bramka 7 sprawdza, czy `S = 0.4·min + 0.6·geom_EV` zgadza się z `ogniwa[]`. Ręcznie wpisane S bez pokrycia = FAIL.
3. **Po 3×FAIL — WARIANT A vs B.** Linia zapasowa zastępuje wiodącą **tylko** jeśli jej S **ściśle** przewyższa S wiodącej po FAIL (`>`, nie remis) — inaczej WARIANT B (PRZEPUŚĆ z checkpointem operatora).

---

## Metodyka (learning) — jak myśleć jak prawnik na tym etapie

> **Linia jest tak silna, jak jej najsłabsze ogniwo.** Sąd nie ocenia średniej argumentów — szuka pęknięcia. Linia z jednym genialnym i jednym dziurawym ogniwem przegra z linią równomiernie solidną, bo przeciwnik i sąd skupią się na dziurze. Formuła S z wagą 0.4 na `min` koduje tę prawdę matematycznie: nie pozwala, by błyskotliwość jednego ogniwa zamaskowała kruchość drugiego.

**Wzorzec rozumowania (wybór linii).** Dwóch kandydatów:
- Linia A: ogniwa [0.9, 0.9, 0.35]. `min = 0.35`, geom-EV ≈ 0.66. S = 0.4·0.35 + 0.6·0.66 ≈ **0.54**.
- Linia B: ogniwa [0.7, 0.7, 0.65]. `min = 0.65`, geom-EV ≈ 0.68. S = 0.4·0.65 + 0.6·0.68 ≈ **0.67**.

→ Wybór: linia B, mimo że A ma dwa ogniwa mocniejsze. Bo ogniwo 0.35 w A to zaproszenie dla przeciwnika. **Operator widzi `min_ogniwo` i rozumie, dlaczego — to nie czarna skrzynka.**

**Kontrprzykład.** Wybrać linię A „bo brzmi mocniej" i nie pokazać operatorowi `val_min = 0.35`. Po pierwszym FAIL w sad okaże się, że to ogniwo 0.35 padło — a operator nie miał szansy podjąć informowanej decyzji. **Jawne składowe S to nie ozdoba checkpointu — to warunek odpowiedzialnej selekcji.**

---

## Powiązania

- Moduł: [`../../../stages/strategia/modules/danaco-mod-trigger.md`](../../../stages/strategia/modules/danaco-mod-trigger.md)
- Kontrakt wywołania: [`contract.md`](contract.md)
- Etap: [`../../../stages/strategia/SKILL.md`](../../../stages/strategia/SKILL.md) · Kontrakt etapu: [`../../../contracts/danaco-contract-strategia.md`](../../../contracts/danaco-contract-strategia.md) (sekcja 3, M3)
- Poprzedni: [`../danaco-armata/SKILL.md`](../danaco-armata/SKILL.md) · Następny: [`../danaco-prognoza/SKILL.md`](../danaco-prognoza/SKILL.md)
- Narzędzie S: [`../../../orchestrator/tools/danaco-tool-orchestrator-armata.md`](../../../orchestrator/tools/danaco-tool-orchestrator-armata.md) (P8)
- Odbiorca izolowanej linii: [`../../sad-group/danaco-sedzia/SKILL.md`](../../sad-group/danaco-sedzia/SKILL.md) (PETL)
- Learning: [`../../../stages/strategia/learning/model-sily-linii.md`](../../../stages/strategia/learning/model-sily-linii.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
