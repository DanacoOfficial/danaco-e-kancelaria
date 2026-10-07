---
name: danaco-zarzuty-contract
description: >-
  Kontrakt wywołania komponentu danaco-zarzuty — konstruuje zarzuty zaskarżeniowe w formacie
  3-elementowym z cytatem z zaskarżonego orzeczenia (R3) i układa je w obligatoryjnej hierarchii
  w zależności od reżimu według macierzy reżim × podstawa (P6), w module danaco-mod-zarzuty (M3 z 6) etapu
  danaco-redakcja, zasilając bramkę modułową 5 (zarzuty — KRYTYCZNA/Wysoka). Komponent typu
  WARUNKOWY. Agent wykonujący: danaco-agent-redakcja (w sekwencji M3).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania komponentu: danaco-zarzuty [WARUNKOWY]

---

## 2. Warunek aktywacji — BIEG BAZOWY / DELTA

```
BAZOWY: WARUNKOWY.
        AKTYWNY  ⟺ vault.redakcja.brief.rodzaj_pisma ∈
                   {apelacja, zażalenie, skarga kasacyjna, skarga WSA, skarga NSA}
        NIEAKTYWNY → moduł POMINIĘTY; bramka 5 POMINIĘTA z jawną adnotacją
                     ("bramka 5 POMINIĘTA — pismo nie jest środkiem zaskarżenia")
                     NIE symuluje PASS.

DELTA:  WARUNKOWY (delta-M3).
        AKTYWNY  ⟺ zapalnik = WYROK NIEKORZYSTNY (klasa C) i pismo delta jest środkiem zaskarżenia
        NIEAKTYWNY → POMINIĘTY (adnotacja, nie PASS)
```

---

## 3. Kontrakt I/O

### Wejście (precondition)

| Wymóg | Źródło | Twardość |
|---|---|---|
| Treść uzasadnienia zaskarżonego orzeczenia | `vault.akta` / akta sprawy | TWARDY — brak = brak materiału do cytatu R3 |
| Reżim procesowy | `vault.case.reżim_procesowy` | TWARDY — determinuje gałąź macierzy P6 |
| Norma naruszona | `vault.ratio` | TWARDY — człon ① zarzutu |

> Precondition niespełniona (brak zaskarżonego orzeczenia) → komponent nie startuje;
> `BRAK_ZASKARZONEGO`.

### Wyjście (postcondition)

```
vault.redakcja.zarzuty = {
  aktywny: true,
  rezim: "KPC" | "KPK" | "PPSA",
  zarzuty: [{ norma_naruszona, sposob,
              cytat_zaskarzonego: { verbatim, str, akapit }, wplyw }],
  hierarchia_zachowana: true
}
```

Postcondition wymaga: każdy zarzut ma format 3-elementowy **i** cytat verbatim z pinpointem **i**
test wpływu **i** zachowaną hierarchię per reżim.

---

## 4. Bramki per-modułowe

| Bramka | Warunek PASS | FAIL → | POMINIĘTA |
|---|---|---|---|
| **5** | każdy zarzut: format 3-elem. + cytat z zaskarżonego (verbatim+pinpoint) + wpływ + hierarchia | korekta zarzutu; retry ×3 → eskalacja (R2) | **TAK**, gdy pismo NIE jest środkiem zaskarżenia — jawna adnotacja, nie PASS |

> **POMINIĘTA × KRYTYCZNA:** bramka 5 jest KRYTYCZNA, ale POMINIĘTA legalna — brak zarzutów to stan
> naturalny pism niezaskarżeniowych. Adnotacja obowiązkowa.

---

## 5. Zależności

```
WEJŚCIOWE:
  akta / vault.akta        → treść zaskarżonego orzeczenia (cytat R3)
  vault.case.reżim_procesowy → wybór gałęzi macierzy (KPC/KPK/PPSA)
  vault.ratio              → norma naruszona

WYJŚCIOWE:
  M5 (danaco-studio)       → zarzuty wchodzą do sekcji E pisma zaskarżeniowego
  bramka 5                 → audyt formatu/cytatu/hierarchii

NARZĘDZIA:
  danaco-tool-lex-szukaj    (READ)      — podstawy zaskarżenia per reżim
  danaco-tool-lex-pakiet    (READ)      — pakiet zaskarżeniowy (orzecznictwo)
  danaco-tool-lex-wiernosc  (READ)      — cytat normy 1:1 + cytat zaskarżonego
  danaco-tool-gate-audyt    (bramka 5)  — format, cytat, pinpoint, hierarchia, wpływ
```

---

## 6. Błędy i stany brzegowe

| Kod | Sytuacja | Reakcja |
|---|---|---|
| `BRAK_ZASKARZONEGO` | brak treści zaskarżonego orzeczenia | komponent nie startuje |
| `ZARZUT_BEZ_PINPOINTU` | brak verbatim cytatu / pinpointu | bramka 5 FAIL (R3) |
| `ZARZUT_BEZ_WPLYWU` | zarzut procesowy bez testu kauzalności | niekompletny — uzupełnić |
| `HIERARCHIA_NARUSZONA` | zła kolejność (np. fakt przed nieważnością) | reorganizacja kolejności |
| `ZLA_GALAZ_MACIERZY` | podstawa z innego reżimu niż case | dobór gałęzi wg vault.case.reżim |
| `CYTAT_PARAFRAZA` | cytat zaskarżonego sparafrazowany | zastąpić verbatim |

---

## 7. Inwarianty (nienaruszalne)

- **WARUNKOWY** — POMINIĘTA legalna, nigdy symulacja PASS; adnotacja obowiązkowa.
- **R3 PINPOINT-ADWERSARYJNY** — zarzut bez cytatu+pinpointu jest procesowo bezbronny → FAIL.
- **Hierarchia per reżim** — nieważność/bezwzględne ZAWSZE pierwsze.
- **Termin zaskarżenia** weryfikuje bramka 1 (M6/finał), nie M3.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
