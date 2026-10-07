---
name: danaco-orzecznictwo-contract
description: >-
  Kontrakt wywołania komponentu danaco-orzecznictwo — moduł M2 etapu danaco-ratio.
  Dobiera i szereguje orzecznictwo dla każdej tezy/kotwicy, ustala hierarchia_pozycja
  siły w obrębie reżimu (R7), buduje most argumentacyjny (P5: wskazuje normę + popiera
  autorytetem) i zabezpiecza cytaty prowenancją oraz wiernością 1:1. Aktywacja: bieg
  bazowy ZAWSZE po M1, delta WARUNKOWY (R9). Egzekwuje próg P2; zasila bramki DanacoGate
  3 (prowenancja, R3) i 8 (wierność P5), a zbiorczo przez M4 — bramkę 7.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Kontrakt wywołania — danaco-orzecznictwo

## Rola
Dobór i ranking orzecznictwa per teza/kotwica z hierarchią siły zależną od reżimu (R7)
oraz most argumentacyjny (P5: WSKAZUJE NORMĘ + POPIERA AUTORYTETEM), z prowenancją
(bramka 3) i wiernością 1:1 (bramka 8).

## Etap i moduł
Etap: `danaco-ratio` · Moduł: `danaco-mod-orzecznictwo-ratio` (**M2**).

## Warunek aktywacji (bieg bazowy / delta)
- **bieg bazowy:** **ZAWSZE** po M1 (wymaga norm-kandydatów).
- **delta:** **WARUNKOWY** — nowe orzeczenia wymagające odpowiedzi/nowej linii albo
  zmiana linii z biegu bazowego uchwałą (R9). → `KORYGUJ` / `UZUPEŁNIJ`.

## Wywołanie
Delegowany przez orchestratora / `danaco-agent-ratio` z kontraktem `kontrakt_etap`, po M1.
**Przełącznik reżimu** czytany z `vault.case.rezim` (decyduje o całej hierarchii siły R7).

## Kontrakt I/O

**Wejście:**
- M1: `vault.ratio.podstawy_prawne[]` (normy-kandydaci).
- `vault.case.rezim` (PRZEŁĄCZNIK R7).
- kotwice-szkielety / tezy wiodące (z mapy faktów).

**Wyjście (WRITE → `vault.ratio.orzecznictwo[]`):**
- `{ orzeczenie, sygn., data, rezim, hierarchia_pozycja, czy_priorytetowe, most{}, prowenancja,
  wiernosc, kotwica_ref }`; pole `decydujace[]` (sygnatury kluczowe).
- `danaco-log` — wpis czynności.

## Kontrole per-modułowe (bramki DanacoGate + kontrola wewnętrzna)
> **P2** to kontrola wewnętrzna (próg pokrycia orzecznictwem), NIE bramka DanacoGate 2 —
> ta kanonicznie należy do `danaco-diagnostic`. `gate-audyt` wywołujemy z `ktore=[3,8]`;
> bramka 7 jest tu zasilana tematycznie, ale audytowana zbiorczo w M4.

| Kontrola | Warunek | Waga | Zasada POMINIĘTA |
|---|---|---|---|
| P2 (progi) | ≥3 orzecz./kotwicę; ≥1 SN/NSA/TK | KRYTYCZNA | nie |
| **Bramka 3 (prowenancja)** | każde orzeczenie = wywołanie LEX | BLOKUJĄCA | nie |
| Bramka 7 (spójność R7) | `hierarchia_pozycja` poprawna per reżim | Wysoka | sprawdzana zbiorczo w M4 (`danaco-subsumpcja`) |
| Bramka 8 (wierność P5) | most kompletny (norma + autorytet) | Wysoka | nie |

## Narzędzia (kontrakt wywołania)
`kontrakt_etap`, `danaco-tool-lex-szukaj`, `danaco-tool-lex-wzmocnij`,
`danaco-tool-lex-prowenancja-orzeczenia`, `danaco-tool-lex-wiernosc`,
`danaco-tool-gate-audyt(ktore=[3,8])`, `etap_waliduj`, `sprawa_zapisz_sekcje`.

**Koperta zwrotki:** `{ ok, dane | blad{kod, opis, szczegoly}, wersja, ostrzezenia? }`.

**Walidacja cytowań (R3 PINPOINT-ADWERSARYJNY):** każde orzeczenie wymaga:
sygnatury + daty + ratio verbatim + pinpointu uzasadnienia + potwierdzenia wywołania LEX.
Brak któregokolwiek elementu: `CYTAT_NIEPELNY` → bramka 3 lub 8 FAIL (zależnie od defektu).

## Progi liczbowe (P2)
| Próg | Wartość (min.) |
|---|---|
| orzeczenia per kotwica | ≥ 3 |
| w tym z SN/NSA/TK | ≥ 1 |
| `decydujace[]` (sygnatury kluczowe) | wymagane |

## Ocena progowa
`etap_waliduj(katalog_sprawy, sygnatura, "danaco-ratio:M2", rezim)` → DALEJ / ZAWRÓĆ.

## Zależności
- **Wymaga:** `vault.ratio.podstawy_prawne[]` (M1); `vault.case.rezim` (R7).
- **Zasila:** M4 `danaco-subsumpcja` (orzecznictwo per kotwicę) · strategia (linie kontra).

## Błędy i obsługa
| Sytuacja | Kod (przykł.) | Reakcja |
|---|---|---|
| orzeczenie bez prowenancji | `PROWENANCJA_BRAK` | bramka 3 BLOK → STOP |
| SN jako główny w PPSA | `BLAD_AUTORYTETU` | bramka 7 — przebuduj ranking R7 |
| most bez ratio decidendi | `MOST_NIEKOMPLETNY` | bramka 8 — uzupełnij autorytet |
| < 3 orzecz./kotwicę | `PROG_NIESPELNIONY` | Retry — dobierz orzeczenia |
| cytat bez sygnatury/daty/pinpointu | `CYTAT_NIEPELNY` | bramka 3 lub 8 FAIL — uzupełnij R3 |
| ratio parafrazowane (nie verbatim) | `CYTAT_PARAFRAZA` | bramka 8 FAIL — wymień na verbatim z LEX |

## Zasady specyficzne
- `hierarchia_pozycja` liczona w obrębie reżimu, nie globalnie.
- Sam numer sygnatury bez ratio decidendi = most niekompletny (bramka 8).
- Dwie linie: oznacz priorytetową; drugą zachowaj jako kontra (nie usuwaj).

## Zakazy
- Orzeczenie bez prowenancji (bramka 3).
- Sygnatura bez wcześniejszego wywołania bazy.
- Most niekompletny (brak normy lub autorytetu) — bramka 8.
- Hierarchia siły niezgodna z reżimem (R7) — bramka 7.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
