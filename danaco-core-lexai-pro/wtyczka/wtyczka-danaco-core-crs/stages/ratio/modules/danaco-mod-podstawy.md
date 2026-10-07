---
name: danaco-mod-podstawy
description: >-
  Moduł wykonawczy M1 etapu ratio opisujący komplet norm dotykających
  ustalonego stanu faktycznego, każdej z obligatoryjną metryką temporalną
  (R1 — tempus regit actum) i klasyfikacją na decydujące oraz rezerwę
  uzasadnienia. Wyjaśnia hierarchię źródeł prawa, relację lex specialis
  wobec lex generalis, sentinel temporalny jako twardą bramkę 0 oraz progi
  ilościowe P2. Zawiera skille bazowe i delta, narzędzia, dane
  wejściowe/wyjściowe modułu oraz bramki 0, 2 i 3.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — Podstawy prawne i doktryna (metryki temporalne)

## Przynależność

Etap: `danaco-ratio` | Sekwencja: **M1 z 6** | Aktywacja: **ZAWSZE**

## Cel

Skompletować **normy** dotykające ustalonego stanu faktycznego, każdą z **obligatoryjną
metryką temporalną** (R1 — tempus regit actum) i — dla kluczowych — z komentarzem
doktrynalnym. Wynik: `vault.ratio.podstawy_prawne[]` z klasyfikacją `decydujące` vs.
`rezerwa_uzasadnienie`.

## Warunek aktywacji

ZAWSZE (po GO z M0).

## Metodyka prawnicza (learning)

**Hierarchia źródeł.** Pokrycie normatywne buduje się od góry w dół: Konstytucja RP →
ratyfikowane umowy międzynarodowe / prawo UE (art. 91 Konstytucji) → ustawa → akty
wykonawcze. Lex specialis derogat legi generali — normę szczególną stosujemy przed
ogólną; lex specialis bywa *ukryta* (pomijana przez przeciwnika) i to ona często
przesądza wynik. Patrz: [`../learning/hierarchia-zrodel.md`](../learning/hierarchia-zrodel.md).

**Sentinel temporalny (R1).** Subsumpcja musi iść pod brzmienie normy z **chwili
zdarzenia**, nie chwili orzekania (art. XXVI–XXVII Przepisów wprowadzających KC —
intertemporalność ustawowa). Norma, która nie obowiązywała w chwili zdarzenia, nie może
być podstawą kotwicy — sąd odrzuci argument. Dlatego metryka temporalna jest *obowiązkowa
per norma*, a nie opcjonalna.

```
R1 — SENTINEL-TEMPORALNY (twarda bramka 0 FAIL):
   PER KAŻDA NORMA — pola obowiązkowe:
       data_wejscia_w_zycie · data_uchylenia · nowelizacje[]
       prawo_intertemporalne: co obowiązywało w chwili zdarzenia?
   SPRAWDZENIE:
       IF norma.data_wejscia_w_zycie > zdarzenie.data → TEMPORALNY FAIL
       IF norma.data_uchylenia       < zdarzenie.data → TEMPORALNY FAIL
       TEMPORALNY FAIL → bramka 0 FAIL → STOP etapu → orchestrator-checkpoint
   PROPAGACJA: błąd temporalny w normie = błąd w kotwicy M4 = KEYSTONE FAIL.
       Dlatego R1 wykonujemy w M1 PRZED M4 (i powtarzamy per kotwicę w M4).
```

**Progi ilościowe (P2 — egzekwowane jako bramka 2):**
```
≥ 5 podstaw normatywnych bezpośrednio dotykających stanu faktycznego
≥ 3 wyróżnione jako {decydujące} — normy przesądzające wynik
Reszta jako {rezerwa_uzasadnienie} — normy wspierające uzasadnienie
Poniżej progów → bramka 2 FAIL (pokrycie normatywne niewystarczające)
```

> **Dlaczego progi.** „Dryf prozy w górę od kodu" (utrata progów egzekwowanych w kodzie)
> był przyczyną słabych warstw prawnych. P2 przywraca twardy minimalny standard pokrycia.

## Skille (bieg bazowy)

1. Per twierdzenie z mapy faktów (W2 akta) → `danaco-tool-lex-szukaj` / `lex-pakiet`:
   wyszukaj normy dotykające danego faktu.
2. Per norma → uzupełnij **metrykę temporalną** (R1) i wykonaj sprawdzenie temporalne.
   TEMPORALNY FAIL → STOP (eskalacja).
3. Per kluczowa norma → `danaco-tool-lex-komentarz`: pobierz tezę doktrynalną.
4. Zbadaj relacje: lex specialis vs. lex generalis; zidentyfikuj **normy ukryte**
   (pomijane przez przeciwnika).
5. Sklasyfikuj: `decydujące` (≥3) vs. `rezerwa_uzasadnienie`.
6. Bramka 3: każdy cytat normy = wywołanie bazy LEX (`lex_ref` obowiązkowe).

## Skille (delta) — weryfikacja per moduł

- Czy nowe okoliczności wskazują **nowe** normy lub **podważają** dotychczasowe?
- Ponowne sprawdzenie temporalne (R1) norm użytych w biegu bazowym — czy w międzyczasie
  znowelizowane/uchylone (R9 z M0). Jeśli tak → `KORYGUJ` danej normy/kotwicy.
- Nowe normy o charakterze uzupełniającym → `UZUPEŁNIJ`.

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-lex-szukaj` | per twierdzenie | wyszukanie norm dotykających faktu |
| `danaco-tool-lex-pakiet` | per teza | paczka norm + komentarzy |
| `danaco-tool-lex-komentarz` | per kluczowa norma | teza doktrynalna |
| `danaco-tool-lex-aktualnosc` | per norma | R9 — aktualność (metryka temporalna) |
| `danaco-tool-lex-wiernosc` | per cytat | bramka 8 — wierność cytatu normy |
| `danaco-tool-gate-audyt` | `ktore=[0,2,3]` | bramki 0 (temporalna), 2 (progi), 3 (prowenancja) |

## Dane wejściowe modułu

`go_no_go=GO` + `flagi_aktualnosci` (M0) · `vault.akta` (W2 — twierdzenia/fakty) ·
`vault.case` (`zdarzenie.data`, reżim).

## Dane wyjściowe modułu

`vault.ratio.podstawy_prawne[]` — normy z `temporalnosc{}`, `komentarz`, `klasa`,
`relacja`, `lex_ref`. Lista norm-kandydatów dla M2 (orzecznictwo) i M4 (subsumpcja).

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| **0 (temporalna)** | brak TEMPORALNY FAIL (R1) | nie (twarda) |
| 2 (progi P2) | ≥5 norm; ≥3 decydujące | nie (krytyczna) |
| 3 (prowenancja) | każdy cytat = wywołanie LEX | nie (blokująca) |

## Uwagi implementacyjne

- Metryka temporalna jest **per norma** — nie zbiorcza dla aktu (nowelizacje punktowe).
- Norma `rezerwa_uzasadnienie` też wymaga metryki temporalnej (może awansować w delcie).
- TEMPORALNY FAIL jest twardy: nie „obniżamy wagi" normy, tylko ją usuwamy z puli.

## Powiązania

- Poprzedni: [`danaco-mod-sentinel.md`](danaco-mod-sentinel.md) · Następny: [`danaco-mod-orzecznictwo-ratio.md`](danaco-mod-orzecznictwo-ratio.md)
- Learning: [`../learning/hierarchia-zrodel.md`](../learning/hierarchia-zrodel.md) · [`../learning/metryki-temporalne.md`](../learning/metryki-temporalne.md)
- Kontrakt: [`../../../contracts/danaco-contract-ratio.md`](../../../contracts/danaco-contract-ratio.md) (M1)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
