---
name: danaco-subsumpcja-contract
description: >-
  Kontrakt wywołania komponentu danaco-subsumpcja (dawniej danaco-ratio, zmiana nazwy
  v1.4) — moduł M4 (KEYSTONE) etapu danaco-ratio. Podciąga stan faktyczny pod normę dla
  każdej tezy jako kotwicę 5-elementową (norma/próg/fakt/dowód/skutek), z wariantami
  A/B/C, kontrargumentami i ogniwo_najslabsze (wejście do formuły siły P8). Aktywacja:
  bieg bazowy i delta ZAWSZE (R1 wg kotwicy, WYCOFANIE R5 gdy brak kotwicy utrzymywalnej).
  Zasila bramki DanacoGate 2, 7 i 8.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — danaco-subsumpcja

## Rola
Podciągnięcie ustalonego stanu faktycznego pod normę per teza w postaci **kotwic
5-elementowych** (norma/próg/fakt/dowód/skutek), z wariantami A/B/C, kontrargumentami
i `ogniwo_najslabsze` (wejście do formuły S, P8). **Moduł KEYSTONE.**

## Etap i moduł
Etap: `danaco-ratio` · Moduł: `danaco-mod-subsumpcja` (**M4 — KEYSTONE**).

## Warunek aktywacji (bieg bazowy / delta)
- **bieg bazowy:** **ZAWSZE** (po M1–M3; wymaga norm, orzecznictwa, ew. wzorca konstytucyjnego).
- **delta:** **ZAWSZE** — aktualność kotwic; ponowny R1 per kotwicę; tryby specjalne
  (sąd jako adwersarz, stagnacja); **WYCOFANIE (R5)** gdy brak utrzymywalnej kotwicy.

## Wywołanie
Delegowany przez orchestratora / `danaco-agent-ratio` z kontraktem `kontrakt_etap`, po M3.

## Kontrakt I/O

**Wejście:**
- M1: `vault.ratio.podstawy_prawne[]` (normy + `temporalnosc`).
- M2: `vault.ratio.orzecznictwo[]` (most, ranking R7).
- M3: `vault.ratio.zgodnosc_konst` (wzorzec/zarzut — jeśli aktywny).
- `vault.akta`: W2 (fakty + mapa dowodowa — pinpointy).
- `vault.case`: `zdarzenie.data` (R1 per kotwicę).

**Wyjście (WRITE → `vault.ratio.subsumpcja[]`):**
- per teza: `{ kotwice_5el[]{ norma, prog, fakt, dowod, skutek, ogniwo_najslabsze, lex_ref },
  warianty_ABC[], kontrargumenty[] }`.
- `danaco-log` — wpis czynności. KEYSTONE → zasila `kandydaci_linia` i strategię (P8).

## Kontrole per-modułowe (bramki DanacoGate + kontrola wewnętrzna)
> **R1** to kontrola wewnętrzna komponentu (NIE bramka DanacoGate 0 — ta należy kanonicznie
> do `danaco-wszczecie`/`danaco-forum`; zbieżność cyfr przypadkowa). Bramki 2, 7, 8 poniżej
> są kanoniczne i realnie zasilane przez `gate-audyt(ktore=[2,7,8])`.

| Kontrola | Warunek | Waga | Zasada POMINIĘTA |
|---|---|---|---|
| **R1 (temporalna)** | R1 per kotwicę OK | TWARDA | nie (STOP kotwicy) |
| Bramka 2 (progi P2) | ≥3 kotwice/teza; ≥1 pinpoint dowodowy/kotwicę | KRYTYCZNA | nie |
| Bramka 7 (spójność) | spójność kotwic w grafie sprawy | Wysoka | nie |
| Bramka 8 (wierność) | cytaty norm/orzeczeń 1:1 | Wysoka | nie |

## Narzędzia (kontrakt wywołania)
`kontrakt_etap`, `danaco-tool-lex-szukaj`, `danaco-tool-lex-wiernosc`,
`danaco-tool-sprawa-podgraf`, `danaco-tool-gate-audyt`, `etap_waliduj`, `sprawa_zapisz_sekcje`.

**Koperta zwrotki:** `{ ok, dane | blad{kod, opis, szczegoly}, wersja, ostrzezenia? }`.

## Progi liczbowe (P2)
| Próg | Wartość (min.) |
|---|---|
| kotwice 5-el. per teza wiodąca | ≥ 3 |
| pinpoint dowodowy per kotwica | ≥ 1 |
| kontrargumenty + riposty per kotwica wiodąca | ≥ 3 |

## Ocena progowa
`etap_waliduj(katalog_sprawy, sygnatura, "danaco-ratio:M4", rezim)` → DALEJ / ZAWRÓĆ.

## Zależności
- **Wymaga:** M1 (normy), M2 (orzecznictwo), M3 (zgodność — opcjonalnie), `vault.akta` (W2),
  `vault.case` (data zdarzenia).
- **Zasila:** synteza `kandydaci_linia` → `danaco-strategia` (formuła S, P8); M5 `danaco-flow`.

## Błędy i obsługa
| Sytuacja | Kod (przykł.) | Reakcja |
|---|---|---|
| brak ogniwa kotwicy | `KOTWICA_NIEKOMPLETNA` | bramka 2 FAIL — uzupełnij ogniwo |
| norma poza chwilą zdarzenia | `TEMPORALNY_FAIL` | R1 — kotwica poza linią wiodącą |
| < 3 kotwice/teza | `PROG_NIESPELNIONY` | Retry |
| < 1 pinpoint dowodowy per kotwica | `PINPOINT_BRAK` | bramka 2 FAIL — uzupełnij dowód |
| kotwica wiodąca bez ≥3 kontrargumentów | `KOTWICA_WIODACA_BEZ_KONTRARGUMENTOW` | bramka 2 FAIL — uzupełnij kontrargumenty + riposty |
| brak `ogniwo_najslabsze` w zapisie | `OGNIWO_NAJSLABSZE_BRAK` | blok eksportu do strategii (P8) — pole obowiązkowe |
| brak utrzymywalnej kotwicy (delta) | `WYCOFANIE_R5` | kwalifikacja WYCOFANIE |
| 3× FAIL na KEYSTONE | `TAKEOVER_R2` | takeover chirurgiczny → STAN 2 |

## Zasady specyficzne
- R1 wykonany w M1 **i** powtórzony per kotwicę; błąd temporalny = KEYSTONE FAIL.
- Kotwica niekompletna ≠ słaba — niekompletna blokuje bramkę 2.
- `ogniwo_najslabsze` obowiązkowe (wejście do P8); nie pomijać.
- Warianty A/B/C z odrębną oceną ryzyka; kontrargumenty ≥3 per kotwica wiodąca.

## Zakazy
- Kotwica bez kompletu 5 ogniw (bramka 2).
- Norma kotwicy poza chwilą zdarzenia (R1 — kontrola twarda).
- Zakończenie bez `subsumpcja[]` z `ogniwo_najslabsze`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
