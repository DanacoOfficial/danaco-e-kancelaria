---
name: danaco-styl-contract
description: >-
  Kontrakt wywołania komponentu danaco-styl — etap danaco-redakcja, moduł nadrzędny
  danaco-mod-jezyk (M2 z 6), wywoływany przez danaco-agent-redakcja w sekwencji M2. Buduje
  most argumentacyjny (poprawka kanoniczna P5 — pięć funkcji zdania, dwa człony normatywne),
  eliminuje hedging i doprowadza pismo do poziomu ELITARNEGO w pięciopoziomowej skali
  mikroredakcji. Zasila bramkę modułową 6 (warstwa językowa + most) oraz bramkę sprzężoną
  8 (wierność cytatu — weryfikuje to, co styl wskazał).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania komponentu: danaco-styl

> Alias kanonu: `contract`. Kontrakt **WYWOŁANIA** komponentu (nie kontrakt etapu).
> Komponent: [`SKILL.md`](./SKILL.md) · Moduł: [`danaco-mod-jezyk` (M2)](../../../stages/redakcja/modules/danaco-mod-jezyk.md) · Kontrakt etapu: [`danaco-contract-redakcja`](../../../contracts/danaco-contract-redakcja.md)

---

## 2. Warunek aktywacji — BIEG BAZOWY / DELTA

```
BAZOWY: AKTYWNY ZAWSZE.
        Każde pismo przechodzi warstwę językową M2. Brak wyjątków.

DELTA:  AKTYWNY ZAWSZE (delta-M2).
        - nowe pismo delta → pełna warstwa językowa (jak w biegu bazowym)
        - tryb KORYGUJ → istniejące fragmenty re-walidowane (danaco-tool-styl-waliduj)
        - tryby UTRZYMAJ / WYCOFANIE (R5) → brak pisma → komponent nie produkuje członów,
          wpis do log; warstwa językowa nie jest uruchamiana na nieistniejącym tekście
```

Bramka 6 **nigdy nie jest POMINIĘTA**. Eskaluje do BLOKUJĄCEJ przy nasyceniu hedgingu > 2× próg.

---

## 3. Kontrakt I/O

### Wejście (precondition)

| Wymóg | Źródło | Twardość |
|---|---|---|
| Pary `WSKAZUJE_NORMĘ + POPIERA_AUTORYTETEM` dostępne | `vault.ratio.orzecznictwo` | TWARDY — brak = nie da się zbudować członu 2/3 |
| Kotwice 5-elementowe | `vault.ratio.subsumpcja` | TWARDY — brak = brak członu KWALIFIKUJE |
| Brief zatwierdzony (typ pisma, architektura A–G/A–D) | `vault.redakcja.brief` (M1) | TWARDY — warunek wejścia M2 |

> **Precondition niespełniona** (brak orzecznictwa lub brak zatwierdzonego briefu) → komponent NIE
> startuje; agent zgłasza `BRAK_MATERIALU_RATIO` / `BRAK_BRIEFU` do orchestratora.

### Wyjście (postcondition)

```
vault.redakcja.jezyk = {
  most_argumentacyjny: true,
  poziom_mikroredakcji: "EKSPERT" | "ELITARNY",   // min. EKSPERT, cel ELITARNY
  hedging_count: 0,                                // > 0 = bramka 6 nie przechodzi
  korekty: [{ akapit, przed, po, poziom_przed, poziom_po }]
}
```

Postcondition wymaga: most kompletny (oba człony normatywne per twierdzenie) **i** poziom ≥ EKSPERT
**i** `hedging_count == 0`.

---

## 4. Bramki per-modułowe

| Bramka | Warunek PASS | FAIL → | POMINIĘTA |
|---|---|---|---|
| **6** | most kompletny (WSKAZUJE + POPIERA per twierdzenie) + poziom ≥ EKSPERT + zero hedgingu | korekta iteracyjna; eskalacja do BLOKUJĄCEJ gdy hedging > 2× próg | NIGDY (ZAWSZE aktywna) |
| **8** (sprzężona) | norma i ratio decidendi 1:1 z bazy LEX (to, co styl wskazał) | cytat odrzucony → powrót do członu | n/d w M2 (pełna weryfikacja w M5) |

Retry: bramka 6 stosuje korektę iteracyjną (popraw poziom → re-waliduj). Po wyczerpaniu prób
warstwy językowej w ramach etapu — eskalacja zgodna z regułą **3-strike** (R2 takeover chirurgiczny)
na poziomie kontraktu etapu.

---

## 5. Zależności

```
WEJŚCIOWE:
  etap ratio        → vault.ratio.orzecznictwo (pary), vault.ratio.subsumpcja (kotwice)
  M1 (danaco-mod-brief) → vault.redakcja.brief (typ, architektura)

WYJŚCIOWE:
  M5 (danaco-studio) → konsumuje vault.redakcja.jezyk przy scalaniu narracji pisma
  bramka 8           → weryfikuje 1:1 normę i ratio wskazane przez styl

NARZĘDZIA:
  danaco-tool-styl-waliduj    (ANALIZA)  — poziom + WSKAZUJE/POPIERA per zdanie + lista hedgingu
  danaco-tool-styl-most       (ANALIZA)  — kompletność mostu per akapit (PASS/FAIL)
  danaco-tool-styl-diagnozuj  (ANALIZA)  — hedging, brak autorytetu, zła subsumpcja
  danaco-tool-gate-audyt      (bramka 6) — finalna warstwa językowa
```

---

## 6. Błędy i stany brzegowe

| Kod | Sytuacja | Reakcja |
|---|---|---|
| `BRAK_BRIEFU` | M1 nie zatwierdził briefu | komponent nie startuje (warunek wejścia M2 niespełniony) |
| `BRAK_MATERIALU_RATIO` | brak par orzecznictwa / kotwic | zgłoszenie do orchestratora; nie produkuj mostu z pamięci |
| `MOST_NIEPELNY` | brak członu WSKAZUJE lub POPIERA | bramka 6 FAIL — nie ostrzeżenie; korekta iteracyjna |
| `HEDGING_POWYZEJ_PROGU` | nasycenie osłabień > 2× próg | bramka 6 → BLOKUJĄCA |
| `RATIO_PARAFRAZA` | ratio decidendi sparafrazowane | człon POPIERA rozbrojony; ryzyko FAIL bramki 8 |
| `CYTAT_SPOZA_BAZY` | styl wprowadził normę/orzeczenie spoza vault | naruszenie granicy kompetencji; cofnięcie do ratio |

---

## 6a. Obowiązek przebudowy — co kontrakt naprawdę egzekwuje (PRZED / PO)

Postcondition (§3) wymaga `most_argumentacyjny: true` i `poziom ≥ EKSPERT`. Operacyjnie znaczy to:
kontrakt egzekwuje **przebudowę telegraficznego materiału vault w pełną prozę wywodu** — to jest istota
zobowiązania `danaco-styl`, nie jego efekt uboczny. `danaco-styl` jest kanonicznym nośnikiem standardu
**Legal Style** w pluginie; wszystkie 8 zasad standardu obowiązuje tu z mocą tego kontraktu.

```
PRECONDITION (wejście — vault, forma robocza):
  kotwica K: norma art.471 KC / próg 5 przesłanek / fakt "nie zapłacił 85000 do 1.03" / dowód k.14 / skutek
  para WSKAZUJE/POPIERA: «brzmienie 471» + SN I CSK 33/18 «zwłoka... niezależnie od winy» (pkt 12)
  hipoteza sad odparta: P-siła-wyższa → ciężar egzoneracji na dłużniku
        │
        ▼  [danaco-styl: przebudowa — most P5 wpleciony w prozę]
        ▼
POSTCONDITION (wyjście — vault.redakcja.jezyk, proza ELITARNA):
  "Strony łączyła umowa sprzedaży z dnia 10 stycznia 2025 r. (zał. nr 2)... Zgodnie z art. 471 k.c.
   dłużnik obowiązany jest do naprawienia szkody... Jak wskazał Sąd Najwyższy w wyroku z dnia
   9 stycznia 2019 r., sygn. I CSK 33/18, «zwłoka dłużnika... niezależnie od stopnia jego winy»
   (uzasadnienie, pkt 12). Skoro pozwany... wypełnione zostały przesłanki... Bez wpływu na tę ocenę
   pozostaje twierdzenie o sile wyższej, ciężar dowodu spoczywa bowiem na dłużniku... Żądanie jest
   zatem uzasadnione co do zasady i co do wysokości."
```

Pełny worked example PRZED/PO z anatomią przebudowy: [`SKILL.md`](./SKILL.md) (sekcja „RDZEŃ REDAKCJI")
oraz [`../../../references/matryca-i-poziomy.md`](../../../references/matryca-i-poziomy.md) §2.4.

> **Test postcondition (twardy).** Z prozy wyjściowej musi dać się **odtworzyć każdy atom prawny**
> precondition (fakt, pinpoint, norma verbatim, autorytet z sygnaturą, subsumpcja, skutek, odparcie).
> Brak choćby jednego = ogniwo mostu zgubione w przebudowie = poziom < EKSPERT = **bramka 6 FAIL**.
> Kontrakt nie zna „przepisania ładniejszą czcionką" — zna wyłącznie przebudowę zachowującą komplet
> ogniw mostu (zasada 2 + zasada 1 Legal Style: każde zdanie pełni funkcję).

---

## 7. Inwarianty (nienaruszalne)

- **1 kontrakt = 1 agent = 1 etap**: `danaco-styl` działa wyłącznie wewnątrz delegatury redakcji.
- **Styl nie tworzy treści** — redaguje materiał z vault; zero cytatów z pamięci.
- **Most = WSKAZUJE NORMĘ + POPIERA AUTORYTETEM** — oba człony obowiązkowe (P5).
- **Sprzężenie z bramką 8** — wierność 1:1 z bazą LEX dla każdego wskazania.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
