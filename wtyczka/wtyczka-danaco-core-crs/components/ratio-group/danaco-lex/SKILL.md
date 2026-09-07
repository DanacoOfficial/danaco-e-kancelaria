---
name: danaco-lex
user-invocable: false
description: >-
  Komponent M1 etapu ratio (subsumpcja) i rdzeń antyhalucynacyjny: nawiguje po bazie Danaco LEX, dobiera przepisy, komentarze i orzecznictwo dotykające ustalonego stanu faktycznego, nadaje każdej normie obligatoryjną metrykę temporalną (R1) i prowadzi rejestr prowenancji (LEX_TRACE), tak by każdy cytat był sprawdzalny 1:1 z pinpointem. Egzekwuje kontrolę R1 i próg P2; zasila bramki DanacoGate 3 (prowenancja blokująca) i 8 (wierność) oraz orzecznictwo, subsumpcję i argumentację.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-lex

> Komponent **M1** etapu `danaco-ratio` — **rdzeń antyhalucynacyjny** całego systemu.
> Kompletuje normy dotykające ustalonego stanu faktycznego, każdą z **obligatoryjną
> metryką temporalną (R1)**, i prowadzi **rejestr prowenancji cytatu (bramka 3 —
> BLOKUJĄCA)**: każda podstawa prawna pochodzi z bazy Danaco LEX, **nigdy z pamięci**.

---

## Identyfikator kanoniczny

`danaco-lex`

## Rola

Praca z prawem: nawigacja po bazie Danaco LEX, dobór przepisów, komentarzy i orzecznictwa,
nadanie każdej normie metryki temporalnej (R1) oraz prowadzenie **rejestru prowenancji**
(`LEX_TRACE`) — tak, by każdy cytat był sprawdzalny 1:1 z pinpointem (bramka 3).

## Etap i moduł

Etap: `danaco-ratio` · Moduł: `danaco-mod-podstawy` (**M1 z 6** — podstawy prawne
i doktryna, metryki temporalne). Wykonywany po GO z M0 (`danaco-sentinel`).

## Warunek aktywacji

- **bieg bazowy:** **ZAWSZE** po GO z Sentinela — kompletacja podstaw to fundament etapu ratio.
- **delta:** **WARUNKOWY** — gdy zapalnik zmienia stan prawny, dodaje tezę lub wymaga
  ponownej kompletacji (po RECOVERY/AKTUALIZACJA z M0). Sygnał z M0 (AKTUALIZACJA /
  TEMPORALNY_FAIL) wymusza powtórny R1 i potencjalnie `KORYGUJ`.

## Wywołanie

Delegowany przez orchestratora / `danaco-agent-ratio` z kontraktem `kontrakt_etap`
(etap ratio), po module M0. **W trybie sprawy każde wywołanie `lex_*` przekazuje
`katalog_sprawy` + `sygnatura`** (w `danaco-tool-lex-wiernosc`: `sygnatura_sprawy`) —
tylko wtedy ślad `LEX_TRACE` wpina się do `danaco-index` tej sprawy i **pokrywa cytat
dla bramki 3**. Ślad bez sprawy żyje wyłącznie w pamięci serwera i nie pokrywa cytatu.

## Wejście / Wyjście

**Wejście (READ):**
```
M0:          go_no_go=GO + flagi_aktualnosci[] (AKTUALIZACJA / TEMPORALNY_FAIL)
vault.akta:  W2 (twierdzenia / fakty), mapa_dowodowa — od faktu do normy
vault.case:  zdarzenie.data (R1), rezim_procesowy (dobór gałęzi i progów)
```

**Wyjście (WRITE → danaco-agent-vault, sekcja ratio):**
```
vault.ratio.podstawy_prawne[]:
  { lex_ref, akt, jednostka, brzmienie,
    temporalnosc{ data_wejscia, data_uchylenia, nowelizacje[], intertemporalne },
    komentarz, klasa: decydujace | rezerwa_uzasadnienie, relacja(lex specialis/generalis) }
lista norm-kandydatów dla M2 (orzecznictwo) i M4 (subsumpcja)
```

**Zależności:** wejście z M0 + `vault.akta` + `vault.case`; wyjście zasila **M2, M4, M5**.

---

## Metodyka (learning)

### 1. Od faktu do normy — i tylko z bazy

Gdy stan faktyczny jest ustalony (warstwy W1/W2/W3 z akta), przykładamy do niego
**obowiązujący stan prawny**: właściwe przepisy w aktualnym brzmieniu, orzecznictwo
nadające im rzeczywistą treść, doktrynę porządkującą. Obowiązuje **zasada bezwzględna**:
każda podstawa pochodzi z bazy Danaco LEX, nigdy z pamięci. To rdzeń antyhalucynacyjny —
chroni przed najgroźniejszym błędem narzędzi automatycznych: powołaniem przepisu
o nieaktualnym brzmieniu albo orzeczenia, którego nie ma.

### 2. Hierarchia źródeł

```
Konstytucja RP
   ▼
ratyfikowane umowy międzynarodowe / prawo UE   (art. 91 Konstytucji — pierwszeństwo)
   ▼
ustawa
   ▼
akty wykonawcze (rozporządzenia)
```

`lex specialis derogat legi generali` — normę szczególną stosujemy przed ogólną.
Lex specialis bywa **ukryta** (pomijana przez przeciwnika, który buduje na lex generalis)
i to ona często przesądza wynik — dlatego identyfikacja norm ukrytych jest osobnym krokiem.

### 3. Sentinel temporalny (R1) — tu twardy

Subsumpcja musi iść pod brzmienie normy z **chwili zdarzenia**, nie chwili orzekania
(art. XXVI–XXVII Przepisów wprowadzających KC). Metryka temporalna jest **obowiązkowa
per norma** — nie zbiorcza dla aktu (nowelizacje bywają punktowe).

```
R1 — SENTINEL-TEMPORALNY (M1 — kontrola twarda; NIE bramka DanacoGate 0 — ta kanonicznie
należy do danaco-wszczecie/danaco-forum, zbieżność cyfr przypadkowa):
  PER KAŻDA NORMA — pola obowiązkowe:
     data_wejscia_w_zycie · data_uchylenia · nowelizacje[] · prawo_intertemporalne
  SPRAWDZENIE:
     IF norma.data_wejscia_w_zycie > zdarzenie.data → TEMPORALNY FAIL → STOP etapu
     IF norma.data_uchylenia       < zdarzenie.data → TEMPORALNY FAIL → STOP etapu
  PROPAGACJA: błąd temporalny w normie = błąd w kotwicy M4 = KEYSTONE FAIL.
     Dlatego R1 wykonujemy w M1 PRZED M4 (i powtarzamy per kotwicę w M4).
  TEMPORALNY FAIL jest twardy: nie „obniżamy wagi" normy — USUWAMY ją z puli.
```

### 4. Prowenancja — ślad każdego cytatu (bramka 3 BLOKUJĄCA)

Każde wywołanie narzędzia bazy zostawia wpis w **rejestrze prowenancji** (`LEX_TRACE`):
co pobrano, kiedy, w jakiej warstwie. Cytat bez poprzedzającego wywołania jest wykrywany
i **blokowany** (bramka 3). Prowenancja to nie formalność — to gwarancja, że stanowisko
opiera się na realnym, sprawdzalnym źródle.

```
BRAMKA 3 — PROWENANCJA (BLOKUJĄCA, R3 PINPOINT-ADWERSARYJNY):
   cytat → MUSI istnieć wpis LEX_TRACE (wywołanie bazy) → MUSI mieć pinpoint
   pinpoint = akt + jednostka redakcyjna (art./§/pkt) [+ ustęp/teza dla orzeczeń]
   brak wpisu LEX_TRACE → BLOK eksportu (STAN nie wychodzi z etapu)
```

### 5. Pakiet prawny — kompletna wiedza o przepisie

Podstawowym narzędziem jest **pakiet prawny** (`danaco-tool-lex-pakiet`): dla danego
przepisu zwraca brzmienie + orzecznictwo go powołujące + komentarze + linie orzecznicze.
Pełny obraz, a nie sam tekst — dopiero zestawienie normy z wykładnią pokazuje, jak
przepis działa w praktyce. Gdy baza nie ma komentarza, **odnotuj to wprost** — nie
uzupełniaj doktryny z pamięci.

### 6. Trzy warstwy wyszukiwania

| Warstwa | Mechanizm | Przykład |
|---|---|---|
| dokładna | pełnotekstowa, po frazie/kluczu | „art. 471 KC" |
| morfologiczna | po rdzeniu, mimo odmiany | *oszustwo ↔ oszustwa ↔ oszukańczy* |
| pojęciowa | po sensie, mimo innego słownictwa | opis stanu faktycznego → trafny przepis |

### 7. Progi pokrycia (P2 — kontrola wewnętrzna, NIE bramka DanacoGate 2)

> Bramka DanacoGate 2 („Pokrycie dowodowe") kanonicznie należy do `danaco-diagnostic`
> (etap akta) — P2 tutaj to odrębna, komponentowa kontrola progu normatywnego, zbieżność
> cyfr przypadkowa.

```
≥ 5 podstaw normatywnych bezpośrednio dotykających stanu faktycznego
≥ 3 wyróżnione jako {decydujace} — normy przesądzające wynik
reszta jako {rezerwa_uzasadnienie} — normy wspierające uzasadnienie
poniżej progów → P2 FAIL (pokrycie normatywne niewystarczające) → retry uzupełnienia
```

> **Dlaczego progi.** „Dryf prozy w górę od kodu" (utrata progów egzekwowanych w kodzie)
> był przyczyną słabych warstw prawnych. P2 przywraca twardy minimalny standard pokrycia.

---

## Instrukcje krok-po-kroku

### Tryb bazowy

1. Per twierdzenie z mapy faktów (W2 akta) → `danaco-tool-lex-szukaj` / `lex-pakiet`:
   wyszukaj normy dotykające danego faktu (trzy warstwy wyszukiwania).
2. Per norma → uzupełnij **metrykę temporalną (R1)** i wykonaj sprawdzenie temporalne.
   TEMPORALNY FAIL → usuń normę z puli (STOP, jeśli to norma decydująca).
3. Per kluczowa norma → `danaco-tool-lex-komentarz`: pobierz tezę doktrynalną; brak
   komentarza w bazie → odnotuj wprost.
4. Zbadaj relacje: lex specialis vs. lex generalis; zidentyfikuj **normy ukryte**.
5. Sklasyfikuj: `decydujace` (≥3) vs. `rezerwa_uzasadnienie`.
6. Bramka 3: każdy cytat normy = wywołanie bazy LEX (`lex_ref` + pinpoint obowiązkowe).
7. `danaco-tool-gate-audyt(ktore=[0,2,3,8])` → kontrola twarda przed wyjściem z M1.

### Tryb delta

- Czy nowe okoliczności wskazują **nowe** normy lub **podważają** dotychczasowe?
- Ponowny R1 norm użytych w biegu bazowym — czy w międzyczasie znowelizowane/uchylone
  (sygnał R9 z M0). Jeśli tak → `KORYGUJ` danej normy/kotwicy.
- Nowe normy additywne → `UZUPEŁNIJ`.

---

## Narzędzia

| Narzędzie | Wywołanie | Cel w komponencie |
|---|---|---|
| `danaco-tool-lex-szukaj` | per twierdzenie | wyszukanie norm dotykających faktu |
| `danaco-tool-lex-pakiet` | per teza | paczka norm + orzecznictwo + komentarze + linie |
| `danaco-tool-lex-artykul` | per jednostka | brzmienie artykułu/§ (z prowenancją) |
| `danaco-tool-lex-komentarz` | per kluczowa norma | teza doktrynalna |
| `danaco-tool-lex-aktualnosc` | per norma | R9 — aktualność (metryka temporalna) |
| `danaco-tool-lex-wiernosc` | per cytat | bramka 8 — wierność cytatu normy |
| `danaco-tool-gate-audyt` | `ktore=[3,8]` | bramki DanacoGate 3 (prowenancja), 8 (wierność) |

---

## Kontrole komponentu (bramki DanacoGate + kontrole wewnętrzne)

> **R1** i **P2** poniżej to kontrole wewnętrzne komponentu (inwariant temporalny / próg
> pokrycia) — NIE bramki DanacoGate 0 i 2. Bramka 0 („Zgodność reżimowa") kanonicznie
> należy do `danaco-wszczecie`/`danaco-forum`; bramka 2 („Pokrycie dowodowe") do
> `danaco-diagnostic` (patrz `_bramki.yaml`). Zbieżność cyfr R1↔0 i P2↔2 jest przypadkowa —
> `danaco-tool-gate-audyt` wywołujemy tu wyłącznie z `ktore=[3,8]`.

| Kontrola | Warunek | Waga | Gdy FAIL |
|---|---|---|---|
| **R1 — temporalna** | brak TEMPORALNY FAIL w puli | **TWARDA** | usuń normę; STOP jeśli decydująca → checkpoint |
| P2 — progi | ≥5 norm; ≥3 decydujące | KRYTYCZNA | Retry (uzupełnienie pokrycia) |
| **Bramka 3 — prowenancja (R3)** | każdy cytat = wywołanie LEX (1:1 + pinpoint) | **BLOKUJĄCA** | STOP eksportu |
| Bramka 8 — wierność | cytat normy 1:1 ze źródłem | Wysoka | Retry |

> Po **3× FAIL** na kontroli krytycznej/blokującej → **takeover chirurgiczny (R2)** →
> STAN 2 (orchestrator-za-agenta, flaga UX).

---

## Reguły specyficzne i reguły brzegowe

- Każdy cytat (artykuł, sygnatura, doktryna) **poprzedzony realnym wywołaniem `lex_*`**.
- Pobieraj **pełny pakiet** wiedzy o przepisie (`lex-pakiet`), nie sam tekst.
- Metryka temporalna jest **per norma** — nie zbiorcza dla aktu.
- Norma `rezerwa_uzasadnienie` też wymaga metryki temporalnej (może awansować w delcie).
- **Pusty/mały wynik bazy to poprawna odpowiedź** — odnotuj lukę, nie uzupełniaj z pamięci.
- **Pytanie bez aktywnej sprawy** (np. „co mówi literatura o X") → odpowiedz zwięźle
  wprost z wyników `lex_*`, bez zakładania rejestru, artefaktu i audytu.

## Pułapki (kontrprzykłady)

- ❌ Cytat „z pamięci" bez wpisu LEX_TRACE → bramka 3 BLOK (nie wychodzi z etapu).
- ❌ Sygnatura/artykuł bez wcześniejszego wywołania bazy → halucynacja źródła.
- ❌ Norma w nowym brzmieniu zastosowana do dawnego zdarzenia → błąd intertemporalny (R1).
- ❌ „Mam 4 normy, wystarczy" → P2 wymaga ≥5/≥3; pokrycie poniżej progu = FAIL.

## Zakazy bezwzględne

- Cytat bez wpisu w rejestrze prowenancji (blokada bramki 3).
- Sygnatura orzeczenia / numer artykułu bez wcześniejszego wywołania narzędzia bazy.
- Norma w brzmieniu nieobowiązującym w chwili zdarzenia (R1 — TEMPORALNY FAIL).
- Zakończenie pracy bez zapisu sekcji `podstawy_prawne[]` i wpisu do `danaco-log`.

---

## Powiązania

- Kontrakt wywołania: [`contract.md`](contract.md)
- Moduł etapu: [`../../../stages/ratio/modules/danaco-mod-podstawy.md`](../../../stages/ratio/modules/danaco-mod-podstawy.md)
- Poprzedni komponent (M0): [`../danaco-sentinel/SKILL.md`](../danaco-sentinel/SKILL.md)
- Następny komponent (M2): [`../danaco-orzecznictwo/SKILL.md`](../danaco-orzecznictwo/SKILL.md)
- Skill etapu: [`../../../stages/ratio/SKILL.md`](../../../stages/ratio/SKILL.md)
- Kontrakt dualny agenta: [`../../../contracts/danaco-contract-ratio.md`](../../../contracts/danaco-contract-ratio.md)
- Learning: `../../../stages/ratio/learning/hierarchia-zrodel.md` · `../../../stages/ratio/learning/metryki-temporalne.md` · `../../../stages/ratio/learning/prowenancja-cytatu.md`
- Rejestr komponentów: [`../../registry.md`](../../registry.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
